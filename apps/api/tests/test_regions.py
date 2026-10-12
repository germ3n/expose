import pytest

from tests.conftest import DE_FULL, confirm_email, create_expose

DE_REQUIRED = [
    "title", "property_type", "marketing_type", "price", "area_living", "rooms", "year_built",
    "address.street", "address.number", "address.zip", "address.city",
    "energy.certificate_type", "energy.value", "energy.carrier", "energy.class", "commission",
]


def test_all_regions_served(client):
    for code, cur, unit in [("DE", "EUR", "sqm"), ("ES", "EUR", "sqm"), ("GB", "GBP", "sqft"),
                            ("US", "USD", "sqft"), ("AU", "AUD", "sqm")]:
        r = client.get(f"/api/regions/{code}")
        assert r.status_code == 200, code
        body = r.json()
        assert body["code"] == code and body["currency"] == cur and body["area_unit"] == unit
        assert set(body["legal_notes"]) == {"de", "en", "es"}
        assert not set(body["required_fields"]) & set(body["optional_fields"])
        assert body.get("todo_legal_review", False) is (code != "DE")
    assert client.get("/api/regions/FR").status_code == 404


def test_de_required_fields_follow_brief(client):
    body = client.get("/api/regions/DE").json()
    assert body["required_fields"] == DE_REQUIRED
    assert body["energy_classes"] == ["A+", "A", "B", "C", "D", "E", "F", "G", "H"]


def test_missing_required_computed_from_region(client):
    client.post("/api/auth/register", json={"email": "a@example.com", "password": "correct-horse-1", "locale": "de", "region": "DE"})
    confirm_email("a@example.com")
    e = create_expose(client)
    assert e["missing_required"] == DE_REQUIRED
    e = create_expose(client, {"title": "T", "price": 0, "energy": {"class": "B"}})
    assert "title" not in e["missing_required"] and "price" not in e["missing_required"]  # 0 counts as provided
    assert "energy.class" not in e["missing_required"] and "energy.value" in e["missing_required"]
    e = create_expose(client, DE_FULL)
    assert e["missing_required"] == []
    # clearing a field with null makes it missing again and removes its source
    r = client.patch(f"/api/exposes/{e['id']}", json={"data": {"address": {"city": None}}}).json()
    assert r["missing_required"] == ["address.city"] and "address.city" not in r["field_sources"]


@pytest.mark.parametrize("region,expected", [
    ("US", ["address.city", "address.number", "address.street", "address.zip", "area_living", "marketing_type",
            "price", "property_type", "rooms", "title"]),
    ("GB", None),
])
def test_other_regions_have_fewer_requirements(client, region, expected):
    client.post("/api/auth/register", json={"email": "u@example.com", "password": "correct-horse-1", "locale": "en", "region": region})
    confirm_email("u@example.com")
    e = create_expose(client)
    assert e["region"] == region
    if expected:
        assert sorted(e["missing_required"]) == expected
    assert "commission" not in e["missing_required"] and "energy.value" not in e["missing_required"]


def test_energy_class_validated_against_region(client):
    client.post("/api/auth/register", json={"email": "g@example.com", "password": "correct-horse-1", "locale": "en", "region": "GB"})
    confirm_email("g@example.com")
    e = create_expose(client)
    r = client.patch(f"/api/exposes/{e['id']}", json={"data": {"energy": {"class": "H"}}})  # GB EPC has A-G only
    assert r.status_code == 422 and r.json()["error"]["fields"] == {"data.energy.class": "invalid_choice"}
