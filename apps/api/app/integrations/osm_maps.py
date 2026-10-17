"""OpenStreetMap maps client: Nominatim geocoding + Overpass POI search. A drop-in MapsClient so the
surroundings analysis can run on open data (ODbL) instead of Google Places — Places both costs per call and
restricts how long its results may be stored, while ODbL lets us keep the names and coordinates.

The endpoints default to the public servers, which are rate limited and not meant for heavy production load and
ask for an identifying contact in the User-Agent. In production set OSM_CONTACT and, ideally, point
OSM_NOMINATIM_URL / OSM_OVERPASS_URL at your own or a hosted instance.
"""
import logging

import httpx

from app.integrations.google_maps import MapsClient, Place

log = logging.getLogger("maps")

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# The same seven categories as the Google client, mapped to OpenStreetMap tags. Each entry is (key, regex of
# values); a POI matches when its tag `key` is one of the alternatives. Mirrors google_maps.PLACE_TYPES.
OSM_TAGS: dict[str, list[tuple[str, str]]] = {
    "shopping": [("shop", "supermarket|convenience|greengrocer|mall|department_store")],
    "transit": [("railway", "station|tram_stop|halt"), ("station", "subway"),
                ("highway", "bus_stop"), ("amenity", "bus_station")],
    "sport": [("leisure", "fitness_centre|sports_centre|swimming_pool")],
    "education": [("amenity", "school|kindergarten|college")],
    "health": [("amenity", "pharmacy|hospital|doctors|dentist|clinic")],
    "food": [("amenity", "restaurant|cafe"), ("shop", "bakery")],
    "nature": [("leisure", "park|garden|nature_reserve")],
}


class OsmMapsClient(MapsClient):
    def __init__(self, contact: str = "", nominatim_url: str = NOMINATIM_URL, overpass_url: str = OVERPASS_URL):
        # Nominatim requires a non-empty, identifying User-Agent; a contact (email or URL) is requested on top.
        ua = f"expose-ai/1.0 (+{contact})" if contact else "expose-ai/1.0"
        self.http = httpx.Client(timeout=30, headers={"User-Agent": ua})
        self.nominatim_url = nominatim_url
        self.overpass_url = overpass_url

    def geocode(self, address: str, language: str, region: str) -> tuple[float, float] | None:
        r = self.http.get(self.nominatim_url, params={
            "q": address, "format": "jsonv2", "limit": 1,
            "accept-language": language, "countrycodes": region.lower(),
        })
        r.raise_for_status()
        results = r.json()
        if not results:
            return None
        return float(results[0]["lat"]), float(results[0]["lon"])

    def nearby(self, lat, lng, category, language, region, radius_m, limit) -> list[Place]:
        r = self.http.post(self.overpass_url, content=_overpass_query(lat, lng, OSM_TAGS[category], radius_m))
        r.raise_for_status()
        places: list[Place] = []
        for el in r.json().get("elements", []):
            name = (el.get("tags") or {}).get("name")
            if not name:  # only named POIs, like Google's displayName
                continue
            if el["type"] == "node":
                plat, plng = el.get("lat"), el.get("lon")
            else:  # way/relation: coordinates come from `out center`
                center = el.get("center") or {}
                plat, plng = center.get("lat"), center.get("lon")
            if plat is None or plng is None:
                continue
            places.append(Place(name=name, lat=plat, lng=plng, place_id=f"osm:{el['type']}/{el['id']}"))
        # closest first and one entry per name (Overpass can return the same chain store many times). The caller
        # re-sorts by haversine and de-dupes again, but trimming here keeps the returned list small.
        places.sort(key=lambda p: (p.lat - lat) ** 2 + (p.lng - lng) ** 2)
        seen: set[str] = set()
        unique = [p for p in places if not (p.name in seen or seen.add(p.name))]
        return unique[:limit]


def _overpass_query(lat: float, lng: float, filters: list[tuple[str, str]], radius_m: int) -> str:
    parts: list[str] = []
    for key, values in filters:
        selector = f'["{key}"~"^({values})$"]["name"]'
        for element in ("node", "way"):  # named POIs; `out center` gives a way its centre coordinates
            parts.append(f"{element}{selector}(around:{radius_m},{lat},{lng});")
    return f"[out:json][timeout:25];({''.join(parts)});out center tags;"
