"""Ops dashboard (/api/ops): GitHub sign-in by numeric id (mock flow in tests), the session, and the content: aggregates
only, never personal data; outages from Cloud Monitoring (mocked); charts."""
import re
from datetime import UTC, date, datetime, timedelta

import httpx
import pytest

from app import ops_ui
from app.config import get_settings
from app.db import utcnow
from app.integrations.registry import get_integrations
from app.models import Cancellation, Job, OutboxMail, SupportMessage, User
from app.services import invites, ops_stats, uptime
from tests.conftest import register


@pytest.fixture(autouse=True)
def no_uptime_cache():
    uptime.reset_cache()
    yield
    uptime.reset_cache()


@pytest.fixture
def operators(monkeypatch):
    monkeypatch.setenv("OPS_GITHUB_USERS", "424242, 0")  # 0 = the mock GitHub account of dev/test
    get_settings.cache_clear()


def _sign_in(client):
    r = client.get("/api/ops/auth/callback?mock=1", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/api/ops"), r.text
    return r


def _telegram() -> list[str]:
    return get_integrations().notifier.outbox


# ---- access -------------------------------------------------------------------------------------------------
def test_off_in_production_without_a_github_app(client, monkeypatch):
    monkeypatch.setenv("ENV", "prod")
    monkeypatch.setenv("OPS_GITHUB_USERS", "0")
    get_settings.cache_clear()
    assert client.get("/api/ops", follow_redirects=False).status_code == 404
    assert client.get("/api/ops/auth/callback?mock=1", follow_redirects=False).status_code == 404


def test_sign_in_page_and_security_headers(client, operators):
    r = client.get("/api/ops", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/api/ops/login")
    r = client.get("/api/ops/login")
    assert r.status_code == 200 and "Sign in with GitHub" in r.text
    assert r.headers["cache-control"] == "no-store" and "default-src 'none'" in r.headers["content-security-policy"]
    assert r.headers["referrer-policy"] == "same-origin" and r.headers["x-frame-options"] == "DENY"


def test_sign_in_opens_the_dashboard_and_tells_telegram_without_saying_who(client, operators):
    r = _sign_in(client)
    assert "ops_session" in r.headers["set-cookie"] and "Path=/api/ops" in r.headers["set-cookie"]
    page = client.get("/api/ops")
    assert page.status_code == 200
    for part in ("Uptime", "Application health", "Accounts", "Revenue and plans", "Usage", "E-mail", "Integrations"):
        assert part in page.text
    assert "📊 Ops dashboard: signed in" in _telegram()


def test_ids_not_on_the_list_are_refused(client, monkeypatch):
    monkeypatch.setenv("OPS_GITHUB_USERS", "424242")
    get_settings.cache_clear()
    r = client.get("/api/ops/auth/callback?mock=1", follow_redirects=False)
    assert r.status_code == 403 and "Not authorised" in r.text and "<code>0</code>" in r.text
    assert "ops_session" not in r.headers.get("set-cookie", "")
    assert "📊 Ops dashboard: refused a sign-in by a GitHub account that is not on OPS_GITHUB_USERS" in _telegram()


def test_logins_are_not_accepted_only_ids(client, monkeypatch):
    monkeypatch.setenv("OPS_GITHUB_USERS", "mock-admin")  # a login, not an id: no access
    get_settings.cache_clear()
    assert client.get("/api/ops/auth/callback?mock=1", follow_redirects=False).status_code == 403


def test_removing_an_id_ends_the_session(client, operators, monkeypatch):
    _sign_in(client)
    assert client.get("/api/ops").status_code == 200
    monkeypatch.setenv("OPS_GITHUB_USERS", "424242")
    get_settings.cache_clear()
    assert client.get("/api/ops", follow_redirects=False).headers["location"].endswith("/api/ops/login")


def test_a_forged_cookie_is_ignored(client, operators):
    client.cookies.set("ops_session", "eyJpZCI6MH0.forged.sig", domain="testserver.local", path="/api/ops")
    assert client.get("/api/ops", follow_redirects=False).status_code == 302


def test_sign_out_needs_the_csrf_token(client, operators):
    _sign_in(client)
    assert client.post("/api/ops/logout", data={"csrf": "0" * 64}).status_code == 403
    token = re.search(r'name="csrf" value="([0-9a-f]{64})"', client.get("/api/ops").text).group(1)
    r = client.post("/api/ops/logout", data={"csrf": token}, follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"].endswith("/api/ops/login")
    assert client.get("/api/ops", follow_redirects=False).status_code == 302


# ---- no personal data ----------------------------------------------------------------------------------------
def test_the_dashboard_shows_no_personal_data(client, operators, db):
    out = register(client, "maria.musterfrau@example.com")
    link = invites.create(db, plan_name="pro", note="for Dr. Hans Gruber")
    client.post("/api/invite/redeem", json={"code": link.code})
    client.post("/api/auth/logout")
    now = utcnow()
    user = db.query(User).filter_by(email="maria.musterfrau@example.com").one()
    db.add_all([
        SupportMessage(name="Klaus Kinski", email="klaus@example.org", message="call me on +49 170 1234567"),
        Cancellation(name="Erika Mustermann", email="erika@example.org", kind="ordinary", reason="too pricey"),
        OutboxMail(to="lost@example.net", subject="Hello Lost", body="secret body", status="failed",
                   last_error="SMTPRecipientsRefused: {'lost@example.net': (550, b'no such user')}",
                   next_attempt_at=now, created_at=now),
        Job(user_id=user.id, kind="text_object", status="failed", error_code="internal_error",
            error="boom for maria.musterfrau@example.com", updated_at=now),
    ])
    db.commit()
    _sign_in(client)
    page = client.get("/api/ops").text
    for secret in ("maria", "musterfrau", "Gruber", "Klaus", "klaus@", "+49", "Erika", "pricey", "lost@",
                   "Hello Lost", "secret body", "no such user", "boom", link.code, out["id"], user.id, "@example"):
        assert secret.lower() not in page.lower(), secret
    assert "SMTPRecipientsRefused" in page  # the error class is enough to act on
    assert "internal_error ×1" in page  # an error code set by the app, not free text


# ---- numbers and alerts ----------------------------------------------------------------------------------------------
def test_stats_series_and_alerts(db, monkeypatch):
    now = utcnow()
    for i, days_ago in enumerate((0, 0, 3, 40)):
        db.add(User(email=f"u{i}@example.com", created_at=now - timedelta(days=days_ago), email_verified_at=now))
    db.add(OutboxMail(to="x@example.com", subject="s", body="b", status="pending", last_error="TimeoutError: slow",
                      next_attempt_at=now, created_at=now - timedelta(hours=2)))
    db.commit()
    snap = ops_stats.collect(db, now)
    assert snap.users["total"] == 4 and snap.users["new_24h"] == 2 and snap.users["new_30d"] == 3
    assert len(snap.signups_per_day) == ops_stats.DAYS and snap.signups_per_day[-1] == (now.date(), 2)
    assert dict(snap.signups_per_day)[now.date() - timedelta(days=3)] == 1
    assert snap.mail["last_error_class"] == "TimeoutError" and snap.mail["pending_over_1h"] == 1
    assert any(a.level == "warning" and "waiting for over an hour" in a.text for a in snap.alerts)


def test_production_misconfiguration_is_flagged(db, monkeypatch):
    monkeypatch.setenv("ENV", "prod")
    monkeypatch.setenv("SECRET_KEY", ops_stats.DEV_SECRET_KEY)  # explicit: a developer's .env may set its own
    monkeypatch.setenv("COOKIE_SECURE", "false")
    get_settings.cache_clear()
    critical = [a.text for a in ops_stats.collect(db).alerts if a.level == "critical"]
    assert any("SECRET_KEY" in t for t in critical) and any("COOKIE_SECURE" in t for t in critical)
    assert any(t.startswith("AI runs on a stand-in") for t in critical)


# ---- outages (Cloud Monitoring, mocked) --------------------------------------------------------------------------------
NOW = datetime(2026, 10, 21, 12, 7, tzinfo=UTC)


def _points(end: datetime, period: int, n: int, value) -> list[dict]:
    out = []
    for i in range(n):  # newest first, like the API
        stop = end - timedelta(seconds=period * i)
        v = value(stop - timedelta(seconds=period))
        out.append({"interval": {"startTime": (stop - timedelta(seconds=period)).isoformat().replace("+00:00", "Z"),
                                 "endTime": stop.isoformat().replace("+00:00", "Z")},
                    "value": {"doubleValue": v} if isinstance(v, float) else {"int64Value": str(v)}})
    return out


def _monitoring(request: httpx.Request) -> httpx.Response:
    if request.url.host == "metadata.google.internal":
        assert request.headers["metadata-flavor"] == "Google"
        return httpx.Response(200, json={"access_token": "t0k"})
    assert request.headers["authorization"] == "Bearer t0k"
    q = request.url.params
    outage = datetime(2026, 10, 19, 8, 0, tzinfo=UTC)
    if "uptime_check" in q["filter"] and q["aggregation.alignmentPeriod"] == "300s":
        five_end = datetime(2026, 10, 21, 12, 5, tzinfo=UTC)
        down = lambda start: 0.0 if outage <= start < outage + timedelta(minutes=15) else 1.0  # noqa: E731
        return httpx.Response(200, json={"timeSeries": [{"points": _points(five_end, 300, 2016, down)}]})
    if "uptime_check" in q["filter"]:
        hour_end = datetime(2026, 10, 21, 12, 0, tzinfo=UTC)
        hourly = lambda start: 0.75 if start == outage else 1.0  # noqa: E731
        return httpx.Response(200, json={"timeSeries": [{"points": _points(hour_end, 3600, 720, hourly)}]})
    assert q.get_list("aggregation.groupByFields") == ["resource.label.service_name", "metric.label.response_code_class"]
    series = [("expose-api", "2xx", 1000), ("expose-api", "5xx", 5), ("expose-web", "2xx", 500)]
    return httpx.Response(200, json={"timeSeries": [
        {"resource": {"labels": {"service_name": svc}}, "metric": {"labels": {"response_code_class": cls}},
         "points": _points(NOW, 86400, 1, lambda _s, n=n: n)} for svc, cls, n in series]})


def test_uptime_from_cloud_monitoring(monkeypatch):
    monkeypatch.setenv("GCP_PROJECT", "proj")
    get_settings.cache_clear()
    real = httpx.Client
    monkeypatch.setattr(uptime.httpx, "Client", lambda **kw: real(transport=httpx.MockTransport(_monitoring), **kw))
    up = uptime.fetch(NOW)
    assert up.available, up.reason
    assert up.availability["24h"] == 1.0 and up.availability["7d"] == pytest.approx(1 - 3 / 2016)
    assert len(up.outages) == 1 and up.outages[0].minutes == 15
    assert up.outages[0].start == datetime(2026, 10, 19, 8, 0, tzinfo=UTC)
    assert len(up.timeline) == 168 and up.timeline[-1].start == datetime(2026, 10, 21, 11, 0, tzinfo=UTC)
    assert [b.availability for b in up.timeline if b.start == datetime(2026, 10, 19, 8, 0, tzinfo=UTC)] == [0.75]
    assert up.requests_24h == {"expose-api": (5, 1005), "expose-web": (0, 500)}


def test_uptime_is_reported_unavailable_off_google_cloud(client, operators):
    assert not uptime.fetch().available and "GCP_PROJECT" in uptime.fetch().reason
    _sign_in(client)
    assert "Not available: not running on Google Cloud" in client.get("/api/ops").text


def test_uptime_survives_monitoring_errors(monkeypatch):
    monkeypatch.setenv("GCP_PROJECT", "proj")
    get_settings.cache_clear()
    real = httpx.Client
    deny = httpx.MockTransport(lambda r: httpx.Response(403) if "monitoring" in r.url.host
                               else httpx.Response(200, json={"access_token": "t"}))
    monkeypatch.setattr(uptime.httpx, "Client", lambda **kw: real(transport=deny, **kw))
    up = uptime.fetch(NOW)
    assert not up.available and "HTTPStatusError" in up.reason


# ---- charts -------------------------------------------------------------------------------------------------------------
def test_bar_chart_has_tooltips_a_table_and_no_bar_for_zero():
    svg = ops_ui.bar_chart([(date(2026, 10, 1), 0), (date(2026, 10, 2), 3)], "sign-ups")
    assert svg.count('class="bar"') == 1  # nothing drawn for a zero day
    assert "<title>02.10.2026: 3</title>" in svg and "Show as table" in svg and "<td>2026-10-02</td>" in svg


def test_timeline_marks_down_hours_by_height_and_texture_not_color_alone():
    hour = datetime(2026, 10, 21, 0, 0, tzinfo=UTC)
    svg = ops_ui.uptime_timeline([uptime.Bucket(hour, 1.0), uptime.Bucket(hour + timedelta(hours=1), 0.2),
                                  uptime.Bucket(hour + timedelta(hours=2), None)])
    assert 'fill="url(#hatch)"' in svg and "down (20.0 % of checks passed)" in svg and "no data" in svg
    assert "up (100.0 % of checks passed)" in svg and ">up<" in svg and ">down<" in svg  # legend with labels
