"""Hooks for end-to-end tests against a deployed environment (apps/web/cypress, `npm run e2e:live`).

Everything here is dead unless `E2E_TEST_TOKEN` is set, and switches itself off again when Stripe runs with a live
key. A request that carries the token in `X-E2E-Token` skips the bot check and the per-address limits; the
`/api/e2e/*` endpoints additionally only ever touch accounts on `E2E_EMAIL_DOMAIN`, never a customer's. Mails to that
domain are not sent but kept (latest one per address) so a test can follow the link in them. Operator notifications
about such accounts are prefixed with "[e2e test]".
"""
import hashlib
import hmac
import json
from contextvars import ContextVar
from datetime import datetime

from app.config import get_settings

_trusted: ContextVar[bool] = ContextVar("e2e_trusted", default=False)


def enabled() -> bool:
    s = get_settings()
    return bool(s.e2e_test_token) and not s.stripe_secret_key.startswith(("sk_live", "rk_live"))


def trusted() -> bool:
    """True while handling a request that presented the test token."""
    return _trusted.get()


def is_test_email(email: str | None) -> bool:
    return enabled() and bool(email) and email.lower().endswith("@" + get_settings().e2e_email_domain.lower())


class E2ETokenMiddleware:
    """Marks requests that carry the valid token (plain ASGI, so the mark is visible to the endpoint)."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not enabled():
            return await self.app(scope, receive, send)
        given = next((v for k, v in scope["headers"] if k == b"x-e2e-token"), b"")
        mark = _trusted.set(hmac.compare_digest(given, get_settings().e2e_test_token.encode()))
        try:
            await self.app(scope, receive, send)
        finally:
            _trusted.reset(mark)


def _mail_key(email: str) -> str:
    return f"e2e/mail/{hashlib.sha256(email.lower().encode()).hexdigest()}.json"


def send_mail(to: str, subject: str, body: str, expires_at: datetime | None = None) -> None:
    """Sends a mail, except to a test address: that one is stored instead (no bounces from addresses nobody owns)."""
    from app.integrations.registry import get_integrations  # late: the registry imports half the app

    if is_test_email(to):
        get_integrations().storage.put(_mail_key(to), json.dumps({"subject": subject, "body": body}).encode(),
                                       "application/json")
        return
    get_integrations().mailer.send(to, subject, body, expires_at=expires_at)


def last_mail(email: str) -> dict | None:
    from app.integrations.registry import get_integrations

    storage = get_integrations().storage
    key = _mail_key(email)
    return json.loads(storage.get(key)) if storage.exists(key) else None


def forget_mail(email: str) -> None:
    from app.integrations.registry import get_integrations

    get_integrations().storage.delete(_mail_key(email))
