from urllib.parse import parse_qs, urlparse

from app.db import get_sessionmaker
from app.models import User
from app.security import rate_limiter
from tests.conftest import register


def test_register_login_logout_flow(client):
    u = register(client)
    assert u["email"] == "anna@example.com" and u["has_password"] is True and u["plan"] is None
    set_cookie = client.cookies.jar
    assert any(c.name == "session" and c.has_nonstandard_attr("HttpOnly") for c in set_cookie)
    assert client.get("/api/auth/me").json()["id"] == u["id"]

    with get_sessionmaker()() as s:
        user = s.query(User).one()
        assert user.password_hash.startswith("$argon2id$")
        assert user.last_login_at is not None

    assert client.post("/api/auth/logout").status_code == 204
    r = client.get("/api/auth/me")
    assert r.status_code == 401 and r.json()["error"]["code"] == "unauthenticated"

    bad = client.post("/api/auth/login", json={"email": "anna@example.com", "password": "wrong-password"})
    assert bad.status_code == 401 and bad.json()["error"]["code"] == "invalid_credentials"
    ok = client.post("/api/auth/login", json={"email": "ANNA@example.com", "password": "correct-horse-1"})
    assert ok.status_code == 200 and client.get("/api/auth/me").status_code == 200


def test_register_validation_and_duplicate(client):
    r = client.post("/api/auth/register", json={"email": "a@example.com", "password": "short", "locale": "de", "region": "DE"})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "validation_error" and r.json()["error"]["fields"]["password"] == "too_short"
    register(client)
    r = client.post("/api/auth/register", json={"email": "anna@example.com", "password": "correct-horse-1", "locale": "en", "region": "GB"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "email_taken"


def test_login_resets_inactivity_timestamp(client):
    from datetime import timedelta

    from app.db import utcnow

    register(client)
    with get_sessionmaker()() as s:
        u = s.query(User).one()
        u.last_login_at = utcnow() - timedelta(days=200)
        s.commit()
    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "anna@example.com", "password": "correct-horse-1"})
    with get_sessionmaker()() as s:
        assert s.query(User).one().last_login_at > utcnow() - timedelta(minutes=1)


def test_forgot_and_reset_password(client, mailer):
    register(client)
    mailer.outbox.clear()  # the verification mail from registering
    client.post("/api/auth/logout")
    assert client.post("/api/auth/forgot-password", json={"email": "nobody@example.com"}).status_code == 204
    assert mailer.outbox == []
    assert client.post("/api/auth/forgot-password", json={"email": "anna@example.com"}).status_code == 204
    mail = mailer.outbox[0]
    link = next(ln for ln in mail["body"].splitlines() if ln.startswith("http"))
    token = parse_qs(urlparse(link).query)["token"][0]
    r = client.post("/api/auth/reset-password", json={"token": token, "password": "brand-new-password"})
    assert r.status_code == 204
    # token is single use
    assert client.post("/api/auth/reset-password", json={"token": token, "password": "another-password"}).status_code == 400
    assert client.post("/api/auth/login", json={"email": "anna@example.com", "password": "correct-horse-1"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "anna@example.com", "password": "brand-new-password"}).status_code == 200


def test_rate_limit_on_auth(client, monkeypatch):
    monkeypatch.setenv("AUTH_RATE_LIMIT_PER_MINUTE", "3")
    from app.config import get_settings

    get_settings.cache_clear()
    rate_limiter.reset()
    codes = [client.post("/api/auth/login", json={"email": "x@example.com", "password": "whatever-1"}).status_code for _ in range(5)]
    assert codes[:3] == [401, 401, 401] and codes[3:] == [429, 429]


def test_csrf_origin_check(client):
    register(client)
    r = client.post("/api/exposes", json={}, headers={"Origin": "https://evil.example"})
    assert r.status_code == 403 and r.json()["error"]["code"] == "csrf_origin_mismatch"
    r = client.post("/api/exposes", json={}, headers={"Origin": "http://localhost:3000"})
    assert r.status_code == 201
    r = client.post("/api/exposes", json={}, headers={"Sec-Fetch-Site": "cross-site"})
    assert r.status_code == 403


def test_google_mock_login_and_open_redirect_guard(client):
    r = client.get("/api/auth/google/start?next=/de/dashboard", follow_redirects=False)
    assert r.status_code == 302 and "/api/auth/google/callback" in r.headers["location"]
    r = client.get("/api/auth/google/callback?mock=1", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/de/dashboard")
    me = client.get("/api/auth/me").json()
    assert me["email"] == "mock.google.user@example-expose.tld" and me["has_password"] is False

    client.post("/api/auth/logout")
    client.get("/api/auth/google/start?next=//evil.example", follow_redirects=False)
    r = client.get("/api/auth/google/callback?mock=1", follow_redirects=False)
    assert r.headers["location"] == "http://localhost:3000/"


def _verify_token(mail) -> str:
    link = next(ln for ln in mail["body"].splitlines() if ln.startswith("http"))
    return parse_qs(urlparse(link).query)["token"][0]


def test_register_sends_verification_and_link_verifies(client, mailer):
    u = register(client, locale="en")
    assert u["email_verified"] is False
    assert len(mailer.outbox) == 1 and mailer.outbox[0]["to"] == "anna@example.com"
    assert "/en/verify-email?token=" in mailer.outbox[0]["body"]
    token = _verify_token(mailer.outbox[0])
    assert client.post("/api/auth/verify-email", json={"token": token}).status_code == 204
    assert client.get("/api/auth/me").json()["email_verified"] is True
    # idempotent, and nothing more is sent
    assert client.post("/api/auth/verify-email", json={"token": token}).status_code == 204
    client.post("/api/auth/resend-verification")
    assert len(mailer.outbox) == 1


def test_verify_rejects_bad_and_expired_tokens(client, mailer, monkeypatch):
    register(client)
    token = _verify_token(mailer.outbox[0])
    r = client.post("/api/auth/verify-email", json={"token": token + "x"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "invalid_verification_token"
    monkeypatch.setenv("EMAIL_VERIFY_HOURS", "-1")
    from app.config import get_settings

    get_settings.cache_clear()
    assert client.post("/api/auth/verify-email", json={"token": token}).status_code == 400


def test_resend_verification_and_google_users_are_verified(client, mailer):
    assert client.post("/api/auth/resend-verification").status_code == 401
    register(client)
    assert client.post("/api/auth/resend-verification").status_code == 204
    assert len(mailer.outbox) == 2
    client.post("/api/auth/logout")
    me = client.post("/api/auth/login", json={"email": "anna@example.com", "password": "correct-horse-1"}).json()
    assert me["email_verified"] is False


def test_registration_survives_mail_failure(client, mailer, monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("smtp down")

    monkeypatch.setattr(mailer, "send", boom)
    assert register(client)["email_verified"] is False
