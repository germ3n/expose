"""Hooks for end-to-end tests against a deployment (app/e2e.py): dead without the token, limited to test addresses."""
import pytest

from app.config import get_settings

TOKEN = {"X-E2E-Token": "let-me-test"}
TEST = "run1@e2e.example.com"
REG = {"password": "correct-horse-1", "locale": "en", "region": "DE"}


@pytest.fixture
def e2e_on(monkeypatch):
    monkeypatch.setenv("E2E_TEST_TOKEN", "let-me-test")
    get_settings.cache_clear()
    yield
    monkeypatch.delenv("E2E_TEST_TOKEN")
    get_settings.cache_clear()


def test_endpoints_do_not_exist_without_a_configured_token(client):
    for path, body in (("mail-link", {"email": TEST, "kind": "verify-email"}), ("free-exposes", {"email": TEST, "n": 5}),
                       ("delete-accounts", {"emails": [TEST]})):
        assert client.post(f"/api/e2e/{path}", json=body, headers=TOKEN).status_code == 404


def test_endpoints_need_the_token_and_a_test_address(client, e2e_on):
    body = {"email": TEST, "kind": "verify-email"}
    assert client.post("/api/e2e/mail-link", json=body).status_code == 404
    assert client.post("/api/e2e/mail-link", json=body, headers={"X-E2E-Token": "wrong"}).status_code == 404
    # a customer's address is refused even with the token
    r = client.post("/api/e2e/mail-link", json={**body, "email": "anna@example.com"}, headers=TOKEN)
    assert (r.status_code, r.json()["error"]["code"]) == (422, "not_a_test_address")
    assert client.post("/api/e2e/free-exposes", json={"email": "anna@example.com", "n": 9}, headers=TOKEN).status_code == 422


def test_a_live_stripe_key_switches_everything_off(client, e2e_on, monkeypatch):
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_live_123")
    get_settings.cache_clear()
    try:
        r = client.post("/api/e2e/mail-link", json={"email": TEST, "kind": "verify-email"}, headers=TOKEN)
        assert r.status_code == 404
    finally:
        monkeypatch.setenv("STRIPE_SECRET_KEY", "")
        get_settings.cache_clear()


def test_mail_to_a_test_address_is_kept_instead_of_sent(client, e2e_on, mailer):
    assert client.post("/api/auth/register", json={**REG, "email": TEST}).status_code == 201
    assert mailer.outbox == []  # nothing left the building
    path = client.post("/api/e2e/mail-link", json={"email": TEST, "kind": "verify-email"}, headers=TOKEN).json()["path"]
    assert path.startswith("/en/verify-email?token=")
    assert client.post("/api/auth/verify-email", json={"token": path.split("token=")[1]}).status_code == 204
    assert client.get("/api/auth/me").json()["email_verified"] is True

    # customers still get their mail
    client.post("/api/auth/logout")
    client.post("/api/auth/register", json={**REG, "email": "anna@example.com"})
    assert [m["to"] for m in mailer.outbox] == ["anna@example.com"]


def test_free_brochures_and_deletion_of_test_accounts(client, e2e_on):
    client.post("/api/auth/register", json={**REG, "email": TEST})
    assert client.post("/api/e2e/free-exposes", json={"email": TEST, "n": 30}, headers=TOKEN).status_code == 204
    assert client.get("/api/auth/me").json()["free_exposes_remaining"] == 30  # conftest sets the standard allowance to 0
    r = client.post("/api/e2e/delete-accounts", json={"emails": [TEST, "ghost@e2e.example.com"]}, headers=TOKEN)
    assert r.json() == {"deleted": 1}
    assert client.post("/api/auth/login", json={"email": TEST, "password": REG["password"]}).status_code == 401


def test_the_token_lifts_the_signup_limit(client, e2e_on, monkeypatch):
    monkeypatch.setenv("SIGNUP_MAX_PER_IP", "1")
    get_settings.cache_clear()
    try:
        assert client.post("/api/auth/register", json={**REG, "email": "a@e2e.example.com"}).status_code == 201
        client.post("/api/auth/logout")
        assert client.post("/api/auth/register", json={**REG, "email": "b@e2e.example.com"}).status_code == 429
        assert client.post("/api/auth/register", json={**REG, "email": "b@e2e.example.com"}, headers=TOKEN).status_code == 201
    finally:
        monkeypatch.setenv("SIGNUP_MAX_PER_IP", "0")
        get_settings.cache_clear()
