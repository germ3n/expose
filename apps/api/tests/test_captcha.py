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


@pytest.fixture
def friendly(monkeypatch):
    """Switches on Friendly Captcha; `calls` records what was sent, `answer` is what frcapi replies."""
    monkeypatch.setenv("FRIENDLY_CAPTCHA_API_KEY", "frc-key")
    monkeypatch.setenv("FRIENDLY_CAPTCHA_SITEKEY", "FCMEXAMPLE")
    get_settings.cache_clear()
    state = {"calls": [], "answer": {"success": True}}

    def post(url, json, headers, timeout):
        state["calls"].append({"url": url, "json": json, "headers": headers})
        if isinstance(state["answer"], Exception):
            raise state["answer"]
        return httpx.Response(200, json=state["answer"], request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "post", post)
    yield state
    for k in ("FRIENDLY_CAPTCHA_API_KEY", "FRIENDLY_CAPTCHA_SITEKEY"):
        monkeypatch.delenv(k)
    get_settings.cache_clear()


def test_off_without_secret(client):
    assert not captcha.enabled()
    assert captcha.provider() == ""
    assert client.post("/api/auth/register", json=REG).status_code == 201


def test_friendly_token_required_and_verified(client, friendly):
    assert captcha.provider() == "friendly"
    assert client.post("/api/auth/register", json=REG).json()["error"]["code"] == "captcha_required"
    assert friendly["calls"] == []

    assert client.post("/api/auth/register", json={**REG, "captcha": "sol"}).status_code == 201
    sent = friendly["calls"][0]
    assert sent["url"].startswith("https://global.frcapi.com/") and sent["json"]["response"] == "sol"
    assert sent["json"]["sitekey"] == "FCMEXAMPLE" and sent["headers"]["X-API-Key"] == "frc-key"


def test_friendly_rejected_token(client, friendly):
    friendly["answer"] = {"success": False, "error": {"error_code": "verification_failed"}}
    r = client.post("/api/auth/register", json={**REG, "captcha": "bad"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "captcha_failed"


def test_friendly_bad_api_key_or_outage_lets_requests_through(client, friendly):
    friendly["answer"] = {"error": {"error_code": "auth_required"}}  # no "success" verdict
    assert client.post("/api/auth/register", json={**REG, "captcha": "sol"}).status_code == 201
    friendly["answer"] = httpx.ConnectError("down")
    assert client.post("/api/auth/register", json={**REG, "email": "b@example.com", "captcha": "sol"}).status_code == 201


def test_eu_endpoint_and_explicit_provider(client, monkeypatch):
    monkeypatch.setenv("FRIENDLY_CAPTCHA_API_KEY", "k")
    monkeypatch.setenv("FRIENDLY_CAPTCHA_EU", "true")
    monkeypatch.setenv("CAPTCHA_PROVIDER", "friendly")
    monkeypatch.setenv("TURNSTILE_SECRET_KEY", "also-set")  # explicit provider wins over Turnstile
    get_settings.cache_clear()
    seen = {}
    monkeypatch.setattr(httpx, "post", lambda url, json, headers, timeout: (seen.update(url=url), httpx.Response(200, json={"success": True}, request=httpx.Request("POST", url)))[1])
    assert captcha.provider() == "friendly"
    assert client.post("/api/auth/register", json={**REG, "captcha": "s"}).status_code == 201
    assert seen["url"].startswith("https://eu.frcapi.com/")
    for k in ("FRIENDLY_CAPTCHA_API_KEY", "FRIENDLY_CAPTCHA_EU", "CAPTCHA_PROVIDER", "TURNSTILE_SECRET_KEY"):
        monkeypatch.delenv(k)
    get_settings.cache_clear()


def test_token_required_and_verified(client, turnstile):
    r = client.post("/api/auth/register", json=REG)
    assert r.status_code == 400 and r.json()["error"]["code"] == "captcha_required"
    assert client.post("/api/auth/forgot-password", json={"email": REG["email"]}).status_code == 400
    assert client.post("/api/support", json=SUPPORT).status_code == 400
    assert turnstile["calls"] == []

    # login is protected too (the account need not exist: the captcha is checked first)
    assert client.post("/api/auth/login", json={"email": REG["email"], "password": "x"}).json()["error"]["code"] == "captcha_required"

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
