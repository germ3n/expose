"""Invite links (services/invites.py): the shareable link itself, and a JSON endpoint to redeem a code."""
from fastapi import APIRouter, Depends, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import optional_user, verified_user
from app.errors import ApiError
from app.models import User
from app.schemas import ErrorResponse, InviteRedeemIn, UserOut
from app.security import client_ip, ip_token, rate_limiter
from app.services import accounts, invites

router = APIRouter(tags=["invites"])
_LOCALES = ("de", "en")  # the web app's locales (apps/web/i18n/routing.ts)


def _link_locale(lang: str | None) -> str:
    """The language of the link that was opened: /en?invite=… arrives with lang=en, /?invite=… without, which is
    German, as "/" always opens the German site. Like the web app (i18n/routing.ts: localeDetection off), neither
    the browser's language nor the account's decides, so the link never switches the language the visitor sees."""
    return lang if lang in _LOCALES else "de"


@router.get("/invite/{code}", status_code=302, include_in_schema=False)
def open_invite(code: str, request: Request, lang: str | None = None, user: User | None = Depends(optional_user),
                db: Session = Depends(get_db)):
    """Where the shared link (/?invite=CODE, forwarded by the web app) ends up. A signed-in, confirmed account gets
    the plan now and lands on its billing page; anyone else gets the code remembered and goes on to sign up (it is
    redeemed once the account can use it). The redirects back carry `invite_status` / `invite_error`, never `invite`:
    the web app would forward that here again."""
    rate_limiter.check(f"invite-open:{ip_token(client_ip(request))}", 60, window=3600)
    s = get_settings()
    base = s.app_base_url.rstrip("/")
    locale = _link_locale(lang)
    link = invites.find(db, code)
    state = invites.status(link) if link is not None else "not_found"
    if link is None or state != "active":
        return RedirectResponse(f"{base}/{locale}?invite_error=invite_{state}", status_code=302)
    billing_page = base + s.checkout_billing_return_path.format(locale=locale)
    if user is not None and (user.email_verified_at is not None or not s.require_email_verification):
        try:
            invites.redeem(db, user, link.code)
        except ApiError as exc:
            return RedirectResponse(f"{billing_page}?invite_error={exc.code}", status_code=302)
        return RedirectResponse(f"{billing_page}?invite_status=redeemed", status_code=302)
    # signed in but not confirmed yet: the billing page asks for the confirmation; otherwise sign up first
    pending = "invite_status=pending"
    target = f"{billing_page}?{pending}" if user is not None else f"{base}/{locale}/register?{pending}"
    resp = RedirectResponse(target, status_code=302)
    invites.remember(resp, link)
    return resp


@router.post("/invite/redeem", response_model=UserOut,
             responses={403: {"model": ErrorResponse}, 404: {"model": ErrorResponse}, 409: {"model": ErrorResponse},
                        410: {"model": ErrorResponse}, 429: {"model": ErrorResponse}})
def redeem_invite(body: InviteRedeemIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Redeems an invite code for the signed-in account (for a code typed in by hand)."""
    rate_limiter.check(f"invite-redeem:{user.id}", 20, window=3600)
    invites.redeem(db, user, body.code)
    return accounts.user_out(db, user)
