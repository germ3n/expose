"""Password hashing, opaque tokens, rate limiting, CSRF origin check, signed render tokens."""
import hashlib
import hmac
import secrets
import time
from urllib.parse import urlparse

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Request
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError, OperationalError
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app import e2e
from app.config import get_settings
from app.db import get_sessionmaker
from app.errors import ApiError, error_body
from app.models import RateLimitCounter

_hasher = PasswordHasher()  # argon2id by default
_DUMMY_HASH = _hasher.hash("dummy-password-for-timing")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    """Constant-ish time: verifies against a dummy hash when the user/hash is missing."""
    try:
        return _hasher.verify(password_hash or _DUMMY_HASH, password) and password_hash is not None
    except (VerificationError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    return _hasher.check_needs_rehash(password_hash)


def new_token() -> str:
    return secrets.token_urlsafe(32)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# ---- signed short-lived render token (PDF worker access) ------------------------------
def make_render_token(expose_id: str, ttl: int | None = None) -> str:
    s = get_settings()
    exp = int(time.time()) + (ttl or s.render_token_ttl_seconds)
    msg = f"render:{expose_id}:{exp}"
    sig = hmac.new(s.secret_key.encode(), msg.encode(), hashlib.sha256).hexdigest()
    return f"{exp}.{sig}"


def check_render_token(expose_id: str, token: str | None) -> bool:
    if not token or "." not in token:
        return False
    exp_s, sig = token.split(".", 1)
    if not exp_s.isdigit() or int(exp_s) < time.time():
        return False
    msg = f"render:{expose_id}:{exp_s}"
    expected = hmac.new(get_settings().secret_key.encode(), msg.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)


# ---- rate limiting (fixed-window counters in the DB so all instances share them; Cloud Armor is the outer layer) --
class RateLimiter:
    def check(self, key: str, limit: int, window: float = 60.0) -> None:
        key = key[:128]
        ws = int(time.time() // window) * int(window)  # unix time the window began, so windows of any length age alike
        count = 0
        for attempt in range(4):
            try:
                count = self._bump(key, ws)
                break
            except OperationalError:
                # MySQL deadlock / lock wait when several requests create the counter row at once
                if attempt == 3:
                    raise
                time.sleep(0.05 * (attempt + 1))
        if (count or 0) > limit:
            raise ApiError(429, "rate_limited", "too many requests")

    def _bump(self, key: str, ws: int) -> int:
        with get_sessionmaker()() as db:
            bump = update(RateLimitCounter).where(
                RateLimitCounter.key == key, RateLimitCounter.window_start == ws
            ).values(count=RateLimitCounter.count + 1)
            if db.execute(bump).rowcount == 0:
                try:
                    db.add(RateLimitCounter(key=key, window_start=ws, count=1))
                    db.flush()
                except IntegrityError:  # another instance created the row first
                    db.rollback()
                    db.execute(bump)
            count = db.scalar(select(RateLimitCounter.count).where(
                RateLimitCounter.key == key, RateLimitCounter.window_start == ws))
            db.commit()
        return count or 0

    def purge_expired(self, max_age_seconds: int = 2 * 86400) -> int:
        """Deletes counters whose window began more than `max_age_seconds` ago (the longest window in use is a day)."""
        cutoff = int(time.time()) - max_age_seconds
        with get_sessionmaker()() as db:
            n = db.execute(delete(RateLimitCounter).where(RateLimitCounter.window_start < cutoff)).rowcount
            db.commit()
        return n

    def reset(self) -> None:
        with get_sessionmaker()() as db:
            db.execute(delete(RateLimitCounter))
            db.commit()


rate_limiter = RateLimiter()


def client_ip(request: Request) -> str:
    """Client address. Behind the load balancer `trusted_proxy_hops` > 0 selects the X-Forwarded-For entry
    appended by our own infrastructure (counted from the right); earlier entries are client-controlled."""
    hops = get_settings().trusted_proxy_hops
    if hops > 0:
        parts = [p.strip() for p in request.headers.get("x-forwarded-for", "").split(",") if p.strip()]
        if len(parts) >= hops:
            return parts[-hops]
    return request.client.host if request.client else "unknown"


def ip_token(ip: str) -> str:
    """Keyed hash of a client address for rate-limit keys, so the counters table never holds the address itself."""
    return hmac.new(get_settings().secret_key.encode(), f"limit:{ip}".encode(), hashlib.sha256).hexdigest()[:32]


def auth_rate_limit(name: str):
    """FastAPI dependency factory limiting an auth endpoint per client IP."""

    def dep(request: Request) -> None:
        if e2e.trusted():  # a test run signs up and in dozens of times from one address
            return
        rate_limiter.check(f"{name}:{ip_token(client_ip(request))}", get_settings().auth_rate_limit_per_minute)

    return dep


# ---- CSRF: SameSite=Lax cookie + Origin / Fetch-Metadata validation on unsafe methods ------------
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
# Not called by browsers and authenticated by other means: Stripe signs its webhook, /internal/* is the job runner
# and PDF renderer behind OIDC (Cloud Tasks / the worker). Neither sends an Origin header.
# The Apple callback is a form POST from appleid.apple.com (response_mode=form_post). It changes nothing by itself:
# it only turns into a GET to the same path, where the OAuth state is checked (routers/auth.py).
CSRF_EXEMPT_PATHS = {"/api/webhooks/stripe", "/api/auth/apple/callback"}
CSRF_EXEMPT_PREFIXES = ("/internal/",)


class CsrfOriginMiddleware(BaseHTTPMiddleware):
    """Every state-changing request must prove where it comes from: an `Origin` header naming one of our origins,
    or (no Origin) `Sec-Fetch-Site: same-origin`. A request that carries neither is refused instead of trusted, so
    the check does not rest on the SameSite cookie attribute alone. Browsers send Origin on every non-GET fetch and
    form post; other clients have to set it.
    """

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if (request.method not in SAFE_METHODS and path not in CSRF_EXEMPT_PATHS
                and not path.startswith(CSRF_EXEMPT_PREFIXES)):
            origin = request.headers.get("origin")
            if origin:
                parsed = urlparse(origin)
                if origin == "null" or f"{parsed.scheme}://{parsed.netloc}" not in get_settings().cors_origin_list:
                    return JSONResponse(error_body("csrf_origin_mismatch", "origin not allowed"), status_code=403)
            elif request.headers.get("sec-fetch-site") != "same-origin":
                return JSONResponse(error_body("csrf_origin_mismatch", "origin header required"), status_code=403)
        return await call_next(request)
