"""Currency and area unit are per-exposé choices; the country is a code the geocoder understands."""
from app.services.location import address_string
from tests.conftest import DE_FULL, create_expose


def test_currency_unit_and_country_are_stored(client, user):
    e = create_expose(client, DE_FULL)
    r = client.patch(
        f"/api/exposes/{e['id']}",
        json={"data": {"currency": "GBP", "area_unit": "sqft", "address": {"country": "GB"}}},
    )
    assert r.status_code == 200, r.text
    d = client.get(f"/api/exposes/{e['id']}").json()["data"]
    assert d["currency"] == "GBP" and d["area_unit"] == "sqft" and d["address"]["country"] == "GB"
    assert client.patch(f"/api/exposes/{e['id']}", json={"data": {"currency": "XXX"}}).status_code == 422
    assert client.patch(f"/api/exposes/{e['id']}", json={"data": {"area_unit": "acres"}}).status_code == 422


def test_country_codes_become_names_for_geocoding():
    a = {"address": {"street": "Parkallee", "number": "1", "zip": "80333", "city": "München", "country": "DE"}}
    assert address_string(a).endswith("Germany")
    legacy = {"address": {"city": "Madrid", "country": "España"}}
    assert address_string(legacy).endswith("España")  # free text from older exposés is passed through


def test_energy_scale_follows_country_then_region(client, user):
    from app.services.exposes import energy_scale

    assert "A+" in energy_scale("Deutschland", "US")  # US has no national scale: the country decides
    assert energy_scale("GB", "DE") == ["A", "B", "C", "D", "E", "F", "G"]
    assert energy_scale(None, "US") == ["A", "B", "C", "D", "E", "F", "G"]  # never an empty dropdown
    e = create_expose(client, DE_FULL)
    ok = client.patch(f"/api/exposes/{e['id']}", json={"data": {"address": {"country": "DE"}, "energy": {"class": "H"}}})
    assert ok.status_code == 200, ok.text


def test_contact_page_text_is_editable_and_resettable(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    assert client.get(f"/api/exposes/{eid}").json()["texts"]["contact"] is None
    r = client.patch(f"/api/exposes/{eid}", json={"texts": {"contact": "Rufen Sie mich gern an."}})
    assert r.status_code == 200, r.text
    assert client.get(f"/api/exposes/{eid}").json()["texts"]["contact"] == "Rufen Sie mich gern an."
    assert client.get(f"/api/exposes/{eid}/preview").json()["expose"]["texts"]["contact"] == "Rufen Sie mich gern an."
    assert client.patch(f"/api/exposes/{eid}", json={"texts": {"contact": "x" * 601}}).status_code == 422
    client.patch(f"/api/exposes/{eid}", json={"texts": {"contact": None}})  # back to the standard sentence
    assert client.get(f"/api/exposes/{eid}").json()["texts"]["contact"] is None
