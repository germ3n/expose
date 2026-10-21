"""Ops dashboard at /api/ops: numbers, outages and application health for the operators. Read-only, aggregates only
(services/ops_stats.py, services/uptime.py): it shows no personal data.

Sign-in is with GitHub (an OAuth App; settings OPS_GITHUB_*). Only the numeric GitHub user ids in OPS_GITHUB_USERS
get in, checked again on every request, so removing an id ends that session at once. The session is a signed cookie
of its own, scoped to /api/ops, holding nothing but the GitHub id. Without a GitHub app the dashboard answers 404,
except for a mock sign-in in dev/test.
"""
import hashlib
import hmac
import logging

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, Form, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from itsdangerous import BadData, URLSafeTimedSerializer
from sqlalchemy.orm import Session

from app import ops_ui
from app.config import get_settings
from app.db import get_db
from app.errors import ApiError
from app.security import client_ip, ip_token, rate_limiter
from app.services import notify, ops_stats, uptime

router = APIRouter(include_in_schema=False)
log = logging.getLogger("ops")

COOKIE = "ops_session"
COOKIE_PATH = "/api/ops"
# no-referrer would make browsers send "Origin: null" with the sign-out form, which the CSRF check refuses
HEADERS = {
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; "
                               "frame-ancestors 'none'; base-uri 'none'",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
}

_oauth = OAuth()
_registered = False


def _github():
    global _registered
    s = get_settings()
    if not _registered:
        _oauth.register(
            name="github", client_id=s.ops_github_client_id, client_secret=s.ops_github_client_secret,
            authorize_url="https://github.com/login/oauth/authorize",
            access_token_url="https://github.com/login/oauth/access_token",
            api_base_url="https://api.github.com/",
            client_kwargs={},  # no scope: only the public profile's numeric id is read
        )
        _registered = True
    return _oauth.github


def _mock_allowed() -> bool:
    return get_settings().env in ("dev", "test")


def _require_enabled() -> None:
    if not (get_settings().ops_github_configured or _mock_allowed()):
        raise ApiError(404, "not_found")


def _serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(get_settings().secret_key, salt="ops-session")


def _allowed(gh_id) -> bool:
    ids = {x.strip() for x in get_settings().ops_github_users.split(",") if x.strip()}
    return gh_id is not None and str(gh_id) in ids


def _signed_in(request: Request) -> bool:
    raw = request.cookies.get(COOKIE)
    if not raw:
        return False
    try:
        data = _serializer().loads(raw, max_age=get_settings().ops_session_hours * 3600)
    except BadData:
        return False
    return isinstance(data, dict) and _allowed(data.get("id"))  # removed from OPS_GITHUB_USERS since signing in


def _csrf(request: Request) -> str:
    raw = request.cookies.get(COOKIE, "")
    return hmac.new(get_settings().secret_key.encode(), f"ops-csrf:{raw}".encode(), hashlib.sha256).hexdigest()


def _url(path: str = "") -> str:
    # through the web app's origin: the one the CSRF check accepts (in dev, :3000 proxies /api)
    return f"{get_settings().app_base_url.rstrip('/')}/api/ops{path}"


def _html(body: str, status_code: int = 200) -> HTMLResponse:
    return HTMLResponse(body, status_code=status_code, headers=HEADERS)


def _title() -> str:
    return f"{get_settings().app_name} · Ops"


@router.get("/ops")
def dashboard(request: Request, db: Session = Depends(get_db)):
    _require_enabled()
    if not _signed_in(request):
        return RedirectResponse(_url("/login"), status_code=302)
    return _html(ops_ui.dashboard(ops_stats.collect(db), uptime.fetch(), csrf=_csrf(request)))


@router.get("/ops/login")
def login_page(request: Request):
    _require_enabled()
    if _signed_in(request):
        return RedirectResponse(_url(), status_code=302)
    hint = "" if get_settings().ops_github_configured else (
        '<p class="muted">No GitHub app configured: this is the mock sign-in of dev/test.</p>')
    body = ('<section><h2>Sign in</h2><p>Operators only. Sign in with an authorised GitHub account.</p>'
            f'<p><a class="btn" href="/api/ops/auth/start">Sign in with GitHub</a></p>{hint}</section>')
    return _html(ops_ui.page(_title(), body))


@router.get("/ops/auth/start")
async def auth_start(request: Request):
    _require_enabled()
    s = get_settings()
    callback = f"{s.api_public_url.rstrip('/')}/api/ops/auth/callback"
    if not s.ops_github_configured:
        return RedirectResponse(callback + "?mock=1", status_code=302)
    return await _github().authorize_redirect(request, callback)


@router.get("/ops/auth/callback")
async def auth_callback(request: Request, mock: int = 0, error: str | None = None):
    _require_enabled()
    s = get_settings()
    rate_limiter.check(f"ops-login:{ip_token(client_ip(request))}", 20, window=3600)
    if error:  # e.g. "access_denied": cancelled at GitHub
        return _html(ops_ui.page(_title(), '<section><p>Sign-in cancelled.</p>'
                                           '<p><a href="/api/ops/login">Back</a></p></section>'), 400)
    if not s.ops_github_configured:
        if not (mock and _mock_allowed()):
            raise ApiError(404, "not_found")
        gh_id = 0
    else:
        try:
            token = await _github().authorize_access_token(request)
            resp = await _github().get("user", token=token)
            resp.raise_for_status()
            gh_id = resp.json().get("id")
        except Exception as exc:  # noqa: BLE001
            raise ApiError(400, "oauth_failed") from exc
    if gh_id is None:
        raise ApiError(400, "oauth_failed")
    if not _allowed(gh_id):
        log.warning("ops sign-in refused for GitHub id %s", gh_id)
        notify.ops_event("refused a sign-in by a GitHub account that is not on OPS_GITHUB_USERS")
        body = (f'<section><h2>Not authorised</h2><p>This GitHub account (id <code>{ops_ui.e(gh_id)}</code>) has no '
                'access. To grant it, add the id to OPS_GITHUB_USERS.</p><p><a href="/api/ops/login">Back</a></p></section>')
        return _html(ops_ui.page(_title(), body), 403)
    resp = RedirectResponse(_url(), status_code=302)
    resp.set_cookie(COOKIE, _serializer().dumps({"id": gh_id}), max_age=s.ops_session_hours * 3600, httponly=True,
                    secure=s.cookie_secure, samesite="lax", path=COOKIE_PATH)
    log.info("ops sign-in: GitHub id %s", gh_id)
    notify.ops_event("signed in")
    return resp


@router.post("/ops/logout")
def logout(request: Request, csrf: str = Form("")):
    _require_enabled()
    if _signed_in(request) and not hmac.compare_digest(csrf or "", _csrf(request)):
        raise ApiError(403, "csrf_token_invalid")
    resp = RedirectResponse(_url("/login"), status_code=303)
    resp.delete_cookie(COOKIE, path=COOKIE_PATH)
    return resp
