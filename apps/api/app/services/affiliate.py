"""Affiliate programme: a personal code/link per account, attribution at sign-up, and the resulting numbers.
Only attribution is recorded here; commission rates and payouts are a business decision outside the code."""
import re
import secrets

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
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
        return AffiliateOut(code=None, link=None)
    referred = select(User.id).where(User.referred_by == user.id)
    signups = db.scalar(select(func.count()).select_from(User).where(User.referred_by == user.id)) or 0
    paid_orders = select(Order.user_id).where(Order.status == "paid", Order.user_id.in_(referred))
    invoiced = select(Invoice.user_id).where(Invoice.user_id.in_(referred))
    customers = db.scalar(
        select(func.count()).select_from(User).where(or_(User.id.in_(paid_orders), User.id.in_(invoiced)))
    ) or 0
    link = f"{get_settings().app_base_url.rstrip('/')}/?ref={user.affiliate_code}"
    return AffiliateOut(code=user.affiliate_code, link=link, signups=signups, customers=customers)
