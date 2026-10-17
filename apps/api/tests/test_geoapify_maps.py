"""Geoapify maps client: geocoding + Places parsing and retry behaviour (httpx stubbed, no network)."""
import httpx
import pytest

from app.integrations.geoapify_maps import GEOAPIFY_CATEGORIES, GeoapifyMapsClient
from app.integrations.google_maps import CATEGORIES


def _client(handler) -> GeoapifyMapsClient:
    c = GeoapifyMapsClient("test-key")
    c.http = httpx.Client(transport=httpx.MockTransport(handler))
    return c


def test_every_category_is_mapped():
    assert set(GEOAPIFY_CATEGORIES) == set(CATEGORIES)


def test_geocode_sends_key_and_region_and_parses_result():
    def handler(req: httpx.Request) -> httpx.Response:
        assert "geocode/search" in str(req.url)
        assert req.url.params["apiKey"] == "test-key"
        assert req.url.params["filter"] == "countrycode:de" and req.url.params["text"] == "Hauptstr. 1, Berlin"
        return httpx.Response(200, json={"results": [{"lat": 52.5, "lon": 13.4}]})

    assert _client(handler).geocode("Hauptstr. 1, Berlin", "de", "DE") == (52.5, 13.4)


def test_geocode_no_result_is_none():
    assert _client(lambda req: httpx.Response(200, json={"results": []})).geocode("nowhere", "de", "DE") is None


def test_nearby_parses_features_skips_nameless_dedupes_and_prefixes_place_id():
    def handler(req: httpx.Request) -> httpx.Response:
        assert "v2/places" in str(req.url)
        assert req.url.params["filter"] == "circle:13.4,52.5,1500"  # lon,lat,radius
        assert req.url.params["categories"] == GEOAPIFY_CATEGORIES["food"]
        return httpx.Response(200, json={"features": [
            {"properties": {"name": "Cafe A", "lat": 52.501, "lon": 13.401, "place_id": "p1"}},
            {"properties": {"name": "Resto B", "place_id": "p2"}, "geometry": {"coordinates": [13.42, 52.52]}},
            {"properties": {"lat": 52.5, "lon": 13.4}},  # no name -> skip
            {"properties": {"name": "Cafe A", "lat": 52.9, "lon": 13.9, "place_id": "p9"}},  # dup name -> skip
        ]})

    out = _client(handler).nearby(52.5, 13.4, "food", "de", "DE", 1500, 20)
    assert [p.name for p in out] == ["Cafe A", "Resto B"]
    assert out[0].place_id == "geoapify:p1"
    assert (out[1].lat, out[1].lng) == (52.52, 13.42)  # geometry [lon, lat] fallback when properties lack lat/lon


def test_nearby_respects_the_limit():
    feats = [{"properties": {"name": f"P{i}", "lat": 52.5, "lon": 13.4, "place_id": str(i)}} for i in range(10)]
    out = _client(lambda req: httpx.Response(200, json={"features": feats})).nearby(52.5, 13.4, "food", "de", "DE", 800, 3)
    assert [p.name for p in out] == ["P0", "P1", "P2"]


def test_5xx_is_retried_then_succeeds():
    calls = {"n": 0}

    def handler(req: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        if calls["n"] == 1:
            return httpx.Response(503, text="busy")
        return httpx.Response(200, json={"results": [{"lat": 1.0, "lon": 2.0}]})

    assert _client(handler).geocode("x", "de", "DE") == (1.0, 2.0)
    assert calls["n"] == 2


def test_4xx_is_fatal_and_not_retried():
    calls = {"n": 0}

    def handler(req: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(401, text="bad key")

    with pytest.raises(httpx.HTTPStatusError):
        _client(handler).geocode("x", "de", "DE")
    assert calls["n"] == 1
