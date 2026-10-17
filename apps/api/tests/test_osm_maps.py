"""OpenStreetMap maps client: Nominatim geocoding + Overpass POI parsing (httpx stubbed, no network)."""
import httpx

from app.integrations.osm_maps import OsmMapsClient, _overpass_query


def _client(handler) -> OsmMapsClient:
    c = OsmMapsClient()
    c.http = httpx.Client(transport=httpx.MockTransport(handler))
    return c


def test_geocode_parses_first_result_and_scopes_to_region():
    def handler(req: httpx.Request) -> httpx.Response:
        assert "nominatim" in str(req.url)
        assert req.url.params["countrycodes"] == "de" and req.url.params["q"] == "Hauptstr. 1, Berlin"
        return httpx.Response(200, json=[{"lat": "52.5", "lon": "13.4"}, {"lat": "1", "lon": "2"}])

    assert _client(handler).geocode("Hauptstr. 1, Berlin", "de", "DE") == (52.5, 13.4)


def test_geocode_no_result_is_none():
    assert _client(lambda req: httpx.Response(200, json=[])).geocode("nowhere", "de", "DE") is None


def test_nearby_parses_nodes_and_way_centers_skips_nameless_and_dedupes():
    def handler(req: httpx.Request) -> httpx.Response:
        assert "overpass" in str(req.url)
        q = req.content.decode()  # the raw Overpass query is the POST body
        assert "around:800" in q and "restaurant|cafe" in q and '"shop"' in q
        return httpx.Response(200, json={"elements": [
            {"type": "node", "id": 1, "lat": 52.501, "lon": 13.401, "tags": {"name": "Cafe A", "amenity": "cafe"}},
            {"type": "way", "id": 2, "center": {"lat": 52.52, "lon": 13.42}, "tags": {"name": "Resto B", "amenity": "restaurant"}},
            {"type": "node", "id": 3, "lat": 52.502, "lon": 13.402, "tags": {"amenity": "cafe"}},  # no name -> skip
            {"type": "node", "id": 4, "lat": 52.9, "lon": 13.9, "tags": {"name": "Cafe A", "amenity": "cafe"}},  # dup name
        ]})

    out = _client(handler).nearby(52.5, 13.4, "food", "de", "DE", 800, 20)
    assert [p.name for p in out] == ["Cafe A", "Resto B"]  # nameless dropped, duplicate name dropped, closest first
    assert out[0].place_id == "osm:node/1" and out[1].place_id == "osm:way/2"
    assert (out[1].lat, out[1].lng) == (52.52, 13.42)  # a way's coordinates come from `out center`


def test_nearby_respects_the_limit():
    many = [{"type": "node", "id": i, "lat": 52.5 + i / 1000, "lon": 13.4,
             "tags": {"name": f"P{i}", "amenity": "restaurant"}} for i in range(10)]
    out = _client(lambda req: httpx.Response(200, json={"elements": many})).nearby(52.5, 13.4, "food", "de", "DE", 800, 3)
    assert len(out) == 3 and [p.name for p in out] == ["P0", "P1", "P2"]


def test_overpass_query_asks_nodes_and_ways_for_every_tag():
    q = _overpass_query(52.5, 13.4, [("amenity", "school|kindergarten")], 1200)
    assert q.startswith("[out:json]") and q.rstrip().endswith("out center tags;")
    assert q.count("around:1200,52.5,13.4") == 2  # one node query and one way query
    assert 'node["amenity"~"^(school|kindergarten)$"]["name"]' in q
    assert 'way["amenity"~"^(school|kindergarten)$"]["name"]' in q
