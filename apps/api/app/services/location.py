"""Surroundings analysis via Google Maps (max 2 per expose)."""
import math
import uuid

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.google_maps import CATEGORIES
from app.integrations.registry import get_integrations
from app.models import Expose, Job, LocationResult, User
from app.repositories import exposes as repo
from app.services import exposes as expose_service
from app.services import jobs


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> int:
    r = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2
    return round(2 * r * math.asin(math.sqrt(a)))


COUNTRY_NAMES = {"DE": "Germany", "ES": "Spain", "GB": "United Kingdom", "CH": "Switzerland", "US": "United States"}


def address_string(data: dict) -> str:
    a = data.get("address") or {}
    street = " ".join(x for x in [a.get("street"), a.get("number")] if x)
    city = " ".join(x for x in [a.get("zip"), a.get("city")] if x)
    country = a.get("country")
    return ", ".join(x for x in [street, city, COUNTRY_NAMES.get(country, country)] if x)


def request_analysis(db: Session, user: User, e: Expose) -> str:
    expose_service.ensure_editable(e)
    a = (e.data or {}).get("address") or {}
    if not (a.get("city") or a.get("street")):
        raise ApiError(422, "address_required", fields={"address": "required"})
    db.refresh(e, with_for_update=True)  # serialise concurrent requests (MySQL row lock)
    if e.location_analyses_count >= get_settings().max_location_analyses:
        raise ApiError(429, "location_limit_reached")
    e.location_analyses_count += 1
    db.commit()
    return jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind="location").id


def run(db: Session, job: Job) -> None:
    s = get_settings()
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    maps = get_integrations().maps
    coords = maps.geocode(address_string(e.data or {}), e.language, e.region)
    if coords is None:
        raise ApiError(422, "address_not_found")
    lat, lng = coords
    previous = repo.get_location_items(db, e.id, include_removed=True)
    removed = {r.place_id for r in previous if r.distance_m < 0 and r.place_id}
    rows: list[LocationResult] = []
    for cat in CATEGORIES:
        places = maps.nearby(lat, lng, cat, e.language, e.region, s.location_radius_m, 20)
        scored = sorted(((haversine_m(lat, lng, p.lat, p.lng), p) for p in places), key=lambda t: t[0])
        seen: set[str] = set()
        for dist, p in scored:
            if p.name in seen or (p.place_id and p.place_id in removed):
                continue
            seen.add(p.name)
            rows.append(LocationResult(expose_id=e.id, category=cat, name=p.name, distance_m=dist, lat=p.lat,
                                       lng=p.lng, place_id=p.place_id))
            if len(seen) >= s.location_results_per_category:
                break
    # hand edits survive a re-analysis: added places stay, removed ones stay removed
    for r in previous:
        if r.distance_m < 0 or (r.place_id or "").startswith("custom:"):
            rows.append(LocationResult(expose_id=e.id, category=r.category, name=r.name, distance_m=r.distance_m,
                                       lat=r.lat, lng=r.lng, place_id=r.place_id))
    e.lat, e.lng = lat, lng
    e.updated_at = utcnow()
    repo.replace_location_items(db, e.id, rows)
    db.commit()


MAX_CUSTOM_PLACES = 30


def add_item(db: Session, e: Expose, category: str, name: str, distance_m: int) -> LocationResult:
    """A place added by hand (no coordinates, so no map pin)."""
    expose_service.ensure_editable(e)
    if e.lat is None or e.lng is None:
        raise ApiError(409, "location_not_analyzed")
    custom = [r for r in repo.get_location_items(db, e.id) if (r.place_id or "").startswith("custom:")]
    if len(custom) >= MAX_CUSTOM_PLACES:
        raise ApiError(422, "validation_error", fields={"name": "too_many"})
    row = LocationResult(expose_id=e.id, category=category, name=name.strip(), distance_m=distance_m, lat=None,
                         lng=None, place_id=f"custom:{uuid.uuid4()}")
    db.add(row)
    e.updated_at = utcnow()
    db.commit()
    return row


def remove_item(db: Session, e: Expose, item_id: str) -> None:
    """Remove a place. Analysed places become tombstones, added ones are deleted."""
    expose_service.ensure_editable(e)
    row = next((r for r in repo.get_location_items(db, e.id) if r.id == item_id), None)
    if row is None:
        raise ApiError(404, "location_item_not_found")
    if row.place_id and not row.place_id.startswith("custom:"):
        row.distance_m = -1
    else:
        db.delete(row)
    e.updated_at = utcnow()
    db.commit()
