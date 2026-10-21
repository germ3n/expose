"""Outages for the ops dashboard, from Cloud Monitoring: the uptime check on /api/health (deploy/terraform/monitoring.tf,
checked every minute from several regions) and the 5xx answers of the Cloud Run services. Read with the service
account's token from the metadata server (the API's account has roles/monitoring.viewer). Outside Google Cloud there
is nothing to read and the dashboard says so. Only service health, no personal data."""
import logging
import time
from dataclasses import dataclass, field
from datetime import datetime, timedelta

import httpx

from app.config import get_settings
from app.db import utcnow

log = logging.getLogger("uptime")

TOKEN_URL = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token"
SERIES_URL = "https://monitoring.googleapis.com/v3/projects/{project}/timeSeries"
UPTIME_FILTER = 'metric.type="monitoring.googleapis.com/uptime_check/check_passed" AND resource.type="uptime_url"'
REQUESTS_FILTER = 'metric.type="run.googleapis.com/request_count" AND resource.type="cloud_run_revision"'
DOWN_BELOW = 0.5  # a 5-minute window counts as down when fewer than half of the checks (all regions) passed
CACHE_SECONDS = 60
_cache: tuple[float, "Uptime"] | None = None


@dataclass
class Bucket:
    start: datetime
    availability: float | None  # share of passed checks; None = no data


@dataclass
class Outage:
    start: datetime
    end: datetime

    @property
    def minutes(self) -> int:
        return round((self.end - self.start).total_seconds() / 60)


@dataclass
class Uptime:
    available: bool  # False: not on Google Cloud, or the data could not be read (see `reason`)
    reason: str = ""
    availability: dict[str, float | None] = field(default_factory=dict)  # "24h", "7d", "30d" -> 0..1
    timeline: list[Bucket] = field(default_factory=list)  # hourly, the last 7 days, oldest first
    outages: list[Outage] = field(default_factory=list)  # the last 7 days, newest first
    requests_24h: dict[str, tuple[int, int]] = field(default_factory=dict)  # service -> (5xx answers, all answers)


def _ts(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _parse(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def _series(client: httpx.Client, project: str, flt: str, start: datetime, end: datetime, period: int, aligner: str,
            reducer: str, group_by: tuple[str, ...] = ()) -> list[dict]:
    params: list[tuple[str, str]] = [
        ("filter", flt), ("interval.startTime", _ts(start)), ("interval.endTime", _ts(end)),
        ("aggregation.alignmentPeriod", f"{period}s"), ("aggregation.perSeriesAligner", aligner),
        ("aggregation.crossSeriesReducer", reducer),
    ] + [("aggregation.groupByFields", g) for g in group_by]
    out: list[dict] = []
    token = ""
    while True:
        r = client.get(SERIES_URL.format(project=project), params=params + ([("pageToken", token)] if token else []))
        r.raise_for_status()
        body = r.json()
        out.extend(body.get("timeSeries", []))
        token = body.get("nextPageToken", "")
        if not token:
            return out


def _value(point: dict) -> float:
    v = point.get("value", {})
    return float(v.get("doubleValue", v.get("int64Value", 0)))


def _buckets(series: list[dict], period: int) -> list[Bucket]:
    """One series of aligned points (newest first from the API) -> buckets oldest first."""
    points = series[0].get("points", []) if series else []
    buckets = [Bucket(_parse(p["interval"]["endTime"]) - timedelta(seconds=period), _value(p)) for p in points]
    return sorted(buckets, key=lambda b: b.start)


def _mean(buckets: list[Bucket]) -> float | None:
    vals = [b.availability for b in buckets if b.availability is not None]
    return sum(vals) / len(vals) if vals else None


def _outages(buckets: list[Bucket], period: int) -> list[Outage]:
    out: list[Outage] = []
    for b in buckets:
        if b.availability is None or b.availability >= DOWN_BELOW:
            continue
        end = b.start + timedelta(seconds=period)
        if out and out[-1].end >= b.start:  # continues the previous window
            out[-1].end = end
        else:
            out.append(Outage(b.start, end))
    return sorted(out, key=lambda o: o.start, reverse=True)


def _hourly_timeline(hourly: list[Bucket], hour_end: datetime) -> list[Bucket]:
    """The 168 full hours before `hour_end`; hours without a point are shown as "no data"."""
    by_hour = {b.start: b.availability for b in hourly}
    return [Bucket(h, by_hour.get(h)) for h in (hour_end - timedelta(hours=i) for i in range(168, 0, -1))]


def _token(client: httpx.Client) -> str:
    r = client.get(TOKEN_URL, headers={"Metadata-Flavor": "Google"}, timeout=3)
    r.raise_for_status()
    return r.json()["access_token"]


def fetch(now: datetime | None = None) -> Uptime:
    """Never raises: a problem reading Cloud Monitoring is reported as unavailable, the dashboard still renders."""
    global _cache
    if _cache is not None and time.monotonic() - _cache[0] < CACHE_SECONDS:
        return _cache[1]
    project = get_settings().gcp_project
    if not project:
        return Uptime(False, "not running on Google Cloud (GCP_PROJECT is not set)")
    now = now or utcnow()
    # aligned windows end at the interval's end: end on full hours / 5 minutes so each bucket is a clean one
    hour_end = now.replace(minute=0, second=0, microsecond=0)
    five_end = now.replace(minute=now.minute - now.minute % 5, second=0, microsecond=0)
    try:
        with httpx.Client(timeout=8) as client:
            client.headers["Authorization"] = f"Bearer {_token(client)}"
            five_min = _buckets(_series(client, project, UPTIME_FILTER, five_end - timedelta(days=7), five_end, 300,
                                        "ALIGN_FRACTION_TRUE", "REDUCE_MEAN"), 300)
            hourly = _buckets(_series(client, project, UPTIME_FILTER, hour_end - timedelta(days=30), hour_end, 3600,
                                      "ALIGN_FRACTION_TRUE", "REDUCE_MEAN"), 3600)
            requests = _series(client, project, REQUESTS_FILTER, now - timedelta(days=1), now, 86400, "ALIGN_SUM",
                               "REDUCE_SUM", ("resource.label.service_name", "metric.label.response_code_class"))
    except Exception as exc:  # noqa: BLE001  (no metadata server, missing role, network)
        log.warning("cloud monitoring not readable: %s", type(exc).__name__)
        return Uptime(False, f"Cloud Monitoring could not be read ({type(exc).__name__})")
    per_service: dict[str, list[int]] = {}
    for s in requests:
        service = s.get("resource", {}).get("labels", {}).get("service_name", "?")
        n = int(sum(_value(p) for p in s.get("points", [])))
        counts = per_service.setdefault(service, [0, 0])
        counts[1] += n
        if s.get("metric", {}).get("labels", {}).get("response_code_class") == "5xx":
            counts[0] += n
    day = now - timedelta(days=1)
    result = Uptime(
        True,
        availability={"24h": _mean([b for b in five_min if b.start >= day]), "7d": _mean(five_min),
                      "30d": _mean(hourly)},
        timeline=_hourly_timeline(hourly, hour_end),
        outages=_outages(five_min, 300),
        requests_24h={k: (v[0], v[1]) for k, v in sorted(per_service.items())},
    )
    _cache = (time.monotonic(), result)
    return result


def reset_cache() -> None:
    global _cache
    _cache = None
