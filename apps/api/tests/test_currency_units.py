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


def test_contact_text_can_be_generated_and_respects_manual_edits(client, user):
    e = create_expose(client, DE_FULL, language="en")
    eid = e["id"]
    r = client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "contact"})
    assert r.status_code == 200, r.text
    text = client.get(f"/api/exposes/{eid}").json()["texts"]["contact"]
    assert text and len(text) <= 600 and "@" not in text
    # a hand-written line is protected unless forced
    client.patch(f"/api/exposes/{eid}", json={"texts": {"contact": "My own words."}})
    r = client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "contact"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "text_manually_edited"
    assert client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "contact", "force": True}).status_code == 200
    assert client.get(f"/api/exposes/{eid}").json()["texts"]["contact"] != "My own words."


def test_generated_texts_use_the_exposes_currency_and_unit(client, user, monkeypatch):
    from app.services import texts as texts_service

    seen = {}
    real = texts_service.build_facts

    def spy(db, e, kind):
        facts = real(db, e, kind)
        seen["facts"] = facts
        return facts

    monkeypatch.setattr(texts_service, "build_facts", spy)
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    client.patch(f"/api/exposes/{eid}", json={"data": {"currency": "GBP", "area_unit": "sqft"}})
    client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "object"})
    assert seen["facts"]["currency"] == "GBP" and seen["facts"]["area_unit"] == "sqft"


def test_switzerland_and_usa_are_countries_with_their_own_currency():
    from app.services.exposes import energy_scale
    from app.services.units import country_code, currency_of

    assert country_code("Schweiz") == "CH" and country_code("USA") == "US" and country_code("United States") == "US"
    assert currency_of({"address": {"country": "CH"}}) == "CHF"
    assert currency_of({"address": {"country": "US"}}) == "USD"
    assert currency_of({"address": {"country": "US"}, "currency": "EUR"}) == "EUR"  # the explicit choice wins
    assert energy_scale("CH", "DE") == ["A", "B", "C", "D", "E", "F", "G"]
    a = {"address": {"city": "Zürich", "country": "CH"}}
    assert address_string(a).endswith("Switzerland")


def test_english_variant_follows_the_property_then_the_account():
    from app.services import prompts
    from app.services.units import english_variant

    assert english_variant({"address": {"country": "US"}}, "DE") == "US"
    assert english_variant({"address": {"country": "United Kingdom"}}, "US") == "GB"
    assert english_variant({}, "US") == "US" and english_variant({}, "DE") == "GB"
    assert "American" in prompts.language_name("en", "US") and "color" in prompts.language_name("en", "US")
    assert "British" in prompts.language_name("en", "GB") and "colour" in prompts.language_name("en", "GB")
    assert prompts.language_name("de", "US") == "German"


def test_texts_are_written_in_the_properties_english(client, user, monkeypatch):
    from app.services import prompts

    seen = []
    real = prompts.render
    monkeypatch.setattr(prompts, "render", lambda name, **v: (seen.append(v.get("language_name")), real(name, **v))[1])
    e = create_expose(client, DE_FULL, language="en")
    eid = e["id"]
    client.patch(f"/api/exposes/{eid}", json={"data": {"address": {"country": "US"}}})
    client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "object"})
    assert any("American" in (n or "") for n in seen)
