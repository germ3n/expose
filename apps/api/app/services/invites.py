"""Invite links: an operator creates a code (`python -m app.cli create-invite`, the expose-invite job) that grants
`duration_days` of a plan for free, as a complimentary subscription (billing.grant_comp_plan). Every invite expires,
and it can be redeemed `max_redemptions` times (NULL = unlimited), at most once per account.

The link is <APP_BASE_URL>/?invite=<CODE>, which the web app forwards to /api/invite/<CODE> (routers/invites.py;
that URL works directly too): a signed-in account with a confirmed address gets
the plan at once; anyone else gets the code in a cookie, and it is redeemed as soon as the account may use it (after
sign-up and e-mail confirmation, a login, or an OAuth sign-in; `claim_pending`). Each redemption is reported to the
operator's Telegram chat."""
import logging
import re
import secrets
from datetime import datetime, timedelta

from fastapi import Request, Response
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.models import InviteLink, InviteRedemption, User
from app.repositories import billing as billing_repo
from app.services import billing, notify

log = logging.getLogger("invites")

COOKIE = "invite"  # the code of a link that was opened before the account could use it
COOKIE_DAYS = 30
CODE_LENGTH = 10
MAX_DURATION_DAYS = 366
MAX_VALID_DAYS = 365
_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L
_CODE = re.compile(r"^[A-Z0-9]{6,16}$")


def normalize(code: str | None) -> str | None:
    code = (code or "").strip().upper()
    return code if _CODE.match(code) else None


def link_url(code: str) -> str:
    """The link to share. The web app forwards /?invite=CODE to /api/invite/CODE (apps/web/next.config.ts), which
    works when shared directly too."""
    return f"{get_settings().app_base_url.rstrip('/')}/?invite={code}"


def status(link: InviteLink, now: datetime | None = None) -> str:
    """"active", "expired" or "used_up"."""
    if (now or utcnow()) >= link.expires_at:
        return "expired"
    if link.max_redemptions is not None and link.redeemed_count >= link.max_redemptions:
        return "used_up"
    return "active"


def find(db: Session, code: str | None) -> InviteLink | None:
    norm = normalize(code)
    return db.scalar(select(InviteLink).where(InviteLink.code == norm)) if norm else None


def create(db: Session, *, plan_name: str, duration_days: int = 30, valid_days: int = 30,
           max_redemptions: int | None = 1, note: str | None = None, created_by: str | None = None,
           code: str | None = None) -> InviteLink:
    """`valid_days`: how long the link can be redeemed (required: every invite expires). `max_redemptions`: None =
    unlimited (still bounded by the expiry). `code`: a chosen code (6-16 letters/digits, any case) instead of a
    random one, e.g. for a campaign; a chosen code is easy to pass on, so keep max_redemptions and the expiry tight."""
    errors = {}
    if code is not None and normalize(code) is None:
        errors["code"] = "6-16 letters or digits"
    if not 1 <= duration_days <= MAX_DURATION_DAYS:
        errors["duration_days"] = f"1-{MAX_DURATION_DAYS}"
    if not 1 <= valid_days <= MAX_VALID_DAYS:
        errors["valid_days"] = f"1-{MAX_VALID_DAYS}"
    if max_redemptions is not None and max_redemptions < 1:
        errors["max_redemptions"] = ">=1 or unlimited"
    if errors:
        raise ApiError(422, "validation_error", fields=errors)
    plan = billing_repo.get_plan_by_name(db, plan_name)
    if plan is None:
        raise ApiError(404, "plan_not_found")
    fields = dict(plan_id=plan.id, duration_days=duration_days, max_redemptions=max_redemptions,
                  expires_at=utcnow() + timedelta(days=valid_days), note=(note or "").strip()[:255] or None,
                  created_by=(created_by or "")[:64] or None)
    if code is not None:
        link = InviteLink(code=normalize(code), **fields)
        db.add(link)
        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise ApiError(409, "invite_code_taken", fields={"code": "taken"}) from exc
        return link
    for _ in range(6):
        link = InviteLink(code="".join(secrets.choice(_ALPHABET) for _ in range(CODE_LENGTH)), **fields)
        db.add(link)
        try:
            db.commit()
            return link
        except IntegrityError:  # code already taken: try another one
            db.rollback()
    raise RuntimeError("could not find a free invite code")


def list_links(db: Session) -> list[InviteLink]:
    return list(db.scalars(select(InviteLink).order_by(InviteLink.created_at.desc())))


def delete_link(db: Session, link_id: str) -> InviteLink | None:
    """Removes the invite so it can no longer be redeemed. Plans already granted through it stay until they end."""
    link = db.get(InviteLink, link_id)
    if link is None:
        return None
    db.execute(delete(InviteRedemption).where(InviteRedemption.invite_link_id == link.id))
    db.delete(link)
    db.commit()
    return link


def redeem(db: Session, user: User, code: str | None) -> InviteLink:
    """Grants the invite's plan to `user` and commits. Raises ApiError: invite_not_found (404), email_not_verified
    (403), invite_expired (410), invite_used_up / invite_already_redeemed / already_subscribed (409)."""
    norm = normalize(code)
    # the row lock serialises concurrent redemptions, so a single-use invite cannot be used twice
    link = db.scalar(select(InviteLink).where(InviteLink.code == norm).with_for_update()) if norm else None
    if link is None:
        raise ApiError(404, "invite_not_found")
    if get_settings().require_email_verification and user.email_verified_at is None:
        raise ApiError(403, "email_not_verified", "confirm your e-mail address first")
    state = status(link)
    if state == "expired":
        raise ApiError(410, "invite_expired")
    if state == "used_up":
        raise ApiError(409, "invite_used_up")
    if db.scalar(select(InviteRedemption.id).where(InviteRedemption.invite_link_id == link.id,
                                                   InviteRedemption.user_id == user.id)):
        raise ApiError(409, "invite_already_redeemed")
    current = billing_repo.latest_subscription(db, user.id)
    if current is not None and current.status in billing.LIVE_STATUSES:
        raise ApiError(409, "already_subscribed")
    billing.grant_comp_plan(db, user, link.plan, link.duration_days)
    link.redeemed_count += 1
    db.add(InviteRedemption(invite_link_id=link.id, user_id=user.id))
    notify.invite_redeemed(db, user, link)
    try:
        db.commit()
    except IntegrityError as exc:  # the same account redeemed it at the same moment (unique per invite and account)
        db.rollback()
        notify.discard(db)
        raise ApiError(409, "invite_already_redeemed") from exc
    notify.flush(db)
    log.info("invite %s redeemed by user %s", link.id, user.id)
    return link


def redeem_pending(db: Session, user: User | None, code: str | None) -> bool:
    """Redeems a remembered code once the account may use it. Returns True for a final outcome (redeemed, or a reason
    it never will be: the cookie can go) and False to keep trying (account not confirmed yet, or a transient error).
    Never raises: it runs next to sign-in and must not break it."""
    if not code or user is None:
        return False
    if get_settings().require_email_verification and user.email_verified_at is None:
        return False
    try:
        redeem(db, user, code)
    except ApiError as exc:
        db.rollback()
        log.info("remembered invite not redeemed for user %s: %s", user.id, exc.code)
    except Exception:  # noqa: BLE001
        db.rollback()
        log.exception("remembered invite failed for user %s", user.id)
        return False
    return True


def claim_pending(db: Session, user: User | None, request: Request, response: Response) -> None:
    """The cookie variant of redeem_pending for a request/response pair."""
    if redeem_pending(db, user, request.cookies.get(COOKIE)):
        response.delete_cookie(COOKIE, path="/")


def remember(response: Response, link: InviteLink) -> None:
    """Sets the cookie that keeps the code until the account can use it (never longer than the invite is valid)."""
    s = get_settings()
    left = int((link.expires_at - utcnow()).total_seconds())
    response.set_cookie(COOKIE, link.code, max_age=max(60, min(left, COOKIE_DAYS * 86400)), httponly=True,
                        secure=s.cookie_secure, samesite="lax", path="/")
