"""Geoapify maps client: a hosted, keyed, OSM-based provider (geocoding + Places) — a reliable alternative to the
public Nominatim/Overpass servers, same MapsClient interface as the others.

Docs: https://apidocs.geoapify.com/ . Needs GEOAPIFY_API_KEY (server-side; keep it in Secret Manager). The
category map below translates our seven groups into Geoapify's category taxonomy; tune it there if a group comes
back thin on real addresses.
"""
import logging
import time

import httpx

from app.integrations.google_maps import MapsClient, Place

log = logging.getLogger("maps")

GEOCODE_URL = "https://api.geoapify.com/v1/geocode/search"
PLACES_URL = "https://api.geoapify.com/v2/places"
_RETRIES = 3

# our 7 categories -> Geoapify category ids (comma-joined in the request); mirrors google_maps.PLACE_TYPES
GEOAPIFY_CATEGORIES: dict[str, str] = {
    "shopping": "commercial.supermarket,commercial.convenience,commercial.marketplace,commercial.shopping_mall",
    "transit": "public_transport",
    "sport": "sport.fitness,sport.swimming_pool,sport.sports_centre",
    "education": "education.school,education.university,childcare.kindergarten",
    "health": "healthcare.pharmacy,healthcare.hospital,healthcare.clinic_or_praxis,healthcare.dentist",
    "food": "catering.restaurant,catering.cafe,commercial.food_and_drink.bakery",
    "nature": "leisure.park,national_park,natural.forest",
}


class GeoapifyMapsClient(MapsClient):
    def __init__(self, api_key: str, geocode_url: str = GEOCODE_URL, places_url: str = PLACES_URL):
        self.key = api_key
        self.http = httpx.Client(timeout=20, headers={"User-Agent": "expose-ai/1.0"})
        self.geocode_url = geocode_url
        self.places_url = places_url

    def _get_json(self, url: str, params: dict) -> dict:
        """GET with the api key appended, retrying 5xx and timeouts. A 4xx is our own mistake, so it is raised at once."""
        last: Exception = RuntimeError("no request made")
        for attempt in range(_RETRIES):
            try:
                r = self.http.get(url, params={**params, "apiKey": self.key})
                r.raise_for_status()
                return r.json()
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code < 500:
                    raise
                last = exc
            except (httpx.RequestError, ValueError) as exc:  # timeout/transport, or a non-JSON error page
                last = exc
            log.warning("geoapify %s failed (attempt %d/%d): %s", url, attempt + 1, _RETRIES, last)
            time.sleep(0.5 * (attempt + 1))
        raise last

    def geocode(self, address: str, language: str, region: str) -> tuple[float, float] | None:
        body = self._get_json(self.geocode_url, {
            "text": address, "lang": language, "limit": 1, "format": "json",
            "filter": f"countrycode:{region.lower()}",
        })
        results = body.get("results") or []
        if not results:
            return None
        return float(results[0]["lat"]), float(results[0]["lon"])

    def nearby(self, lat, lng, category, language, region, radius_m, limit) -> list[Place]:
        body = self._get_json(self.places_url, {
            "categories": GEOAPIFY_CATEGORIES[category],
            "filter": f"circle:{lng},{lat},{radius_m}",  # Geoapify wants lon,lat
            "bias": f"proximity:{lng},{lat}",            # closest first
            "lang": language, "limit": limit,
        })
        out: list[Place] = []
        seen: set[str] = set()
        for feat in body.get("features", []):
            props = feat.get("properties") or {}
            name = props.get("name")
            if not name or name in seen:  # named POIs only, one per name
                continue
            plat, plng = props.get("lat"), props.get("lon")
            if plat is None or plng is None:  # fall back to the GeoJSON geometry ([lon, lat])
                coords = (feat.get("geometry") or {}).get("coordinates") or []
                if len(coords) == 2:
                    plng, plat = coords
            if plat is None or plng is None:
                continue
            seen.add(name)
            out.append(Place(name=name, lat=plat, lng=plng, place_id=f"geoapify:{props.get('place_id') or f'{plat},{plng}'}"))
        return out[:limit]
