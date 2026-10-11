"""Surroundings analysis via Google Maps (max 2 per expose)."""
import math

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


COUNTRY_NAMES = {"DE": "Germany", "ES": "Spain", "GB": "United Kingdom"}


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
    rows: list[LocationResult] = []
    for cat in CATEGORIES:
        places = maps.nearby(lat, lng, cat, e.language, e.region, s.location_radius_m, 20)
        scored = sorted(((haversine_m(lat, lng, p.lat, p.lng), p) for p in places), key=lambda t: t[0])
        seen: set[str] = set()
        for dist, p in scored:
            if p.name in seen:
                continue
            seen.add(p.name)
            rows.append(LocationResult(expose_id=e.id, category=cat, name=p.name, distance_m=dist, lat=p.lat,
                                       lng=p.lng, place_id=p.place_id))
            if len(seen) >= s.location_results_per_category:
                break
    e.lat, e.lng = lat, lng
    e.updated_at = utcnow()
    repo.replace_location_items(db, e.id, rows)
    db.commit()
