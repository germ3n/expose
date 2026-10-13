"""Facebook Login: mock flow outside production, missing e-mail address, cancel, and no access without credentials."""
from app.config import get_settings
from app.models import OAuthIdentity


def test_mock_login_creates_a_facebook_account(client, db):
    r = client.get("/api/auth/facebook/start?next=/de/dashboard", follow_redirects=False)
    assert r.status_code == 302 and "/api/auth/facebook/callback" in r.headers["location"]
    r = client.get("/api/auth/facebook/callback?mock=1", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/de/dashboard")
    me = client.get("/api/auth/me").json()
    assert me["email"] == "mock.facebook.user@expose-ai.app" and me["has_password"] is False
    assert [i.provider for i in db.query(OAuthIdentity)] == ["facebook"]


def test_cancel_at_facebook_returns_to_the_login_page(client):
    r = client.get("/api/auth/facebook/callback?error=access_denied", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/login?error=oauth_failed")


def test_not_available_in_production_without_credentials(client, monkeypatch):
    monkeypatch.setenv("ENV", "prod")
    get_settings.cache_clear()
    try:
        assert client.get("/api/auth/facebook/start", follow_redirects=False).status_code == 404
        assert client.get("/api/auth/facebook/callback?mock=1", follow_redirects=False).status_code == 404
    finally:
        monkeypatch.setenv("ENV", "test")
        get_settings.cache_clear()


def test_account_without_an_email_address_is_sent_back_with_a_reason(client, monkeypatch):
    from types import SimpleNamespace

    from app.routers import auth

    class FakeFacebook:
        async def authorize_access_token(self, request):
            return {"access_token": "t"}

        async def get(self, path, params, token):
            assert path == "me" and params == {"fields": "id,email"}
            return SimpleNamespace(raise_for_status=lambda: None, json=lambda: {"id": "123"})  # no e-mail

    monkeypatch.setenv("FACEBOOK_APP_ID", "1")
    monkeypatch.setenv("FACEBOOK_APP_SECRET", "s")
    get_settings.cache_clear()
    monkeypatch.setattr(auth, "_facebook", lambda: FakeFacebook())
    try:
        r = client.get("/api/auth/facebook/callback?code=c&state=s", follow_redirects=False)
        assert r.status_code == 302 and r.headers["location"].endswith("/login?error=oauth_no_email")
        assert client.get("/api/auth/me").status_code == 401
    finally:
        monkeypatch.delenv("FACEBOOK_APP_ID")
        monkeypatch.delenv("FACEBOOK_APP_SECRET")
        get_settings.cache_clear()
