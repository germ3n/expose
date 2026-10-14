import pytest

from tests.conftest import DE_FULL, confirm_email, create_expose

REQUIRED = ["title", "destination", "days"]


def test_all_regions_served(client):
    for code, cur in [("DE", "EUR"), ("ES", "EUR"), ("GB", "GBP"), ("US", "USD"), ("AU", "AUD")]:
        r = client.get(f"/api/regions/{code}")
        assert r.status_code == 200, code
        body = r.json()
        assert body["code"] == code and body["currency"] == cur and body["required_fields"] == REQUIRED
        assert not set(body["required_fields"]) & set(body["optional_fields"])
    assert client.get("/api/regions/FR").status_code == 404


def test_missing_required_computed_from_region(client):
    client.post("/api/auth/register", json={"email": "a@example.com", "password": "correct-horse-1", "locale": "de", "region": "DE"})
    confirm_email("a@example.com")
    e = create_expose(client)
    assert e["missing_required"] == REQUIRED
    e = create_expose(client, {"title": "T", "days": 3})
    assert e["missing_required"] == ["destination"]
    e = create_expose(client, DE_FULL)
    assert e["missing_required"] == []
    # clearing a field with null makes it missing again and removes its source
    r = client.patch(f"/api/exposes/{e['id']}", json={"data": {"destination": None}}).json()
    assert r["missing_required"] == ["destination"] and "destination" not in r["field_sources"]


@pytest.mark.parametrize("region", ["US", "GB"])
def test_every_region_needs_the_same_basics(client, region):
    client.post("/api/auth/register", json={"email": "u@example.com", "password": "correct-horse-1", "locale": "en", "region": region})
    confirm_email("u@example.com")
    e = create_expose(client)
    assert e["region"] == region and e["missing_required"] == REQUIRED


def test_trip_fields_are_validated(client):
    client.post("/api/auth/register", json={"email": "g@example.com", "password": "correct-horse-1", "locale": "en", "region": "GB"})
    confirm_email("g@example.com")
    e = create_expose(client)
    url = f"/api/exposes/{e['id']}"
    assert client.patch(url, json={"data": {"days": 0}}).status_code == 422
    assert client.patch(url, json={"data": {"days": 61}}).status_code == 422
    assert client.patch(url, json={"data": {"style": "backpacker-deluxe"}}).status_code == 422
    assert client.patch(url, json={"data": {"places": [{"name": "x", "day": 0}]}}).status_code == 422
    r = client.patch(url, json={"data": {"packing": [{"item": "Passport", "category": "documents"}]}})
    assert r.status_code == 200 and r.json()["data"]["packing"] == [{"item": "Passport", "category": "documents", "packed": False}]
