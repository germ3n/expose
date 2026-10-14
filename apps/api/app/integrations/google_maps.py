"""Google Maps Platform: Geocoding + Places (New) Nearby Search. Fake returns plausible deterministic data."""
import hashlib
import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass

import httpx

log = logging.getLogger("maps")

# What a guest looks for around a holiday rental
CATEGORIES = ["groceries", "food", "transit", "health", "sights", "nature", "nightlife"]

PLACE_TYPES = {
    "groceries": ["supermarket", "grocery_store", "convenience_store", "bakery"],
    "food": ["restaurant", "cafe"],
    "transit": ["train_station", "subway_station", "bus_station", "light_rail_station"],
    "health": ["pharmacy", "hospital", "doctor"],
    "sights": ["tourist_attraction", "museum", "historical_landmark", "art_gallery"],
    "nature": ["park", "beach", "hiking_area", "national_park"],
    "nightlife": ["bar", "night_club", "wine_bar"],
}


@dataclass
class Place:
    name: str
    lat: float
    lng: float
    place_id: str | None = None


class MapsClient(ABC):
    @abstractmethod
    def geocode(self, address: str, language: str, region: str) -> tuple[float, float] | None: ...

    @abstractmethod
    def nearby(
        self, lat: float, lng: float, category: str, language: str, region: str, radius_m: int, limit: int
    ) -> list[Place]: ...


class GoogleMapsClient(MapsClient):
    def __init__(self, api_key: str):
        self.key = api_key
        self.http = httpx.Client(timeout=15)

    def geocode(self, address: str, language: str, region: str) -> tuple[float, float] | None:
        r = self.http.get(
            "https://maps.googleapis.com/maps/api/geocode/json",
            params={"address": address, "language": language, "region": region.lower(), "key": self.key},
        )
        r.raise_for_status()
        results = r.json().get("results") or []
        if not results:
            return None
        loc = results[0]["geometry"]["location"]
        return loc["lat"], loc["lng"]

    def nearby(self, lat, lng, category, language, region, radius_m, limit) -> list[Place]:
        r = self.http.post(
            "https://places.googleapis.com/v1/places:searchNearby",
            headers={
                "X-Goog-Api-Key": self.key,
                "X-Goog-FieldMask": "places.id,places.displayName,places.location",
            },
            json={
                "includedTypes": PLACE_TYPES[category],
                "maxResultCount": min(max(limit, 1), 20),
                "rankPreference": "DISTANCE",
                "languageCode": language,
                "regionCode": region,
                "locationRestriction": {
                    "circle": {"center": {"latitude": lat, "longitude": lng}, "radius": float(radius_m)}
                },
            },
        )
        r.raise_for_status()
        out = []
        for p in r.json().get("places", []):
            out.append(
                Place(
                    name=(p.get("displayName") or {}).get("text", "?"),
                    lat=p["location"]["latitude"],
                    lng=p["location"]["longitude"],
                    place_id=p.get("id"),
                )
            )
        return out[:limit]


_BASE = {"DE": (52.52, 13.405), "ES": (40.4168, -3.7038), "GB": (51.5074, -0.1278),
         "US": (40.7128, -74.006), "AU": (-33.8688, 151.2093)}

_NAMES = {
    "groceries": ["Fresh Market", "Corner Grocery", "Bakery Sunrise", "Daily Supermarket"],
    "food": ["Cafe Corner", "Bistro Central", "Trattoria Roma", "Harbour Grill"],
    "transit": ["Central Station", "Main Street Stop", "Metro Stop North", "Bus Terminal"],
    "health": ["Central Pharmacy", "City Hospital", "Health Center", "Night Pharmacy"],
    "sights": ["Old Town Square", "City Museum", "Castle Hill", "Art Gallery"],
    "nature": ["City Park", "Riverside Green", "Botanical Garden", "Forest Trail"],
    "nightlife": ["The Lantern Bar", "Rooftop Lounge", "Wine Corner", "Jazz Cellar"],
}


def _h(*parts: str) -> int:
    return int(hashlib.sha256("|".join(parts).encode()).hexdigest(), 16)


class FakeMapsClient(MapsClient):
    def geocode(self, address: str, language: str, region: str) -> tuple[float, float] | None:
        if not address.strip():
            return None
        base = _BASE.get(region, _BASE["DE"])
        h = _h(address)
        return round(base[0] + ((h % 2000) - 1000) / 40000, 6), round(base[1] + (((h >> 16) % 2000) - 1000) / 40000, 6)

    def nearby(self, lat, lng, category, language, region, radius_m, limit) -> list[Place]:
        names = _NAMES[category]
        out = []
        for i in range(min(limit, len(names))):
            h = _h(f"{lat:.4f}", f"{lng:.4f}", category, str(i))
            dist = 150 + (h % 1000) + i * 120  # metres, roughly
            ang = (h >> 12) % 360
            import math

            dlat = dist * math.cos(math.radians(ang)) / 111_320
            dlng = dist * math.sin(math.radians(ang)) / (111_320 * max(math.cos(math.radians(lat)), 0.01))
            out.append(Place(names[i], round(lat + dlat, 6), round(lng + dlng, 6), f"fake-{category}-{i}"))
        return out
