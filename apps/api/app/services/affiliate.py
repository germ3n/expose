"""Affiliate programme: a personal code/link per account, attribution at sign-up, and the resulting numbers.
Only attribution is recorded here; commission rates and payouts are a business decision outside the code."""
import re
import secrets

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.models import Invoice, Order, User
from app.schemas import AffiliateOut

# Set by the web app for a visitor who arrived through /?ref=CODE and accepted the cookie banner. Without consent
# the code is sent with the sign-up itself (register body, or the `ref` parameter of the Google start URL).
COOKIE = "ref"
COOKIE_DAYS = 30
_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L
_CODE = re.compile(r"^[A-Z0-9]{6,16}$")


def normalize(code: str | None) -> str | None:
    code = (code or "").strip().upper()
    return code if _CODE.match(code) else None


def referrer_id(db: Session, code: str | None) -> str | None:
    """The account behind an affiliate code, or None for an unknown/invalid code."""
    code = normalize(code)
    if not code:
        return None
    return db.scalar(select(User.id).where(User.affiliate_code == code))


def create_code(db: Session, user: User) -> AffiliateOut:
    """Idempotent: an account keeps its first code."""
    for _ in range(6):
        if user.affiliate_code:
            break
        user.affiliate_code = "".join(secrets.choice(_ALPHABET) for _ in range(8))
        try:
            db.commit()
        except IntegrityError:  # code already taken: try another one
            db.rollback()
            user.affiliate_code = None
    return to_out(db, user)


def to_out(db: Session, user: User) -> AffiliateOut:
    if not user.affiliate_code:
        s = get_settings()
        return AffiliateOut(code=None, link=None, reward_inviter=s.referral_free_exposes_inviter,
                            reward_invitee=s.referral_free_exposes_invitee, reward_after=s.referral_reward_after,
                            reward_cap=s.referral_max_rewarded_signups)
    referred = select(User.id).where(User.referred_by == user.id)
    signups = db.scalar(select(func.count()).select_from(User).where(User.referred_by == user.id)) or 0
    paid_orders = select(Order.user_id).where(Order.status == "paid", Order.user_id.in_(referred))
    invoiced = select(Invoice.user_id).where(Invoice.user_id.in_(referred))
    customers = db.scalar(
        select(func.count()).select_from(User).where(or_(User.id.in_(paid_orders), User.id.in_(invoiced)))
    ) or 0
    s = get_settings()
    link = f"{s.app_base_url.rstrip('/')}/?ref={user.affiliate_code}"
    return AffiliateOut(code=user.affiliate_code, link=link, signups=signups, customers=customers,
                        reward_inviter=s.referral_free_exposes_inviter, reward_invitee=s.referral_free_exposes_invitee,
                        reward_after=s.referral_reward_after, reward_cap=s.referral_max_rewarded_signups,
                        rewarded_signups=min(_rewarded(db, user.id), s.referral_max_rewarded_signups or 10**9))


def _rewarded(db: Session, inviter_id: str) -> int:
    """Invited sign-ups of this account that reached the reward step (confirmed e-mail address)."""
    return db.scalar(select(func.count()).select_from(User).where(
        User.referred_by == inviter_id, User.referral_rewarded_at.is_not(None))) or 0


def grant_reward(db: Session, user: User, *, paid: bool = False) -> None:
    """Free exposés for a referred sign-up, at most once per invited account:
    REFERRAL_FREE_EXPOSES_INVITEE for the new account, REFERRAL_FREE_EXPOSES_INVITER for the account whose link was
    used (for at most REFERRAL_MAX_REWARDED_SIGNUPS sign-ups).

    Called when the new account's e-mail address is confirmed and again (`paid=True`) when it pays for something.
    With REFERRAL_REWARD_AFTER=signup the confirmation grants it; with =payment only the payment does. A payment
    also grants what a confirmation did not (e.g. after the setting was changed). The caller commits."""
    s = get_settings()
    if (user.referred_by is None or user.referral_rewarded_at is not None or user.email_verified_at is None
            or not (s.referral_free_exposes_inviter or s.referral_free_exposes_invitee)):
        return
    if not paid and s.referral_reward_after == "payment":
        return
    inviter = db.get(User, user.referred_by, with_for_update=True)
    # counted before this sign-up is marked: the inviter is rewarded for the first `cap` confirmed sign-ups; the
    # new account gets its own reward either way
    earlier = _rewarded(db, user.referred_by)
    user.referral_rewarded_at = utcnow()
    user.free_exposes_bonus = (user.free_exposes_bonus or 0) + s.referral_free_exposes_invitee
    cap = s.referral_max_rewarded_signups
    if inviter is not None and s.referral_free_exposes_inviter and not (cap and earlier >= cap):
        inviter.free_exposes_bonus = (inviter.free_exposes_bonus or 0) + s.referral_free_exposes_inviter
