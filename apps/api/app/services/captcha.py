"""Bot check for the public forms (sign-up, password reset, support) with Cloudflare Turnstile.
Switched on by TURNSTILE_SECRET_KEY; without it nothing is checked. The web app needs the matching site key
(NEXT_PUBLIC_TURNSTILE_SITE_KEY) to show the widget and send a token."""
import logging

import httpx

from app import e2e
from app.config import get_settings
from app.errors import ApiError

log = logging.getLogger("captcha")
VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


def enabled() -> bool:
    return bool(get_settings().turnstile_secret_key)


def verify(token: str | None, ip: str | None = None) -> None:
    """Raises 400 `captcha_required` / `captcha_failed`. If Cloudflare cannot be reached the request passes: the
    rate limits still apply, and an outage there must not lock everyone out of signing up."""
    if not enabled() or e2e.trusted():  # a test run cannot solve the challenge
        return
    if not token:
        raise ApiError(400, "captcha_required")
    data = {"secret": get_settings().turnstile_secret_key, "response": token}
    if ip:
        data["remoteip"] = ip
    try:
        r = httpx.post(VERIFY_URL, data=data, timeout=5)
        r.raise_for_status()
        result = r.json()
    except (httpx.HTTPError, ValueError) as exc:
        log.error("turnstile could not be reached, request let through: %s", type(exc).__name__)
        return
    if not result.get("success"):
        log.info("turnstile rejected a token: %s", result.get("error-codes"))
        raise ApiError(400, "captcha_failed")
