"""Turnstile bot check (services/captcha.py): off without a secret, enforced on the public forms with one."""
import httpx
import pytest

from app.config import get_settings
from app.services import captcha

REG = {"email": "anna@example.com", "password": "correct-horse-1", "locale": "de", "region": "DE"}
SUPPORT = {"email": "anna@example.com", "message": "Hallo, ich habe eine Frage.", "topic": "general"}


@pytest.fixture
def turnstile(monkeypatch):
    """Switches the check on; `calls` records what was sent to Cloudflare, `answer` is what it replies."""
    monkeypatch.setenv("TURNSTILE_SECRET_KEY", "secret")
    get_settings.cache_clear()
    state = {"calls": [], "answer": {"success": True}}

    def post(url, data, timeout):
        state["calls"].append(data)
        if isinstance(state["answer"], Exception):
            raise state["answer"]
        return httpx.Response(200, json=state["answer"], request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "post", post)
    yield state
    monkeypatch.delenv("TURNSTILE_SECRET_KEY")
    get_settings.cache_clear()


def test_off_without_secret(client):
    assert not captcha.enabled()
    assert client.post("/api/auth/register", json=REG).status_code == 201


def test_token_required_and_verified(client, turnstile):
    r = client.post("/api/auth/register", json=REG)
    assert r.status_code == 400 and r.json()["error"]["code"] == "captcha_required"
    assert client.post("/api/auth/forgot-password", json={"email": REG["email"]}).status_code == 400
    assert client.post("/api/support", json=SUPPORT).status_code == 400
    assert turnstile["calls"] == []

    assert client.post("/api/auth/register", json={**REG, "captcha": "tok"}).status_code == 201
    assert turnstile["calls"][0]["response"] == "tok" and turnstile["calls"][0]["secret"] == "secret"
    assert client.post("/api/auth/forgot-password", json={"email": REG["email"], "captcha": "tok"}).status_code == 204
    assert client.post("/api/support", json={**SUPPORT, "captcha": "tok"}).status_code == 204


def test_rejected_token(client, turnstile):
    turnstile["answer"] = {"success": False, "error-codes": ["invalid-input-response"]}
    r = client.post("/api/auth/register", json={**REG, "captcha": "bad"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "captcha_failed"


def test_cloudflare_outage_lets_requests_through(client, turnstile):
    turnstile["answer"] = httpx.ConnectError("down")
    assert client.post("/api/auth/register", json={**REG, "captcha": "tok"}).status_code == 201
