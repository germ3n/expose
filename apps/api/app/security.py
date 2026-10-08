"""Password hashing, opaque tokens, rate limiting, CSRF origin check, signed render tokens."""
import hashlib
import hmac
import secrets
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.config import get_settings
from app.errors import ApiError, error_body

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


# ---- rate limiting (in-process sliding window; Cloud Armor is the outer layer) --------------
class RateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window: float = 60.0) -> None:
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and q[0] <= now - window:
                q.popleft()
            if len(q) >= limit:
                raise ApiError(429, "rate_limited", "too many requests")
            q.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = RateLimiter()


def auth_rate_limit(name: str):
    """FastAPI dependency factory limiting an auth endpoint per client IP."""

    def dep(request: Request) -> None:
        ip = request.client.host if request.client else "unknown"
        rate_limiter.check(f"{name}:{ip}", get_settings().auth_rate_limit_per_minute)

    return dep


# ---- CSRF: SameSite=Lax cookie + Origin / Fetch-Metadata validation on unsafe methods ------------
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
CSRF_EXEMPT_PATHS = {"/api/webhooks/stripe"}


class CsrfOriginMiddleware(BaseHTTPMiddleware):
    """Browsers always send Origin on cross-site unsafe requests. Reject if it is not one of ours.

    Requests without Origin/Sec-Fetch-Site (non-browser clients) cannot carry a victim's cookie
    in a CSRF attack and are allowed.
    """

    async def dispatch(self, request: Request, call_next):
        if request.method not in SAFE_METHODS and request.url.path not in CSRF_EXEMPT_PATHS:
            origin = request.headers.get("origin")
            allowed = get_settings().cors_origin_list
            if origin:
                parsed = urlparse(origin)
                norm = f"{parsed.scheme}://{parsed.netloc}"
                if origin != "null" and norm in allowed:
                    pass
                else:
                    return JSONResponse(error_body("csrf_origin_mismatch", "origin not allowed"), status_code=403)
            else:
                site = request.headers.get("sec-fetch-site")
                if site and site not in ("same-origin", "none"):
                    return JSONResponse(error_body("csrf_origin_mismatch", "cross-site request"), status_code=403)
        return await call_next(request)
