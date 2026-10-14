"""Application kits: made from a CV (or an uploaded resume), written by the AI, edited, paid and downloaded like a CV."""
import pytest

from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.services import web_fetch
from tests.conftest import CV_FULL, create_expose, make_pdf, register

JOB = {"role": "Senior Product Designer", "company": "Fabrikam", "hiring_manager": "Anna Weber",
       "job_text": "We are looking for a Senior Product Designer to own our design system.", "tone": "concise"}


def _kit(client, cv=CV_FULL):
    register(client)
    cv_id = create_expose(client, {**cv, "theme": "sidebar", "accent": "#0F766E"})["id"]
    r = client.post("/api/kits", json={"cv_id": cv_id})
    assert r.status_code == 201, r.text
    return cv_id, r.json()["id"]


def test_a_kit_takes_a_copy_of_the_cv_and_its_design(client):
    cv_id, kid = _kit(client)
    kit = client.get(f"/api/exposes/{kid}/kit").json()
    assert kit["kind"] == "kit" and kit["source_cv_id"] == cv_id
    assert kit["cv"]["full_name"] == "Anna Becker" and kit["cv"]["theme"] == "sidebar"
    # later edits to the CV do not change the kit's copy
    client.put(f"/api/exposes/{cv_id}/cv", json={**CV_FULL, "full_name": "Anna B."})
    assert client.get(f"/api/exposes/{kid}/kit").json()["cv"]["full_name"] == "Anna Becker"
    # ... until the person takes a fresh copy
    r = client.put(f"/api/exposes/{kid}/kit/source", json={"cv_id": cv_id})
    assert r.json()["cv"]["full_name"] == "Anna B."
    # the dashboard tells kits and CVs apart
    kinds = {e["id"]: e["kind"] for e in client.get("/api/exposes").json()}
    assert kinds == {cv_id: "cv", kid: "kit"}


def test_a_kit_is_not_a_cv_and_a_cv_is_not_a_kit(client):
    cv_id, kid = _kit(client)
    assert client.get(f"/api/exposes/{cv_id}/kit").status_code == 404
    assert client.post("/api/kits", json={"cv_id": kid}).status_code == 404  # a kit cannot be a source


def test_generate_writes_letter_plan_and_messages(client):
    _, kid = _kit(client)
    client.put(f"/api/exposes/{kid}/kit", json=JOB)
    r = client.post(f"/api/exposes/{kid}/kit/generate")
    assert r.status_code == 200, r.text
    kit = r.json()
    assert len(kit["letter"]["paragraphs"]) == 3 and kit["letter"]["subject"]
    assert kit["letter"]["recipient"] == "Anna Weber\nFabrikam" and kit["letter"]["date"]  # filled in by the server
    assert kit["plan"]["days30"] and kit["plan"]["days60"] and kit["plan"]["days90"]
    assert len(kit["outreach"]["connection_note"]) <= 300 and kit["outreach"]["follow_up"]
    assert kit["role"] == JOB["role"] and kit["tone"] == "concise"  # the job stays as entered
    assert client.get(f"/api/exposes/{kid}").json()["title"] == "Fabrikam · Senior Product Designer"
    # what the model got: the CV and the ad, never the photo or the design
    prompt = get_integrations().ai.last_kit_prompt
    assert "Anna Becker" in prompt and "design system" in prompt and "sidebar" not in prompt


def test_generate_needs_a_cv_and_a_job(client):
    register(client)
    kid = client.post("/api/kits", json={}).json()["id"]
    r = client.post(f"/api/exposes/{kid}/kit/generate")
    assert r.status_code == 422 and r.json()["error"]["code"] == "kit_needs_cv"
    client.post(f"/api/exposes/{kid}/kit/resume", files={"file": ("cv.pdf", make_pdf("Alex Morgan, designer"), "application/pdf")})
    r = client.post(f"/api/exposes/{kid}/kit/generate")
    assert r.status_code == 422 and r.json()["error"]["code"] == "kit_needs_job"


def test_an_uploaded_resume_becomes_the_kits_cv(client):
    register(client)
    kid = client.post("/api/kits", json={}).json()["id"]
    r = client.post(f"/api/exposes/{kid}/kit/resume", files={"file": ("cv.pdf", make_pdf("Alex Morgan"), "application/pdf")})
    assert r.status_code == 200 and r.json()["cv"]["full_name"] == "Alex Morgan"
    assert [e["kind"] for e in client.get("/api/exposes").json()] == ["kit"]  # no extra CV document


def test_the_company_page_is_read_and_sent_along(client, monkeypatch):
    _, kid = _kit(client)
    seen = {}

    def fake_read(url):
        seen["url"] = url
        return "Fabrikam builds invoicing software for small businesses."

    monkeypatch.setattr(web_fetch, "read", fake_read)
    client.put(f"/api/exposes/{kid}/kit", json={**JOB, "job_text": None, "company_url": "fabrikam.example"})
    assert client.post(f"/api/exposes/{kid}/kit/generate").status_code == 200
    assert seen["url"] == "fabrikam.example"
    assert "invoicing software" in get_integrations().ai.last_kit_prompt


@pytest.mark.parametrize("url", ["http://127.0.0.1/", "http://localhost:8000/", "ftp://example.com/",
                                 "http://user:pw@example.com/", "http://example.com:8080/"])
def test_private_or_odd_urls_are_refused(url):
    with pytest.raises(ApiError) as err:
        web_fetch.fetch(url)
    assert err.value.status == 422


def test_page_text_drops_scripts_and_navigation():
    html = "<html><head><title>Fabrikam</title><script>steal()</script></head><body><nav>Home</nav>" \
           "<h1>Careers</h1><p>We build invoicing software.</p><footer>Imprint</footer></body></html>"
    text = web_fetch.page_text(html)
    assert "Careers" in text and "invoicing" in text and "steal" not in text and "Imprint" not in text


def test_a_kit_is_paid_downloaded_and_locked_like_a_cv(client, monkeypatch):
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "free_exposes_per_user", 1)
    _, kid = _kit(client)
    client.put(f"/api/exposes/{kid}/kit", json=JOB)
    assert client.post(f"/api/exposes/{kid}/download").status_code == 422  # no letter yet
    client.post(f"/api/exposes/{kid}/kit/generate")
    r = client.post(f"/api/exposes/{kid}/download")  # the free document of the account
    assert r.status_code == 200 and r.content.startswith(b"%PDF")
    assert "application-" in r.headers["content-disposition"]
    assert client.put(f"/api/exposes/{kid}/kit", json=JOB).status_code == 409  # final now
    assert client.post(f"/api/exposes/{kid}/kit/generate").status_code == 409
    copy = client.post(f"/api/exposes/{kid}/duplicate").json()  # a copy for the next job
    assert client.get(f"/api/exposes/{copy['id']}/kit").json()["letter"]["paragraphs"]


def test_render_data_of_a_kit(client):
    from app.security import make_render_token

    _, kid = _kit(client)
    client.put(f"/api/exposes/{kid}/kit", json=JOB)
    client.post(f"/api/exposes/{kid}/kit/generate")
    data = client.get(f"/api/exposes/{kid}/render-data?token={make_render_token(kid)}").json()
    assert data["kind"] == "kit" and data["theme"] == "sidebar" and data["kit"]["letter"]["paragraphs"]
    assert client.get(f"/api/exposes/{kid}/render-data?token=bogus").status_code == 404


def test_the_kit_has_its_own_price_and_return_page(client, monkeypatch):
    from app.config import get_settings

    _, kid = _kit(client)
    client.put(f"/api/exposes/{kid}/kit", json=JOB)
    client.post(f"/api/exposes/{kid}/kit/generate")
    seen = {}  # (tests start without a free document, so this goes to the payment page)
    gw = get_integrations().stripe
    original = gw.create_payment_checkout

    def spy(**kw):
        seen.update(kw)
        return original(**kw)

    monkeypatch.setattr(gw, "create_payment_checkout", spy)
    monkeypatch.setattr(get_settings(), "kit_price_cents", 1200)
    r = client.post(f"/api/exposes/{kid}/checkout")
    assert r.status_code == 200 and r.json()["url"]
    assert seen["amount_cents"] == 1200 and seen["product"] == "Application kit"
    assert f"/kit/{kid}" in seen["success_url"]
