"""Watermark-free preview after payment, photos in the description prompt, affiliate codes, support form,
import from a listing URL."""
import io

from PIL import Image

from app.integrations.registry import get_integrations
from app.models import SupportMessage, User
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
    url = client.post(f"/api/exposes/{e['id']}/checkout").json()["url"]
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

    job = client.post(f"/api/exposes/{e['id']}/texts/generate", json={"kind": "welcome"}).json()["job_id"]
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
    assert client.get("/api/affiliate").json() == {"code": None, "link": None, "signups": 0, "customers": 0, "reward_inviter": 0, "reward_invitee": 0,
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
    complete_checkout(client, client.post(f"/api/exposes/{e['id']}/checkout").json()["url"])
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
    assert mail["to"] == "support@traveldraft.app" and mail["reply_to"] == "anna@example.com"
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
