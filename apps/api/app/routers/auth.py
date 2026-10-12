from urllib.parse import quote

from authlib.integrations.starlette_client import OAuth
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
from app.services import accounts, affiliate, captcha, cleanup, data_export
from app.services.billing import LIVE_STATUSES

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
    return accounts.user_out(db, user)


@router.post("/auth/login", response_model=UserOut, responses={401: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("login"))])
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    user, token = accounts.login(db, body.email, body.password, _ua(request))
    set_session_cookie(response, token)
    return accounts.user_out(db, user)


@router.post("/auth/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    accounts.logout(db, session_token(request))
    response.delete_cookie(get_settings().session_cookie_name, path="/")
    response.status_code = 204
    return response


@router.get("/auth/me", response_model=UserOut, responses={401: {"model": ErrorResponse}})
def me(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return accounts.user_out(db, user)


@router.post("/auth/verify-email", status_code=204, responses={400: {"model": ErrorResponse}},
             dependencies=[Depends(auth_rate_limit("verify"))])
def verify_email(body: VerifyEmailIn, db: Session = Depends(get_db)):
    accounts.verify_email(db, body.token)
    return Response(status_code=204)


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
    """GDPR erasure on request. Active subscriptions must be cancelled first (customer portal)."""
    sub = billing_repo.latest_subscription(db, user.id)
    if sub and sub.status in LIVE_STATUSES:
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
    ua = request.headers.get("user-agent")
    ref = request.session.pop("ref", None) or request.cookies.get(affiliate.COOKIE)
    ip = client_ip(request)

    def work() -> str:
        with get_sessionmaker()() as db:
            _, tok = accounts.login_or_create_google(
                db, sub=info["sub"], email=info["email"], email_verified=bool(info.get("email_verified")),
                # the UI language of the page the visitor came from (/de/..., /en/...); Google is not asked for it
                locale=(info.get("locale") or next_path.strip("/").split("/")[0])[:2], user_agent=ua, ref=ref, ip=ip,
            )
            return tok

    try:
        token_value = await run_in_threadpool(work)
    except ApiError as exc:
        if exc.code != "signup_limit_reached":
            raise
        # a browser navigation, not an API call: show the reason on the login page instead of raw JSON
        return RedirectResponse(f"{s.app_base_url.rstrip('/')}/login?error={exc.code}", status_code=302)
    resp = RedirectResponse(s.app_base_url.rstrip("/") + quote(next_path, safe="/?=&%#:"), status_code=302)
    set_session_cookie(resp, token_value)
    resp.delete_cookie(affiliate.COOKIE, path="/")
    return resp
