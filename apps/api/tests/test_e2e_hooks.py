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


def test_a_test_accounts_checkout_can_be_settled_without_the_payment_page(client, e2e_on):
    from tests.conftest import DE_FULL, confirm_email, create_expose

    client.post("/api/auth/register", json={**REG, "email": TEST})
    confirm_email(TEST)
    expose = create_expose(client, DE_FULL)
    session_id = client.post(f"/api/exposes/{expose['id']}/checkout", json={"withdrawal_waiver": True}).json()["url"].rsplit("/", 1)[1]

    assert client.post("/api/e2e/complete-checkout", json={"session_id": session_id}).status_code == 404  # no token
    r = client.post("/api/e2e/complete-checkout", json={"session_id": session_id}, headers=TOKEN)
    assert r.status_code == 200 and "checkout=success" in r.json()["path"]
    assert client.get(f"/api/exposes/{expose['id']}").json()["status"] == "purchased"
    assert len(client.get("/api/billing/invoices").json()) == 1
    unknown = client.post("/api/e2e/complete-checkout", json={"session_id": "cs_fake_nope"}, headers=TOKEN)
    assert unknown.status_code == 404


def test_a_customers_checkout_cannot_be_settled_this_way(client, e2e_on):
    from tests.conftest import DE_FULL, create_expose, register

    register(client, email="anna@example.com")
    expose = create_expose(client, DE_FULL)
    session_id = client.post(f"/api/exposes/{expose['id']}/checkout", json={"withdrawal_waiver": True}).json()["url"].rsplit("/", 1)[1]
    r = client.post("/api/e2e/complete-checkout", json={"session_id": session_id}, headers=TOKEN)
    assert (r.status_code, r.json()["error"]["code"]) == (422, "not_a_test_address")
    assert client.get(f"/api/exposes/{expose['id']}").json()["status"] == "draft"


def test_operator_messages_about_test_accounts_are_tagged(client, e2e_on):
    from app.integrations.registry import get_integrations

    client.post("/api/auth/register", json={**REG, "email": TEST})
    client.post("/api/auth/logout")
    client.post("/api/auth/register", json={**REG, "email": "anna@example.com"})
    first, second = get_integrations().notifier.outbox
    assert first.startswith("[e2e test] ") and not second.startswith("[e2e test]")
