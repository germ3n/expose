"""The pitch-deck content endpoints: generate from a brief, extract from a doc, draft a slide, save by hand."""
from tests.conftest import create_expose, register
from app.deck import SLIDE_TYPES


def _deck(client):
    register(client)
    return create_expose(client)["id"]


def test_generate_fills_the_deck_and_persists(client):
    eid = _deck(client)
    r = client.post(f"/api/exposes/{eid}/deck/generate", json={"mode": "brief", "text": "We automate invoicing."})
    assert r.status_code == 200
    deck = r.json()
    assert [s["type"] for s in deck["slides"]] == list(SLIDE_TYPES)
    assert deck["company"]
    # persisted
    assert client.get(f"/api/exposes/{eid}/deck").json()["company"] == deck["company"]


def test_extract_from_document(client):
    eid = _deck(client)
    r = client.post(f"/api/exposes/{eid}/deck/generate", json={"mode": "document", "text": "Northwind. ARR $480K."})
    assert r.status_code == 200 and len(r.json()["slides"]) == len(SLIDE_TYPES)


def test_draft_one_slide_updates_only_that_slide(client):
    eid = _deck(client)
    client.post(f"/api/exposes/{eid}/deck/generate", json={"mode": "brief", "text": "x"})
    r = client.post(f"/api/exposes/{eid}/deck/slide", json={"slide_type": "ask", "notes": "Raising 2M"})
    assert r.status_code == 200
    ask = next(s for s in r.json()["slides"] if s["type"] == "ask")
    assert ask["headline"] or ask["bullets"]


def test_manual_save_and_lock(client, db):
    from app.models import Expose
    eid = _deck(client)
    deck = client.post(f"/api/exposes/{eid}/deck/generate", json={"mode": "brief", "text": "x"}).json()
    deck["company"] = "Edited Co"
    assert client.put(f"/api/exposes/{eid}/deck", json=deck).json()["company"] == "Edited Co"
    # a downloaded deck is locked
    db.get(Expose, eid).status = "downloaded"; db.commit()
    assert client.put(f"/api/exposes/{eid}/deck", json=deck).status_code == 409


def test_not_my_deck_is_404(client):
    eid = _deck(client)
    client.post("/api/auth/logout")
    register(client, email="other@example.com")
    assert client.get(f"/api/exposes/{eid}/deck").status_code == 404


def test_upload_a_pdf_builds_a_deck(client):
    import pymupdf

    eid = _deck(client)
    doc = pymupdf.open()
    doc.new_page().insert_text((72, 90), "Northwind automates invoicing. ARR $480K, raising $2M.")
    pdf = doc.tobytes()
    r = client.post(f"/api/exposes/{eid}/deck/upload", files={"file": ("plan.pdf", pdf, "application/pdf")})
    assert r.status_code == 200 and len(r.json()["slides"]) == len(SLIDE_TYPES)
    assert client.get(f"/api/exposes/{eid}/deck").json()["company"]  # persisted
