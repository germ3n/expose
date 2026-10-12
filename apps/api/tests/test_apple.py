"""Sign in with Apple: mock flow outside production, the form-post hand-over, and the signed client secret."""
import base64
import json

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature

from app.config import get_settings
from app.models import OAuthIdentity
from app.routers import auth


def test_mock_login_creates_an_apple_account(client, db):
    r = client.get("/api/auth/apple/start?next=/de/dashboard", follow_redirects=False)
    assert r.status_code == 302 and "/api/auth/apple/callback" in r.headers["location"]
    r = client.get("/api/auth/apple/callback?mock=1", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/de/dashboard")
    me = client.get("/api/auth/me").json()
    assert me["email"] == "mock.apple.user@expose-ai.app" and me["has_password"] is False
    assert [i.provider for i in db.query(OAuthIdentity)] == ["apple"]
    # a second sign-in finds the same account
    client.post("/api/auth/logout")
    client.get("/api/auth/apple/start", follow_redirects=False)
    client.get("/api/auth/apple/callback?mock=1", follow_redirects=False)
    assert db.query(OAuthIdentity).count() == 1


def test_form_post_from_apple_becomes_a_get_and_passes_the_origin_check(client):
    r = client.post("/api/auth/apple/callback", data={"code": "c0de", "state": "st", "id_token": "x.y.z"},
                    headers={"Origin": "https://appleid.apple.com"}, follow_redirects=False)
    assert r.status_code == 303
    assert r.headers["location"].endswith("/api/auth/apple/callback?code=c0de&state=st")  # the id_token is not passed on


def test_cancel_at_apple_returns_to_the_login_page(client):
    r = client.get("/api/auth/apple/callback?error=user_cancelled_authorize", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/login?error=oauth_failed")


def test_not_available_in_production_without_credentials(client, monkeypatch):
    monkeypatch.setenv("ENV", "prod")
    get_settings.cache_clear()
    try:
        assert client.get("/api/auth/apple/start", follow_redirects=False).status_code == 404
        assert client.get("/api/auth/apple/callback?mock=1", follow_redirects=False).status_code == 404
    finally:
        monkeypatch.setenv("ENV", "test")
        get_settings.cache_clear()


def test_client_secret_is_a_short_lived_es256_token(monkeypatch):
    key = ec.generate_private_key(ec.SECP256R1())
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()).decode()
    for k, v in {"APPLE_CLIENT_ID": "app.expose.web", "APPLE_TEAM_ID": "TEAM123456", "APPLE_KEY_ID": "KEY1234567",
                 "APPLE_PRIVATE_KEY": pem.replace("\n", "\\n")}.items():  # as it would sit in an env file
        monkeypatch.setenv(k, v)
    get_settings.cache_clear()
    try:
        assert get_settings().apple_configured
        token = auth._apple_secret()
        head, body, sig = (base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)) for p in token.split("."))
        assert json.loads(head) == {"alg": "ES256", "kid": "KEY1234567", "typ": "JWT"}
        claims = json.loads(body)
        assert claims["iss"] == "TEAM123456" and claims["sub"] == "app.expose.web"
        assert claims["aud"] == "https://appleid.apple.com" and 0 < claims["exp"] - claims["iat"] <= 600
        # the signature verifies against the public key (raises otherwise)
        der = encode_dss_signature(int.from_bytes(sig[:32], "big"), int.from_bytes(sig[32:], "big"))
        key.public_key().verify(der, token.rsplit(".", 1)[0].encode(), ec.ECDSA(hashes.SHA256()))
    finally:
        for k in ("APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"):
            monkeypatch.delenv(k)
        get_settings.cache_clear()
