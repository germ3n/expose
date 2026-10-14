from app.db import get_sessionmaker
from app.models import Expose
from tests.conftest import (
    DE_FULL,
    complete_checkout,
    create_expose,
    make_pdf,
    make_png,
    register,
)


def _purchase_and_download(c, eid):
    r = c.post(f"/api/exposes/{eid}/checkout", json={"withdrawal_waiver": True})
    assert r.status_code == 200, r.text
    complete_checkout(c, r.json()["url"])
    assert c.get(f"/api/exposes/{eid}").json()["status"] == "purchased"
    return c.post(f"/api/exposes/{eid}/download")


def test_lock_after_first_download_blocks_all_mutations(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    assert e["missing_required"] == [] and e["locked"] is False
    client.post(f"/api/exposes/{eid}/files", files={"file": ("a.png", make_png(), "image/png")}, data={"kind": "photo"})
    r = _purchase_and_download(client, eid)
    assert r.status_code == 200 and r.headers["content-type"] == "application/pdf" and r.content.startswith(b"%PDF")

    got = client.get(f"/api/exposes/{eid}").json()
    assert got["status"] == "downloaded" and got["locked"] is True

    def locked(resp):
        assert resp.status_code == 409 and resp.json()["error"]["code"] == "expose_locked", resp.text

    locked(client.patch(f"/api/exposes/{eid}", json={"data": {"title": "x"}}))
    locked(client.patch(f"/api/exposes/{eid}", json={"hide_address": True}))
    locked(client.delete(f"/api/exposes/{eid}"))
    locked(client.post(f"/api/exposes/{eid}/source-pdf", files={"file": ("a.pdf", make_pdf(), "application/pdf")}))
    locked(client.post(f"/api/exposes/{eid}/location/analyze"))
    locked(client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "object"}))
    locked(client.post(f"/api/exposes/{eid}/files", files={"file": ("a.png", make_png(), "image/png")}, data={"kind": "photo"}))
    fid = got["files"][0]["id"]
    locked(client.patch(f"/api/exposes/{eid}/files", json={"order": [fid], "cover_id": fid}))
    locked(client.delete(f"/api/exposes/{eid}/files/{fid}"))

    # re-download works and returns the same stored file
    again = client.get(f"/api/exposes/{eid}/download")
    assert again.status_code == 200 and again.content == r.content
    assert client.post(f"/api/exposes/{eid}/download").content == r.content

    # duplicate creates a fresh editable draft that needs a new purchase
    dup = client.post(f"/api/exposes/{eid}/duplicate")
    assert dup.status_code == 201
    d = dup.json()
    assert d["id"] != eid and d["status"] == "draft" and d["locked"] is False and d["data"]["title"] == DE_FULL["title"]
    assert len(d["files"]) == 1 and d["files"][0]["id"] != fid
    assert client.post(f"/api/exposes/{d['id']}/download").status_code == 402


def test_other_users_cannot_access_expose(client, user):
    e = create_expose(client, DE_FULL)
    client.post("/api/auth/logout")
    register(client, "bob@example.com")
    assert client.get(f"/api/exposes/{e['id']}").status_code == 404
    assert client.get("/api/exposes").json() == []


def test_manual_fields_win_over_pdf_extraction(client, user):
    e = create_expose(client)
    eid = e["id"]
    assert client.patch(f"/api/exposes/{eid}", json={"data": {"title": "My manual title", "price": 1}}).status_code == 200

    r = client.post(f"/api/exposes/{eid}/source-pdf", files={"file": ("sheet.pdf", make_pdf(), "application/pdf")})
    assert r.status_code == 200, r.text
    job = client.get(f"/api/jobs/{r.json()['job_id']}").json()
    assert job["status"] == "done", job

    got = client.get(f"/api/exposes/{eid}").json()
    assert got["data"]["title"] == "My manual title" and got["field_sources"]["title"] == "manual"
    assert got["data"]["price"] == 1 and got["field_sources"]["price"] == "manual"
    assert got["field_sources"]["area_living"] == "pdf" and got["data"]["area_living"] == 92.5
    assert got["field_sources"]["address.city"] == "pdf" and got["data"]["address"]["city"] == "Berlin"
    assert got["field_sources"]["energy.class"] == "pdf" and got["data"]["energy"]["class"] == "C"
    assert got["field_sources"]["condition"] == "ai"  # model marked as inferred
    assert got["title"] == "My manual title"

    # editing an extracted field makes it manual; a second extraction does not touch it
    client.patch(f"/api/exposes/{eid}", json={"data": {"area_living": 100, "address": {"city": "Hamburg"}}})
    r = client.post(f"/api/exposes/{eid}/source-pdf", files={"file": ("sheet.pdf", make_pdf(), "application/pdf")})
    assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
    got = client.get(f"/api/exposes/{eid}").json()
    assert got["data"]["area_living"] == 100 and got["field_sources"]["area_living"] == "manual"
    assert got["data"]["address"]["city"] == "Hamburg" and got["field_sources"]["address.city"] == "manual"
    assert got["data"]["address"]["street"] == "Sample Street"  # untouched pdf field stays


def test_pdf_upload_rejects_non_pdf(client, user):
    e = create_expose(client)
    r = client.post(f"/api/exposes/{e['id']}/source-pdf", files={"file": ("a.pdf", b"not a pdf", "application/pdf")})
    assert r.status_code == 422 and r.json()["error"]["code"] == "unsupported_file_type"


def test_location_limit_is_two_per_expose(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    assert e["location_analyses_left"] == 2 and e["location"] is None
    for expected_left in (1, 0):
        r = client.post(f"/api/exposes/{eid}/location/analyze")
        assert r.status_code == 200, r.text
        assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
        assert client.get(f"/api/exposes/{eid}").json()["location_analyses_left"] == expected_left
    r = client.post(f"/api/exposes/{eid}/location/analyze")
    assert r.status_code == 429 and r.json()["error"]["code"] == "location_limit_reached"

    got = client.get(f"/api/exposes/{eid}").json()
    keys = [c["key"] for c in got["location"]["categories"]]
    assert keys == ["shopping", "transit", "sport", "education", "health", "food", "nature"]
    items = got["location"]["categories"][0]["items"]
    assert 1 <= len(items) <= 3 and items == sorted(items, key=lambda i: i["distance_m"])
    # the allowance is per expose
    other = create_expose(client, DE_FULL)
    assert client.post(f"/api/exposes/{other['id']}/location/analyze").status_code == 200


def test_location_requires_address(client, user):
    e = create_expose(client)
    r = client.post(f"/api/exposes/{e['id']}/location/analyze")
    assert r.status_code == 422 and r.json()["error"]["code"] == "address_required"


def test_hide_address_in_preview_but_not_in_editor(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    client.post(f"/api/exposes/{eid}/location/analyze")
    client.patch(f"/api/exposes/{eid}", json={"hide_address": True})
    pv = client.get(f"/api/exposes/{eid}/preview").json()["expose"]
    assert pv["data"]["address"]["street"] is None and pv["data"]["address"]["number"] is None
    assert pv["data"]["address"]["city"] == "Berlin"
    assert all(i["lat"] is None for c in pv["location"]["categories"] for i in c["items"])
    assert pv["location"]["lat"] == round(pv["location"]["lat"], 2)
    editor = client.get(f"/api/exposes/{eid}").json()
    assert editor["data"]["address"]["street"] == "Musterstrasse"


def test_texts_generation_languages_and_manual_protection(client, user):
    e = create_expose(client, DE_FULL, language="es")
    eid = e["id"]
    r = client.post(f"/api/exposes/{eid}/location/analyze")
    assert r.status_code == 200
    r = client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "object"})
    assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
    r = client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "location"})
    assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
    texts = client.get(f"/api/exposes/{eid}").json()["texts"]
    assert "habitaciones" in texts["object"] and "alrededores" in texts["location"]
    # manual edit is protected
    client.patch(f"/api/exposes/{eid}", json={"texts": {"object": "Mein eigener Text"}})
    r = client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "object"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "text_manually_edited"
    r = client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": "object", "force": True})
    assert r.status_code == 200
    assert "habitaciones" in client.get(f"/api/exposes/{eid}").json()["texts"]["object"]


def test_prompts_forbid_invented_facts():
    from pathlib import Path

    from app.services.prompts import PROMPT_VERSIONS

    system = (Path(__file__).resolve().parent.parent / "prompts" / f"system.{PROMPT_VERSIONS['system']}.md").read_text()
    assert "Do not invent" in system and "ONLY the facts" in system
    assert "premium exposé voice" in system


def test_files_order_cover_and_delete(client, user):
    e = create_expose(client)
    eid = e["id"]
    ids = []
    for kind, color in (("photo", (255, 0, 0)), ("photo", (0, 255, 0)), ("floorplan", (0, 0, 255))):
        r = client.post(f"/api/exposes/{eid}/files", files={"file": ("x.png", make_png(color), "image/png")}, data={"kind": kind})
        assert r.status_code == 200, r.text
        ids.append(r.json())
    assert [f["is_cover"] for f in ids] == [True, False, False]
    assert client.get(ids[0]["url"]).headers["content-type"] == "image/png"
    # the first photo is always the cover: reordering moves it
    out = client.patch(f"/api/exposes/{eid}/files", json={"order": [ids[2]["id"], ids[1]["id"], ids[0]["id"]]}).json()
    assert [f["id"] for f in out] == [ids[2]["id"], ids[1]["id"], ids[0]["id"]]
    assert [f["is_cover"] for f in out] == [False, True, False]
    assert client.get(f"/api/exposes/{eid}").json()["cover_url"] == ids[1]["url"]
    # "make cover" moves a photo to the front of the list
    out = client.patch(f"/api/exposes/{eid}/files", json={"order": [f["id"] for f in out], "cover_id": ids[0]["id"]}).json()
    assert [f["id"] for f in out] == [ids[0]["id"], ids[2]["id"], ids[1]["id"]]
    assert [f["is_cover"] for f in out] == [True, False, False]
    out = client.patch(f"/api/exposes/{eid}/files", json={"order": [ids[1]["id"], ids[0]["id"], ids[2]["id"]]}).json()
    assert [f["is_cover"] for f in out] == [True, False, False] and out[0]["id"] == ids[1]["id"]
    assert client.delete(f"/api/exposes/{eid}/files/{ids[1]['id']}").status_code == 204
    files = client.get(f"/api/exposes/{eid}").json()["files"]
    assert len(files) == 2 and any(f["is_cover"] for f in files if f["kind"] == "photo")
    bad = client.post(f"/api/exposes/{eid}/files", files={"file": ("x.png", b"GIF89a....", "image/png")}, data={"kind": "photo"})
    assert bad.status_code == 422
    # files are only served to the owner
    client.post("/api/auth/logout")
    assert client.get(ids[0]["url"]).status_code == 404


def test_profile_house_style_and_logo(client, user):
    r = client.patch("/api/profile", json={"company": "ACME Immobilien", "brand_color": "#112233", "region": "ES",
                                          "house_style": {"layout": "luxury", "fonts": "serif-1", "palette": {
                                              "primary": "#111111", "secondary": "#222222", "accent": "#333333",
                                              "background": "#ffffff", "text": "#000000"}}})
    assert r.status_code == 200 and r.json()["house_style"]["layout"] == "luxury" and r.json()["region"] == "ES"
    r = client.post("/api/profile/logo", files={"file": ("logo.png", make_png(), "image/png")})
    assert r.status_code == 200 and r.json()["logo_url"] == "/api/profile/logo"
    assert client.get("/api/profile/logo").status_code == 200
    e = create_expose(client)
    assert e["style"]["layout"] == "luxury" and e["region"] == "ES"
    # brand data flows into the preview
    pv = client.get(f"/api/exposes/{e['id']}/preview").json()
    assert pv["brand"]["company"] == "ACME Immobilien" and pv["brand"]["logo_url"]


def test_delete_draft(client, user):
    e = create_expose(client)
    assert client.delete(f"/api/exposes/{e['id']}").status_code == 204
    assert client.get(f"/api/exposes/{e['id']}").status_code == 404
    with get_sessionmaker()() as s:
        assert s.query(Expose).count() == 0


def test_partial_style_patch_merges_into_stored_style(client, user):
    e = create_expose(client)
    base = e["style"]
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"layout": "modern"}})
    assert r.status_code == 200, r.text
    assert r.json()["style"] == {**base, "layout": "modern"}
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"palette": {"primary": "#112233"}}})
    assert r.status_code == 200, r.text
    assert r.json()["style"]["palette"] == {**base["palette"], "primary": "#112233"}
    r = client.patch(f"/api/exposes/{e['id']}", json={"style": {"fonts": "serif-1"}})
    assert r.json()["style"]["fonts"] == "serif-1" and r.json()["style"]["layout"] == "modern"


def test_list_summary_has_filterable_fields(client, user):
    e = create_expose(client, DE_FULL)
    client.patch(f"/api/exposes/{e['id']}", json={"data": {"property_type": "house", "marketing_type": "rent",
                                                           "address": {"city": "Leipzig"}}})
    create_expose(client)  # an empty draft
    rows = {r["id"]: r for r in client.get("/api/exposes").json()}
    row = rows[e["id"]]
    assert (row["property_type"], row["marketing_type"], row["city"]) == ("house", "rent", "Leipzig")
    assert row["created_at"] and row["created_at"] <= row["updated_at"]
    empty = next(r for r in rows.values() if r["id"] != e["id"])
    assert empty["city"] is None and empty["property_type"] is None


def _pdf_with_pictures() -> bytes:
    """Text plus: a photo (twice), a second photo, a small logo and a wide banner."""
    import io

    import fitz
    from PIL import Image

    def jpeg(size, color):
        buf = io.BytesIO()
        Image.new("RGB", size, color).save(buf, format="JPEG")
        return buf.getvalue()

    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), "Helle 3-Zimmer-Wohnung in Berlin, 92,5 m2 Wohnflaeche, Kaufpreis 450.000 EUR, Baujahr 1998")
    photo = jpeg((800, 600), "red")
    page.insert_image(fitz.Rect(72, 100, 272, 250), stream=photo)
    page.insert_image(fitz.Rect(300, 100, 500, 250), stream=photo)
    page.insert_image(fitz.Rect(72, 300, 272, 450), stream=jpeg((640, 480), "blue"))
    page.insert_image(fitz.Rect(72, 500, 122, 550), stream=jpeg((120, 120), "green"))
    page.insert_image(fitz.Rect(72, 600, 500, 630), stream=jpeg((2400, 420), "black"))
    return doc.tobytes()


def test_pdf_pictures_become_photos_once(client, user):
    eid = create_expose(client)["id"]
    pdf = _pdf_with_pictures()
    r = client.post(f"/api/exposes/{eid}/source-pdf", files={"file": ("sheet.pdf", pdf, "application/pdf")})
    assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
    files = client.get(f"/api/exposes/{eid}").json()["files"]
    assert [f["kind"] for f in files] == ["photo", "photo"]  # no duplicate, no logo, no banner
    assert [f["is_cover"] for f in files] == [True, False]

    # the same PDF again: the exposé already has images, nothing is added
    r = client.post(f"/api/exposes/{eid}/source-pdf", files={"file": ("sheet.pdf", pdf, "application/pdf")})
    assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
    assert len(client.get(f"/api/exposes/{eid}").json()["files"]) == 2


def test_footer_logo_is_per_expose(client, user):
    eid = create_expose(client)["id"]
    assert client.get(f"/api/exposes/{eid}").json()["footer_logo_url"] is None
    r = client.put(f"/api/exposes/{eid}/footer-logo", files={"file": ("logo.png", make_png(), "image/png")})
    assert r.status_code == 200, r.text
    url = r.json()["footer_logo_url"]
    assert url and r.json()["files"] == []  # not a photo
    assert client.get(url).status_code == 200
    # a new upload replaces it, a duplicate brings its own copy, removing it falls back to the profile logo
    again = client.put(f"/api/exposes/{eid}/footer-logo", files={"file": ("l2.png", make_png(), "image/png")}).json()
    assert again["footer_logo_url"] != url and client.get(url).status_code == 404
    dup = client.post(f"/api/exposes/{eid}/duplicate").json()
    assert dup["footer_logo_url"] and dup["footer_logo_url"] != again["footer_logo_url"]
    assert client.delete(f"/api/exposes/{eid}/footer-logo").json()["footer_logo_url"] is None
    bad = client.put(f"/api/exposes/{eid}/footer-logo", files={"file": ("x.txt", b"not an image", "text/plain")})
    assert bad.status_code == 422
