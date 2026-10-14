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
    assert client.post("/api/exposes", json={}, headers={"Origin": "null"}).status_code == 403
    r = client.post("/api/exposes", json={}, headers={"Origin": "http://localhost:3000"})
    assert r.status_code == 201


def test_csrf_missing_origin_is_refused():
    """HP-02: a state-changing request that says nothing about its origin is not trusted."""
    from fastapi.testclient import TestClient

    from app.main import app
    from tests.conftest import confirm_email

    body = {"email": "anna@example.com", "password": "correct-horse-1", "locale": "de", "region": "DE"}
    ours = {"Origin": "http://localhost:3000"}
    with TestClient(app) as bare:  # no default Origin header
        r = bare.post("/api/auth/register", json=body)  # unauthenticated endpoints too (login CSRF)
        assert r.status_code == 403 and r.json()["error"]["code"] == "csrf_origin_mismatch"
        assert bare.post("/api/auth/register", json=body, headers=ours).status_code == 201
        confirm_email("anna@example.com")
        eid = bare.post("/api/exposes", json={}, headers=ours).json()["id"]

        # the session cookie is there, the origin is not
        for method, path in (("post", "/api/exposes"), ("patch", f"/api/exposes/{eid}"), ("delete", f"/api/exposes/{eid}"),
                             ("post", "/api/auth/logout"), ("delete", "/api/account")):
            assert getattr(bare, method)(path).status_code == 403, path
        for site in ("cross-site", "same-site", "none"):
            assert bare.post("/api/exposes", json={}, headers={"Sec-Fetch-Site": site}).status_code == 403, site
        assert bare.get(f"/api/exposes/{eid}").status_code == 200  # nothing was deleted, reads are unaffected

        # accepted proofs: our Origin, or (no Origin) a same-origin fetch
        assert bare.patch(f"/api/exposes/{eid}", json={"data": {"rooms": 3}}, headers=ours).status_code == 200
        assert bare.post("/api/exposes", json={}, headers={"Sec-Fetch-Site": "same-origin"}).status_code == 201
        # Stripe cannot send an Origin: its webhook is exempt and checked by signature instead
        r = bare.post("/api/webhooks/stripe", content=b"{}", headers={"Stripe-Signature": "t=1,v1=bad"})
        assert r.status_code == 400 and r.json()["error"]["code"] == "invalid_signature"


def test_google_mock_login_and_open_redirect_guard(client):
    r = client.get("/api/auth/google/start?next=/de/dashboard", follow_redirects=False)
    assert r.status_code == 302 and "/api/auth/google/callback" in r.headers["location"]
    r = client.get("/api/auth/google/callback?mock=1", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/de/dashboard")
    me = client.get("/api/auth/me").json()
    assert me["email"] == "mock.google.user@expose-ai.app" and me["has_password"] is False

    client.post("/api/auth/logout")
    client.get("/api/auth/google/start?next=//evil.example", follow_redirects=False)
    r = client.get("/api/auth/google/callback?mock=1", follow_redirects=False)
    assert r.headers["location"] == "http://localhost:3000/"


def _verify_token(mail) -> str:
    link = next(ln for ln in mail["body"].splitlines() if ln.startswith("http"))
    return parse_qs(urlparse(link).query)["token"][0]


def test_register_sends_verification_and_link_verifies(client, mailer):
    u = register(client, locale="en", verify=False)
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
    register(client, verify=False)
    assert client.post("/api/auth/resend-verification").status_code == 204
    assert len(mailer.outbox) == 2
    client.post("/api/auth/logout")
    me = client.post("/api/auth/login", json={"email": "anna@example.com", "password": "correct-horse-1"}).json()
    assert me["email_verified"] is False


def test_registration_survives_mail_failure(client, mailer, monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("smtp down")

    monkeypatch.setattr(mailer, "send", boom)
    assert register(client, verify=False)["email_verified"] is False


def test_unconfirmed_accounts_cannot_use_the_api(client, mailer):
    register(client, verify=False)
    for method, path in (("post", "/api/exposes"), ("get", "/api/exposes"), ("get", "/api/profile"),
                         ("post", "/api/affiliate"), ("get", "/api/billing/invoices")):
        r = getattr(client, method)(path)
        assert r.status_code == 403 and r.json()["error"]["code"] == "email_not_verified", path
    # the account basics stay reachable so the user can get out of this state
    assert client.get("/api/auth/me").status_code == 200
    assert client.post("/api/auth/resend-verification").status_code == 204
    assert client.post("/api/support", json={"email": "a@example.com", "message": "Keine Mail erhalten."}).status_code == 204

    client.post("/api/auth/verify-email", json={"token": _verify_token(mailer.outbox[0])})
    assert client.post("/api/exposes").status_code == 201


def test_unconfirmed_account_cannot_reach_someone_elses_or_its_own_data_by_id(client):
    owner = register(client, email="owner@example.com")
    assert owner["email_verified"] is True
    eid = client.post("/api/exposes").json()["id"]
    client.post("/api/auth/logout")
    register(client, email="fresh@example.com", verify=False)
    for method, path in (("get", f"/api/exposes/{eid}"), ("get", f"/api/exposes/{eid}/preview"),
                         ("post", f"/api/exposes/{eid}/checkout"), ("post", f"/api/exposes/{eid}/download"),
                         ("post", f"/api/exposes/{eid}/texts/generate"), ("post", f"/api/exposes/{eid}/import-url")):
        assert getattr(client, method)(path).status_code == 403, path  # refused before anything is looked up


def test_free_expose_needs_a_confirmed_email(client, monkeypatch):
    from app.config import get_settings
    from tests.conftest import DE_FULL, confirm_email

    monkeypatch.setenv("FREE_EXPOSES_PER_USER", "1")
    get_settings.cache_clear()
    register(client, verify=False)
    assert client.get("/api/auth/me").json()["free_exposes_remaining"] == 1
    assert client.post("/api/exposes").status_code == 403
    confirm_email("anna@example.com")
    e = client.post("/api/exposes").json()
    assert client.patch(f"/api/exposes/{e['id']}", json={"data": DE_FULL}).status_code == 200
    assert client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["free"] is True
    get_settings.cache_clear()


def test_verification_can_be_switched_off(client, monkeypatch):
    from app.config import get_settings

    monkeypatch.setenv("REQUIRE_EMAIL_VERIFICATION", "0")
    get_settings.cache_clear()
    register(client, verify=False)
    assert client.post("/api/exposes").status_code == 201
    get_settings.cache_clear()


def test_every_signed_in_route_requires_a_confirmed_email():
    """Guards against a new route that checks only the session. The allowlist is the account basics."""
    from fastapi.routing import APIRoute

    from app.deps import current_user, verified_user
    from app.routers import auth, exposes, misc, profile

    allowed = {"/auth/me", "/auth/resend-verification", "/account", "/account/export"}

    def calls(dep) -> set:
        out = {dep.call}
        for d in dep.dependencies:
            out |= calls(d)
        return out

    routes = [r for m in (auth, exposes, misc, profile) for r in m.router.routes if isinstance(r, APIRoute)]
    assert len(routes) > 40  # the walk really sees the API
    assert sum(verified_user in calls(r.dependant) for r in routes) > 30
    session_only = sorted(
        r.path for r in routes if current_user in calls(r.dependant) and verified_user not in calls(r.dependant)
    )
    assert session_only == sorted(allowed)
