"""Watermark-free preview after payment, photos in the description prompt, affiliate codes, support form,
import from a listing URL."""
import io

import pytest
from PIL import Image

from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import SupportMessage, User
from app.services import listing_import
from tests.conftest import DE_FULL, complete_checkout, confirm_email, create_expose, register


def _jpeg(size=(900, 700), color=(40, 90, 160)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, "JPEG")
    return buf.getvalue()


def _job_done(client, job_id: str) -> dict:
    r = client.get(f"/api/jobs/{job_id}")
    assert r.status_code == 200, r.text
    return r.json()


# ---- watermark ------------------------------------------------------------------------------------------
def test_preview_loses_the_watermark_once_paid(client, user):
    e = create_expose(client, DE_FULL)
    assert client.get(f"/api/exposes/{e['id']}/preview").json()["watermark"] is True
    url = client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["url"]
    complete_checkout(client, url)
    assert client.get(f"/api/exposes/{e['id']}/preview").json()["watermark"] is False


# ---- photos in the description prompt -------------------------------------------------------------------
def test_description_prompt_gets_the_photos(client, user):
    e = create_expose(client, DE_FULL)
    for color in ((10, 10, 10), (200, 200, 200)):
        r = client.post(f"/api/exposes/{e['id']}/files", data={"kind": "photo"},
                        files={"file": ("a.jpg", _jpeg(size=(3000, 2000), color=color), "image/jpeg")})
        assert r.status_code == 200, r.text
    r = client.post(f"/api/exposes/{e['id']}/files", data={"kind": "floorplan"},
                    files={"file": ("plan.jpg", _jpeg(), "image/jpeg")})
    assert r.status_code == 200, r.text

    job = client.post(f"/api/exposes/{e['id']}/texts/generate", json={"kind": "object"}).json()["job_id"]
    assert _job_done(client, job)["status"] == "done"
    sent = get_integrations().ai.last_images
    assert len(sent) == 2  # photos only, no floor plan
    for blob in sent:
        img = Image.open(io.BytesIO(blob))
        assert img.format == "JPEG" and max(img.size) <= 1024

    # short texts never get photos
    client.post(f"/api/exposes/{e['id']}/texts/generate", json={"kind": "contact"})
    assert get_integrations().ai.last_images == []


# ---- affiliate ------------------------------------------------------------------------------------------
def test_affiliate_code_link_and_attribution(client, db):
    register(client, email="partner@example.com")
    assert client.get("/api/affiliate").json() == {"code": None, "link": None, "signups": 0, "customers": 0, "reward_inviter": 5, "reward_invitee": 0,
                        "reward_after": "signup", "reward_cap": 10, "rewarded_signups": 0}
    a = client.post("/api/affiliate").json()
    assert len(a["code"]) == 8 and a["link"].endswith(f"/?ref={a['code']}")
    assert client.post("/api/affiliate").json()["code"] == a["code"]  # stays the same
    client.post("/api/auth/logout")

    # sign-up through the link (body field), lower case is accepted
    client.post("/api/auth/register", json={"email": "one@example.com", "password": "correct-horse-1", "locale": "de",
                                            "region": "DE", "ref": a["code"].lower()})
    confirm_email("one@example.com")
    e = create_expose(client, DE_FULL)
    complete_checkout(client, client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["url"])
    client.post("/api/auth/logout")

    # sign-up through the cookie the web app sets; the cookie is cleared afterwards
    client.cookies.set("ref", a["code"])
    r = client.post("/api/auth/register", json={"email": "two@example.com", "password": "correct-horse-1",
                                                "locale": "de", "region": "DE"})
    assert r.status_code == 201 and 'ref=""' in r.headers.get("set-cookie", "")
    client.post("/api/auth/logout")
    client.cookies.delete("ref")

    # unknown codes are ignored
    client.post("/api/auth/register", json={"email": "three@example.com", "password": "correct-horse-1",
                                            "locale": "de", "region": "DE", "ref": "NOPE1234"})
    client.post("/api/auth/logout")

    partner = db.query(User).filter_by(email="partner@example.com").one()
    assert {u.email for u in db.query(User).filter_by(referred_by=partner.id)} == {"one@example.com", "two@example.com"}
    client.post("/api/auth/login", json={"email": "partner@example.com", "password": "correct-horse-1"})
    stats = client.get("/api/affiliate").json()
    assert (stats["signups"], stats["customers"]) == (2, 1)


def test_affiliate_requires_login(client):
    assert client.get("/api/affiliate").status_code == 401


# ---- support form ---------------------------------------------------------------------------------------
def test_support_message_is_stored_and_mailed(client, db, mailer):
    r = client.post("/api/support", json={"name": "Anna\nB", "email": "Anna@Example.com", "topic": "billing",
                                          "message": "Ich finde meine Rechnung nicht.", "locale": "de"})
    assert r.status_code == 204, r.text
    row = db.query(SupportMessage).one()
    assert (row.email, row.topic, row.user_id, row.name) == ("anna@example.com", "billing", None, "Anna B")
    mail = mailer.outbox[-1]
    assert mail["to"] == "support@expose-ai.app" and mail["reply_to"] == "anna@example.com"
    assert "Rechnung" in mail["body"]


def test_support_honeypot_validation_and_rate_limit(client, db, user):
    ok = {"email": "a@example.com", "message": "This is a real question."}
    assert client.post("/api/support", json={**ok, "website": "http://spam.example"}).status_code == 204
    assert db.query(SupportMessage).count() == 0
    assert client.post("/api/support", json={"email": "a@example.com", "message": "short"}).status_code == 422
    for _ in range(4):  # one request above already counted
        assert client.post("/api/support", json=ok).status_code == 204
    assert db.query(SupportMessage).filter(SupportMessage.user_id.isnot(None)).count() == 4  # linked to the account
    assert client.post("/api/support", json=ok).status_code == 429


# ---- import from a listing URL --------------------------------------------------------------------------
LISTING = """<html><head><title>3-Zimmer-Wohnung in Berlin</title>
<meta property="og:image" content="/img/cover.jpg">
<script type="application/ld+json">{"@type":"Apartment","image":["https://cdn.example.com/a.jpg","https://cdn.example.com/logo.svg"]}</script>
</head><body><nav>Home | Suche</nav><h1>Helle Wohnung mit Balkon</h1>
<p>Kaufpreis 450.000 EUR, 92,5 m2 Wohnflaeche, 3,5 Zimmer, Baujahr 1998. Die Wohnung liegt im dritten Stock eines
gepflegten Hauses und verfuegt ueber Balkon, Keller und Aufzug. Gaszentralheizung, Energieausweis vorhanden.</p>
<img src="https://cdn.example.com/a.jpg"><img src="/img/tiny.jpg"><script>ignore()</script></body></html>"""


def _fake_fetch(pages: dict):
    def fetch(url, *, max_bytes, accept):
        if url not in pages:
            raise ApiError(422, "import_failed")
        ctype, body = pages[url]
        return url, ctype, body
    return fetch


def test_read_page_extracts_text_and_photo_candidates():
    text, images = listing_import.read_page(LISTING, "https://portal.example.com/expose/1")
    assert "Kaufpreis 450.000 EUR" in text and "ignore()" not in text and "Home | Suche" not in text
    assert images == ["https://cdn.example.com/a.jpg", "https://portal.example.com/img/cover.jpg",
                      "https://portal.example.com/img/tiny.jpg"]


def test_import_url_fills_fields_and_photos(client, user, monkeypatch):
    monkeypatch.setattr(listing_import, "fetch", _fake_fetch({
        "https://portal.example.com/expose/1": ("text/html", LISTING.encode()),
        "https://cdn.example.com/a.jpg": ("image/jpeg", _jpeg()),
        "https://portal.example.com/img/cover.jpg": ("image/jpeg", _jpeg()),  # same bytes: duplicate
        "https://portal.example.com/img/tiny.jpg": ("image/jpeg", _jpeg(size=(120, 90))),
    }))
    e = create_expose(client, {"title": "Mein Titel"})
    r = client.post(f"/api/exposes/{e['id']}/import-url", json={"url": "https://portal.example.com/expose/1"})
    assert r.status_code == 200, r.text
    assert _job_done(client, r.json()["job_id"])["status"] == "done"
    out = client.get(f"/api/exposes/{e['id']}").json()
    assert out["data"]["title"] == "Mein Titel"  # manual values are kept
    assert out["data"]["price"] == 450000 and out["field_sources"]["price"] == "web"
    assert out["field_sources"]["condition"] == "ai"
    assert [f["kind"] for f in out["files"]] == ["photo"]


def test_import_url_blocked_site_and_bad_urls(client, user, monkeypatch):
    def blocked(url, *, max_bytes, accept):
        raise ApiError(422, "import_blocked")
    monkeypatch.setattr(listing_import, "fetch", blocked)
    e = create_expose(client)
    r = client.post(f"/api/exposes/{e['id']}/import-url", json={"url": "https://www.immobilienscout24.de/expose/1"})
    assert _job_done(client, r.json()["job_id"]) == {"status": "failed", "error_code": "import_blocked"}
    for bad in ("ftp://example.com/x", "https://user:pw@example.com/", "https://example.com:8443/x", "not a url at all"):
        r = client.post(f"/api/exposes/{e['id']}/import-url", json={"url": bad})
        assert r.status_code == 422 and r.json()["error"]["code"] == "import_url_invalid", bad


@pytest.mark.parametrize("host", ["localhost", "127.0.0.1", "169.254.169.254", "10.0.0.5", "[::1]", "192.168.1.1"])
def test_internal_addresses_are_refused(host):
    with pytest.raises(ApiError) as exc:
        listing_import.fetch(f"http://{host}/latest/meta-data", max_bytes=1000, accept="*/*")
    assert exc.value.code == "import_url_invalid"


def test_captcha_page_counts_as_blocked():
    with pytest.raises(ApiError) as exc:
        listing_import.read_page("<html><body><p>Ich bin kein Roboter</p></body></html>", "https://x.example/")
    assert exc.value.code == "import_blocked"


# ---- sign-up limit per address --------------------------------------------------------------------------
def _signup(client, n, ip="203.0.113.7"):
    return client.post("/api/auth/register", headers={"X-Forwarded-For": f"{ip}, 10.0.0.1"},
                       json={"email": f"u{n}@example.com", "password": "correct-horse-1", "locale": "de", "region": "DE"})


def test_signups_per_address_are_limited_in_a_rolling_window(client, db, monkeypatch):
    from datetime import timedelta

    from app.config import get_settings
    from app.models import SignupEvent

    monkeypatch.setenv("SIGNUP_MAX_PER_IP", "5")
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "2")
    get_settings.cache_clear()
    for n in range(5):
        assert _signup(client, n).status_code == 201
        client.post("/api/auth/logout")
    r = _signup(client, 5)
    assert r.status_code == 429 and r.json()["error"]["code"] == "signup_limit_reached"
    assert db.query(User).filter_by(email="u5@example.com").count() == 0
    assert _signup(client, 6, ip="198.51.100.9").status_code == 201  # another network is not affected
    client.post("/api/auth/logout")
    assert all("203.0.113.7" not in e.ip_hash for e in db.query(SignupEvent))  # only hashes are stored

    # deleting an account does not free a slot ...
    client.post("/api/auth/login", json={"email": "u0@example.com", "password": "correct-horse-1"})
    assert client.delete("/api/account").status_code == 204
    assert _signup(client, 7).status_code == 429
    # ... but time does: the oldest sign-up leaves the 12 hour window
    oldest = db.query(SignupEvent).order_by(SignupEvent.created_at).first()
    oldest.created_at = oldest.created_at - timedelta(hours=12, minutes=1)
    db.commit()
    assert _signup(client, 8).status_code == 201
    assert _signup(client, 9).status_code == 429
    get_settings.cache_clear()


def test_google_signup_takes_the_affiliate_code_from_the_start_url(client, db):
    register(client, email="partner@example.com")
    code = client.post("/api/affiliate").json()["code"]
    client.post("/api/auth/logout")
    client.get(f"/api/auth/google/start?next=/de/dashboard&ref={code.lower()}", follow_redirects=False)
    assert "ref" not in client.cookies  # nothing but the short-lived OAuth state cookie is set
    assert client.get("/api/auth/google/callback?mock=1", follow_redirects=False).status_code == 302
    partner = db.query(User).filter_by(email="partner@example.com").one()
    assert [u.email for u in db.query(User).filter_by(referred_by=partner.id)] == ["mock.google.user@expose-ai.app"]
