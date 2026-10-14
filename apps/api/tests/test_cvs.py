"""The CV content endpoints: generate from notes, extract from a doc, draft a section, save by hand, download."""
from tests.conftest import create_expose, register


def _cv(client):
    register(client)
    return create_expose(client)["id"]


def test_a_new_cv_is_empty(client):
    cv = client.get(f"/api/exposes/{_cv(client)}/cv").json()
    assert cv["kind"] == "cv" and cv["full_name"] is None and cv["experience"] == []


def test_generate_fills_the_cv_and_persists(client):
    eid = _cv(client)
    r = client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "Designer, 8 years."})
    assert r.status_code == 200
    cv = r.json()
    assert cv["full_name"] and cv["experience"]
    assert client.get(f"/api/exposes/{eid}/cv").json()["full_name"] == cv["full_name"]   # persisted
    assert client.get(f"/api/exposes/{eid}").json()["title"] == cv["full_name"]          # shown on the dashboard


def test_extract_from_document(client):
    eid = _cv(client)
    r = client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "document", "text": "Alex Morgan, designer."})
    assert r.status_code == 200 and r.json()["experience"]


def test_generate_keeps_the_chosen_design_and_colour(client):
    eid = _cv(client)
    assert client.put(f"/api/exposes/{eid}/cv", json={"theme": "sidebar", "accent": "#0F766E", "font": "serif"}).status_code == 200
    cv = client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"}).json()
    assert cv["theme"] == "sidebar" and cv["accent"] == "#0F766E" and cv["font"] == "serif"


def test_accent_must_be_a_hex_colour(client):
    eid = _cv(client)
    assert client.put(f"/api/exposes/{eid}/cv", json={"accent": "red; background: url(x)"}).status_code == 422
    assert client.put(f"/api/exposes/{eid}/cv", json={"accent": None}).status_code == 200


def test_draft_one_section_keeps_the_rest(client):
    eid = _cv(client)
    mine = {"kind": "cv", "full_name": "Sam Lee", "summary": "Mine."}
    assert client.put(f"/api/exposes/{eid}/cv", json=mine).status_code == 200
    r = client.post(f"/api/exposes/{eid}/cv/section", json={"section": "skills", "notes": "Figma, research"})
    assert r.status_code == 200
    cv = r.json()
    assert cv["skills"] and cv["full_name"] == "Sam Lee" and cv["summary"] == "Mine." and cv["experience"] == []
    # contact details are typed in, never drafted
    assert client.post(f"/api/exposes/{eid}/cv/section", json={"section": "contact", "notes": "x"}).status_code == 422


def test_manual_save_and_lock(client, db):
    from app.models import Expose
    eid = _cv(client)
    cv = client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"}).json()
    cv["full_name"] = "Edited Name"
    assert client.put(f"/api/exposes/{eid}/cv", json=cv).json()["full_name"] == "Edited Name"
    # a downloaded CV is locked
    db.get(Expose, eid).status = "downloaded"
    db.commit()
    assert client.put(f"/api/exposes/{eid}/cv", json=cv).status_code == 409


def test_download_needs_a_name_and_one_entry(client, monkeypatch):
    from app.config import get_settings
    monkeypatch.setenv("FREE_EXPOSES_PER_USER", "1")
    get_settings.cache_clear()
    eid = _cv(client)
    assert client.post(f"/api/exposes/{eid}/download").status_code == 422        # empty CV
    client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"})
    r = client.post(f"/api/exposes/{eid}/download")
    assert r.status_code == 200 and r.content[:4] == b"%PDF"


def test_not_my_cv_is_404(client):
    eid = _cv(client)
    client.post("/api/auth/logout")
    register(client, email="other@example.com")
    assert client.get(f"/api/exposes/{eid}/cv").status_code == 404


def test_upload_a_pdf_builds_a_cv(client):
    import pymupdf

    eid = _cv(client)
    doc = pymupdf.open()
    doc.new_page().insert_text((72, 90), "Alex Morgan. Senior Product Designer at Northwind since 2021.")
    pdf = doc.tobytes()
    r = client.post(f"/api/exposes/{eid}/cv/upload", files={"file": ("cv.pdf", pdf, "application/pdf")})
    assert r.status_code == 200 and r.json()["experience"]
    assert client.get(f"/api/exposes/{eid}/cv").json()["full_name"]  # persisted


def _png() -> bytes:
    import io

    from PIL import Image
    buf = io.BytesIO()
    Image.new("RGB", (1600, 2000), (40, 90, 160)).save(buf, format="PNG")
    return buf.getvalue()


def test_photo_upload_replace_and_remove(client):
    eid = _cv(client)
    r = client.put(f"/api/exposes/{eid}/cv/photo", files={"file": ("me.png", _png(), "image/png")})
    assert r.status_code == 200
    first = r.json()["photo"]
    assert first and client.get(f"/api/files/{first}").headers["content-type"] == "image/png"
    # it is stored small enough for print, and survives a hand edit and an AI rewrite of the whole CV
    import io

    from PIL import Image
    assert max(Image.open(io.BytesIO(client.get(f"/api/files/{first}").content)).size) <= 900
    assert client.put(f"/api/exposes/{eid}/cv", json={"full_name": "Sam Lee", "photo": "someone-elses"}).json()["photo"] == first
    assert client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"}).json()["photo"] == first
    # a new upload replaces it; removing clears it
    second = client.put(f"/api/exposes/{eid}/cv/photo", files={"file": ("me.png", _png(), "image/png")}).json()["photo"]
    assert second != first and client.get(f"/api/files/{first}").status_code == 404
    assert client.delete(f"/api/exposes/{eid}/cv/photo").json()["photo"] is None
    assert client.get(f"/api/files/{second}").status_code == 404


def test_photo_must_be_an_image(client):
    eid = _cv(client)
    r = client.put(f"/api/exposes/{eid}/cv/photo", files={"file": ("me.png", b"not an image", "image/png")})
    assert r.status_code == 422


def test_photo_is_private_and_reaches_the_renderer(client):
    from app.security import make_render_token
    eid = _cv(client)
    pid = client.put(f"/api/exposes/{eid}/cv/photo", files={"file": ("me.png", _png(), "image/png")}).json()["photo"]
    token = make_render_token(eid)
    data = client.get(f"/api/exposes/{eid}/cv/render-data?token={token}").json()
    assert data["photo_url"] == f"/api/files/{pid}?token={token}"
    client.post("/api/auth/logout")
    assert client.get(f"/api/files/{pid}").status_code == 404           # no session, no token
    assert client.get(data["photo_url"]).status_code == 200            # the renderer's token works


def test_a_duplicate_gets_its_own_photo(client):
    eid = _cv(client)
    client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"})
    pid = client.put(f"/api/exposes/{eid}/cv/photo", files={"file": ("me.png", _png(), "image/png")}).json()["photo"]
    copy = client.post(f"/api/exposes/{eid}/duplicate").json()["id"]
    cid = client.get(f"/api/exposes/{copy}/cv").json()["photo"]
    assert cid and cid != pid
    client.delete(f"/api/exposes/{eid}/cv/photo")
    assert client.get(f"/api/files/{cid}").status_code == 200           # the copy keeps its photo


def test_ai_calls_share_a_budget_per_account(client, monkeypatch):
    from app.config import get_settings
    monkeypatch.setenv("AI_JOBS_PER_HOUR", "2")
    get_settings.cache_clear()
    a, b = _cv(client), create_expose(client)["id"]
    assert client.post(f"/api/exposes/{a}/cv/generate", json={"mode": "brief", "text": "x"}).status_code == 200
    assert client.post(f"/api/exposes/{b}/cv/section", json={"section": "skills", "notes": "Figma"}).status_code == 200
    r = client.post(f"/api/exposes/{b}/cv/generate", json={"mode": "brief", "text": "x"})   # a second CV gives no new budget
    assert r.status_code == 429 and r.json()["error"]["code"] == "ai_rate_limited"
    get_settings.cache_clear()


def test_a_failing_model_is_a_clean_error_and_changes_nothing(client, monkeypatch):
    from app.integrations.registry import get_integrations
    eid = _cv(client)
    client.put(f"/api/exposes/{eid}/cv", json={"full_name": "Sam Lee"})

    def boom(**kwargs):
        raise RuntimeError("model down")

    monkeypatch.setattr(get_integrations().ai, "generate_cv", boom)
    r = client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"})
    assert r.status_code == 502 and r.json()["error"]["code"] == "ai_failed"
    assert client.get(f"/api/exposes/{eid}/cv").json()["full_name"] == "Sam Lee"


def test_a_locked_cv_takes_no_ai_and_no_photo(client, db):
    from app.models import Expose
    eid = _cv(client)
    db.get(Expose, eid).status = "downloaded"
    db.commit()
    assert client.post(f"/api/exposes/{eid}/cv/generate", json={"mode": "brief", "text": "x"}).status_code == 409
    assert client.put(f"/api/exposes/{eid}/cv/photo", files={"file": ("me.png", _png(), "image/png")}).status_code == 409


def test_upload_rejects_what_is_not_a_readable_pdf(client):
    import pymupdf
    eid = _cv(client)
    assert client.post(f"/api/exposes/{eid}/cv/upload", files={"file": ("cv.pdf", b"hello", "application/pdf")}).status_code == 422
    doc = pymupdf.open()
    doc.new_page()   # a page without any text, like a scan
    r = client.post(f"/api/exposes/{eid}/cv/upload", files={"file": ("cv.pdf", doc.tobytes(), "application/pdf")})
    assert r.status_code == 422 and r.json()["error"]["code"] == "pdf_unreadable"
