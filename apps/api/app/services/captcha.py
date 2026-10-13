"""Bot check for the public forms (sign-up, password reset, support). Two providers, selected with
CAPTCHA_PROVIDER or auto-detected from whichever credential is set:

- Cloudflare Turnstile  (TURNSTILE_SECRET_KEY, web: NEXT_PUBLIC_TURNSTILE_SITE_KEY)
- Friendly Captcha v2    (FRIENDLY_CAPTCHA_API_KEY + FRIENDLY_CAPTCHA_SITEKEY, web: NEXT_PUBLIC_FRIENDLY_SITEKEY)

Without a configured provider nothing is checked. If the provider's service cannot be reached the request is let
through: the rate limits still apply, and an outage there must not lock everyone out of signing up."""
import logging

import httpx

from app import e2e
from app.config import get_settings
from app.errors import ApiError

log = logging.getLogger("captcha")
TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
FRIENDLY_URL = "https://{region}frcapi.com/api/v2/captcha/siteverify"


def provider() -> str:
    """The active provider ("turnstile" / "friendly" / ""). A provider counts only with its credential set."""
    s = get_settings()
    chosen = s.captcha_provider or ("turnstile" if s.turnstile_secret_key else "friendly" if s.friendly_captcha_api_key else "")
    if chosen == "turnstile" and s.turnstile_secret_key:
        return "turnstile"
    if chosen == "friendly" and s.friendly_captcha_api_key:
        return "friendly"
    return ""


def enabled() -> bool:
    return provider() != ""


def verify(token: str | None, ip: str | None = None) -> None:
    """Raises 400 `captcha_required` / `captcha_failed`."""
    if not enabled() or e2e.trusted():  # a test run cannot solve the challenge
        return
    if not token:
        raise ApiError(400, "captcha_required")
    if provider() == "turnstile":
        _verify_turnstile(token, ip)
    else:
        _verify_friendly(token)


def _verify_turnstile(token: str, ip: str | None) -> None:
    data = {"secret": get_settings().turnstile_secret_key, "response": token}
    if ip:
        data["remoteip"] = ip
    try:
        r = httpx.post(TURNSTILE_URL, data=data, timeout=5)
        r.raise_for_status()
        result = r.json()
    except (httpx.HTTPError, ValueError) as exc:
        log.error("turnstile could not be reached, request let through: %s", type(exc).__name__)
        return
    if not result.get("success"):
        log.info("turnstile rejected a token: %s", result.get("error-codes"))
        raise ApiError(400, "captcha_failed")


def _verify_friendly(token: str) -> None:
    s = get_settings()
    url = FRIENDLY_URL.format(region="eu." if s.friendly_captcha_eu else "global.")
    body = {"response": token}
    if s.friendly_captcha_sitekey:
        body["sitekey"] = s.friendly_captcha_sitekey
    try:
        r = httpx.post(url, json=body, headers={"X-API-Key": s.friendly_captcha_api_key}, timeout=5)
        result = r.json()
    except (httpx.HTTPError, ValueError) as exc:
        log.error("friendly captcha could not be reached, request let through: %s", type(exc).__name__)
        return
    # a bad API key answers without a verdict (401/400): let the request through rather than lock everyone out
    if "success" not in result:
        log.error("friendly captcha gave no verdict (check FRIENDLY_CAPTCHA_API_KEY): %s", str(result)[:200])
        return
    if not result["success"]:
        log.info("friendly captcha rejected a token: %s", result.get("error"))
        raise ApiError(400, "captcha_failed")
