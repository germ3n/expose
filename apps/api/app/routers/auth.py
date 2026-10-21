import base64
import json
import time
from urllib.parse import quote, urlencode

from authlib.integrations.starlette_client import OAuth
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from fastapi import APIRouter, Depends, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db, get_sessionmaker
from app.deps import current_user, session_token
from app.errors import ApiError
from app.models import User
from app.repositories import billing as billing_repo
from app.schemas import ErrorResponse, ForgotIn, LoginIn, RegisterIn, ResetIn, UserOut, VerifyEmailIn
from app.security import auth_rate_limit, client_ip, rate_limiter
from app.services import accounts, affiliate, captcha, cleanup, data_export, invites
from app.services.billing import LIVE_STATUSES, is_comp

router = APIRouter(tags=["auth"])


def set_session_cookie(response: Response, token: str) -> None:
    s = get_settings()
    response.set_cookie(
        s.session_cookie_name, token, max_age=s.session_days * 86400, httponly=True, secure=s.cookie_secure,
        samesite="lax", path="/",
    )


def _ua(request: Request) -> str | None:
    return request.headers.get("user-agent")


@router.post("/auth/register", status_code=201, response_model=UserOut,
             responses={409: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("register"))])
def register(body: RegisterIn, request: Request, response: Response, db: Session = Depends(get_db)):
    captcha.verify(body.captcha, client_ip(request))
    ref = body.ref or request.cookies.get(affiliate.COOKIE)
    user, token = accounts.register(db, body, _ua(request), ref=ref, ip=client_ip(request))
    set_session_cookie(response, token)
    response.delete_cookie(affiliate.COOKIE, path="/")
    invites.claim_pending(db, user, request, response)  # only when e-mail confirmation is switched off
    return accounts.user_out(db, user)


@router.post("/auth/login", response_model=UserOut, responses={401: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("login"))])
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    captcha.verify(body.captcha, client_ip(request))
    user, token = accounts.login(db, body.email, body.password, _ua(request))
    set_session_cookie(response, token)
    invites.claim_pending(db, user, request, response)  # an invite link opened before signing in
    return accounts.user_out(db, user)


@router.post("/auth/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    accounts.logout(db, session_token(request))
    response.delete_cookie(get_settings().session_cookie_name, path="/")
    response.status_code = 204
    return response


@router.get("/auth/me", response_model=UserOut, responses={401: {"model": ErrorResponse}})
def me(request: Request, response: Response, user: User = Depends(current_user), db: Session = Depends(get_db)):
    # the web app asks on every page load: catches a remembered invite whatever way the account got usable
    invites.claim_pending(db, user, request, response)
    return accounts.user_out(db, user)


@router.post("/auth/verify-email", status_code=204, responses={400: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("verify"))])
def verify_email(body: VerifyEmailIn, request: Request, db: Session = Depends(get_db)):
    user = accounts.verify_email(db, body.token)
    response = Response(status_code=204)
    invites.claim_pending(db, user, request, response)  # the account can use a remembered invite now
    return response


@router.post("/auth/resend-verification", status_code=204, responses={401: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("resend_verify"))])
def resend_verification(user: User = Depends(current_user)):
    accounts.send_verification(user)
    return Response(status_code=204)


@router.post("/auth/forgot-password", status_code=204, dependencies=[Depends(auth_rate_limit("forgot"))])
def forgot_password(body: ForgotIn, request: Request, db: Session = Depends(get_db)):
    captcha.verify(body.captcha, client_ip(request))
    accounts.forgot_password(db, body.email)
    return Response(status_code=204)


@router.post("/auth/reset-password", status_code=204, responses={400: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("reset"))])
def reset_password(body: ResetIn, db: Session = Depends(get_db)):
    accounts.reset_password(db, body.token, body.password)
    return Response(status_code=204)


@router.get("/account/export", responses={429: {"model": ErrorResponse}})
def export_account(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """GDPR access and portability: everything stored about the account as a JSON download."""
    rate_limiter.check(f"export:{user.id}", 10, window=3600)
    return JSONResponse(
        data_export.export(db, user),
        headers={"Content-Disposition": 'attachment; filename="account-data.json"', "Cache-Control": "no-store"},
    )


@router.delete("/account", status_code=204, responses={409: {"model": ErrorResponse}})
def delete_account(response: Response, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """GDPR erasure on request. Active subscriptions must be cancelled first (customer portal); a complimentary plan
    (invite link) has nothing to cancel and does not block it."""
    sub = billing_repo.latest_subscription(db, user.id)
    if sub and sub.status in LIVE_STATUSES and not is_comp(sub):
        raise ApiError(409, "active_subscription")
    cleanup.delete_account(db, user)
    response = Response(status_code=204)
    response.delete_cookie(get_settings().session_cookie_name, path="/")
    return response


# ---- Google OIDC (authlib). Mock flow when GOOGLE_CLIENT_ID/SECRET are not configured ------------------
_oauth = OAuth()
_registered = False


def _google():
    global _registered
    s = get_settings()
    if not _registered:
        _oauth.register(
            name="google",
            client_id=s.google_client_id,
            client_secret=s.google_client_secret,
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
            client_kwargs={"scope": "openid email"},  # the account needs nothing from the Google profile
        )
        _registered = True
    return _oauth.google


def _safe_next(value: str | None) -> str:
    if value and value.startswith("/") and not value.startswith("//") and "\\" not in value:
        return value
    return "/"


async def _finish_oauth(request: Request, provider: str, info: dict, next_path: str):
    """Signs the visitor in (creating the account on a first visit) and sends them on to `next_path`."""
    s = get_settings()
    ua = request.headers.get("user-agent")
    ref = request.session.pop("ref", None) or request.cookies.get(affiliate.COOKIE)
    invite_code = request.cookies.get(invites.COOKIE)
    ip = client_ip(request)

    def work() -> tuple[str, bool]:
        with get_sessionmaker()() as db:
            user, tok = accounts.login_or_create_oauth(
                db, provider=provider, sub=info["sub"], email=info["email"], email_verified=bool(info.get("email_verified")),
                # the UI language of the page the visitor came from (/de/..., /en/...); the provider is not asked for it
                locale=(info.get("locale") or next_path.strip("/").split("/")[0])[:2], user_agent=ua, ref=ref, ip=ip,
            )
            # the provider has confirmed the address, so a remembered invite can be redeemed right away
            return tok, invites.redeem_pending(db, user, invite_code)

    try:
        token_value, invite_done = await run_in_threadpool(work)
    except ApiError as exc:
        if exc.code != "signup_limit_reached":
            raise
        # a browser navigation, not an API call: show the reason on the login page instead of raw JSON
        return RedirectResponse(f"{s.app_base_url.rstrip('/')}/login?error={exc.code}", status_code=302)
    resp = RedirectResponse(s.app_base_url.rstrip("/") + quote(next_path, safe="/?=&%#:"), status_code=302)
    set_session_cookie(resp, token_value)
    resp.delete_cookie(affiliate.COOKIE, path="/")
    if invite_done:
        resp.delete_cookie(invites.COOKIE, path="/")
    return resp


@router.get("/auth/google/start", status_code=302)
async def google_start(request: Request, next: str = "/", ref: str | None = None):
    s = get_settings()
    request.session["next"] = _safe_next(next)
    # affiliate code of this visit: travels in the short-lived OAuth state cookie, so it needs no cookie of its own
    request.session["ref"] = affiliate.normalize(ref)
    callback = f"{s.api_public_url.rstrip('/')}/api/auth/google/callback"
    if not s.google_configured:
        return RedirectResponse(callback + "?mock=1", status_code=302)
    return await _google().authorize_redirect(request, callback)


@router.get("/auth/google/callback", status_code=302)
async def google_callback(request: Request, mock: int = 0):
    s = get_settings()
    next_path = _safe_next(request.session.pop("next", "/"))
    if not s.google_configured:
        info = {"sub": "mock-google-user", "email": "mock.google.user@expose-ai.app", "email_verified": True,
                "locale": "de"}
    else:
        try:
            token = await _google().authorize_access_token(request)
        except Exception as exc:  # noqa: BLE001
            raise ApiError(400, "oauth_failed") from exc
        info = token.get("userinfo") or {}
        if not info.get("sub") or not info.get("email"):
            raise ApiError(400, "oauth_failed")
    return await _finish_oauth(request, "google", info, next_path)


# ---- Sign in with Apple (OIDC). The client secret is a short-lived JWT signed with the Apple key -------------
_apple_registered = False


def _apple_secret() -> str:
    """Apple wants the client secret as an ES256 JWT (team id as issuer, Services ID as subject)."""
    s = get_settings()
    now = int(time.time())
    claims = {"iss": s.apple_team_id, "iat": now, "exp": now + 600, "aud": "https://appleid.apple.com", "sub": s.apple_client_id}
    key = serialization.load_pem_private_key(s.apple_private_key.replace("\\n", "\n").encode(), password=None)

    def part(obj: dict) -> bytes:
        return base64.urlsafe_b64encode(json.dumps(obj, separators=(",", ":")).encode()).rstrip(b"=")

    signing_input = part({"alg": "ES256", "kid": s.apple_key_id, "typ": "JWT"}) + b"." + part(claims)
    # JWS wants the raw r||s pair, not the DER structure the library returns
    r, sig_s = decode_dss_signature(key.sign(signing_input, ec.ECDSA(hashes.SHA256())))  # type: ignore[union-attr, call-arg]
    signature = base64.urlsafe_b64encode(r.to_bytes(32, "big") + sig_s.to_bytes(32, "big")).rstrip(b"=")
    return (signing_input + b"." + signature).decode()


def _apple():
    global _apple_registered
    s = get_settings()
    if not _apple_registered:
        _oauth.register(
            name="apple",
            client_id=s.apple_client_id,
            server_metadata_url="https://appleid.apple.com/.well-known/openid-configuration",
            # only the e-mail address: the name is not asked for
            client_kwargs={"scope": "openid email", "token_endpoint_auth_method": "client_secret_post"},
        )
        _apple_registered = True
    _oauth.apple.client_secret = _apple_secret()  # fresh each time: it is only valid for minutes
    return _oauth.apple


def _mock_allowed() -> bool:
    """Without a provider's credentials there is a mock flow, like Google's, but only outside production."""
    return get_settings().env in ("dev", "test")


@router.get("/auth/apple/start", status_code=302, responses={404: {"model": ErrorResponse}})
async def apple_start(request: Request, next: str = "/", ref: str | None = None):
    s = get_settings()
    if not s.apple_configured and not _mock_allowed():
        raise ApiError(404, "not_found")
    request.session["next"] = _safe_next(next)
    request.session["ref"] = affiliate.normalize(ref)
    callback = f"{s.api_public_url.rstrip('/')}/api/auth/apple/callback"
    if not s.apple_configured:
        return RedirectResponse(callback + "?mock=1", status_code=302)
    # Apple only hands out the e-mail address with response_mode=form_post (see apple_callback_post)
    return await _apple().authorize_redirect(request, callback, response_mode="form_post")


@router.post("/auth/apple/callback", status_code=303, include_in_schema=False)
async def apple_callback_post(request: Request):
    """Apple answers with a cross-site form POST. Our cookies are SameSite=Lax, so this request arrives without
    the OAuth state cookie: nothing is decided here. The code and state are handed to the same path as a GET,
    a top-level navigation that carries the cookie, and everything is verified there."""
    form = await request.form()
    params = {k: str(form[k]) for k in ("code", "state", "error") if form.get(k)}
    target = f"{get_settings().api_public_url.rstrip('/')}/api/auth/apple/callback"
    return RedirectResponse(f"{target}?{urlencode(params)}", status_code=303)


@router.get("/auth/apple/callback", status_code=302)
async def apple_callback(request: Request, mock: int = 0, error: str | None = None):
    s = get_settings()
    next_path = _safe_next(request.session.pop("next", "/"))
    if error:  # e.g. the visitor pressed "Cancel" at Apple
        return RedirectResponse(f"{s.app_base_url.rstrip('/')}/login?error=oauth_failed", status_code=302)
    if not s.apple_configured:
        if not (mock and _mock_allowed()):
            raise ApiError(404, "not_found")
        info = {"sub": "mock-apple-user", "email": "mock.apple.user@expose-ai.app", "email_verified": True}
    else:
        try:
            token = await _apple().authorize_access_token(request)
        except Exception as exc:  # noqa: BLE001
            raise ApiError(400, "oauth_failed") from exc
        info = dict(token.get("userinfo") or {})
        if not info.get("sub") or not info.get("email"):
            raise ApiError(400, "oauth_failed")
        info["email_verified"] = str(info.get("email_verified")).lower() == "true"  # Apple sends "true" as a string
    return await _finish_oauth(request, "apple", info, next_path)


# ---- Facebook Login (Meta). Plain OAuth 2: the account is read from the Graph API, there is no id token ---------
_facebook_registered = False


def _facebook():
    global _facebook_registered
    s = get_settings()
    if not _facebook_registered:
        _oauth.register(
            name="facebook",
            client_id=s.facebook_app_id,
            client_secret=s.facebook_app_secret,
            # unversioned endpoints: Meta serves them with the app's own default API version, so nothing here expires
            authorize_url="https://www.facebook.com/dialog/oauth",
            access_token_url="https://graph.facebook.com/oauth/access_token",
            api_base_url="https://graph.facebook.com/",
            client_kwargs={"scope": "email"},  # only the e-mail address; "public_profile" is not asked for
        )
        _facebook_registered = True
    return _oauth.facebook


@router.get("/auth/facebook/start", status_code=302, responses={404: {"model": ErrorResponse}})
async def facebook_start(request: Request, next: str = "/", ref: str | None = None):
    s = get_settings()
    if not s.facebook_configured and not _mock_allowed():
        raise ApiError(404, "not_found")
    request.session["next"] = _safe_next(next)
    request.session["ref"] = affiliate.normalize(ref)
    callback = f"{s.api_public_url.rstrip('/')}/api/auth/facebook/callback"
    if not s.facebook_configured:
        return RedirectResponse(callback + "?mock=1", status_code=302)
    return await _facebook().authorize_redirect(request, callback)


@router.get("/auth/facebook/callback", status_code=302)
async def facebook_callback(request: Request, mock: int = 0, error: str | None = None):
    s = get_settings()
    login = f"{s.app_base_url.rstrip('/')}/login"
    next_path = _safe_next(request.session.pop("next", "/"))
    if error:  # e.g. the visitor pressed "Cancel" at Facebook
        return RedirectResponse(f"{login}?error=oauth_failed", status_code=302)
    if not s.facebook_configured:
        if not (mock and _mock_allowed()):
            raise ApiError(404, "not_found")
        me = {"id": "mock-facebook-user", "email": "mock.facebook.user@expose-ai.app"}
    else:
        try:
            token = await _facebook().authorize_access_token(request)
            resp = await _facebook().get("me", params={"fields": "id,email"}, token=token)
            resp.raise_for_status()
            me = resp.json()
        except Exception as exc:  # noqa: BLE001
            raise ApiError(400, "oauth_failed") from exc
    if not me.get("id"):
        raise ApiError(400, "oauth_failed")
    if not me.get("email"):
        # a Facebook account registered with a phone number only, or the visitor unticked the e-mail permission
        return RedirectResponse(f"{login}?error=oauth_no_email", status_code=302)
    # Facebook only hands out an address the account holder has confirmed, so it counts as verified
    info = {"sub": str(me["id"]), "email": me["email"], "email_verified": True}
    return await _finish_oauth(request, "facebook", info, next_path)
