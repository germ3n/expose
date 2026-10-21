"""Copy of everything stored about an account, as one JSON document (GDPR Art. 15 and 20).
Uploaded and generated files are listed with name, type and size; the files themselves are not part of the export."""
from datetime import datetime

from sqlalchemy import func, inspect, select
from sqlalchemy.orm import Session

from app.db import utcnow
from app.models import (
    AccountReminder,
    BrokerProfile,
    Expose,
    HouseStyle,
    InviteLink,
    InviteRedemption,
    Invoice,
    Job,
    OAuthIdentity,
    Order,
    Session_,
    Subscription,
    SupportMessage,
    User,
)

# Never exported: secrets, and values that only mean something inside our systems or point at other accounts.
_SKIP = {"password_hash", "storage_key", "logo_key", "photo_key", "referred_by"}


def _row(obj, skip: set[str] = frozenset()) -> dict:
    out = {}
    for attr in inspect(obj).mapper.column_attrs:
        if attr.key in _SKIP or attr.key in skip:
            continue
        value = getattr(obj, attr.key)
        out[attr.key] = value.isoformat() if isinstance(value, datetime) else value
    return out


def _rows(db: Session, model, user_id: str, skip: set[str] = frozenset()) -> list[dict]:
    order = getattr(model, "created_at", None)
    q = select(model).where(model.user_id == user_id)
    return [_row(r, skip) for r in db.scalars(q.order_by(order) if order is not None else q)]


def _expose(e: Expose) -> dict:
    return {
        **_row(e),
        "files": [_row(f) for f in e.files],
        "texts": [_row(t) for t in e.texts],
        "location_items": [_row(i) for i in e.location_items],
    }


def export(db: Session, user: User) -> dict:
    uid = user.id
    profile = db.get(BrokerProfile, uid)
    style = db.get(HouseStyle, uid)
    exposes = db.scalars(select(Expose).where(Expose.user_id == uid).order_by(Expose.created_at))
    return {
        "exported_at": utcnow().isoformat(),
        "account": {
            **_row(user),
            "has_password": user.password_hash is not None,
            "came_through_referral_link": user.referred_by is not None,
            "accounts_referred": db.scalar(
                select(func.count()).select_from(User).where(User.referred_by == uid)) or 0,
        },
        "sign_in_providers": _rows(db, OAuthIdentity, uid),
        # the session id is the login secret itself: only when and from which browser
        "sessions": _rows(db, Session_, uid, skip={"id"}),
        "profile": _row(profile) | {"has_logo": bool(profile.logo_key), "has_photo": bool(profile.photo_key)}
        if profile else None,
        "house_style": _row(style) if style else None,
        "exposes": [_expose(e) for e in exposes],
        "processing_jobs": _rows(db, Job, uid),
        "subscriptions": _rows(db, Subscription, uid),
        "orders": _rows(db, Order, uid),
        "invoices": _rows(db, Invoice, uid),
        "retention_reminders": _rows(db, AccountReminder, uid),
        "support_messages": _rows(db, SupportMessage, uid),
        # which invite links the account redeemed (the free plan itself is under "subscriptions")
        "invite_redemptions": [
            {"redeemed_at": r.created_at.isoformat(), "code": link.code,
             "plan": link.plan.name if link.plan else None, "free_days": link.duration_days}
            for r, link in db.execute(
                select(InviteRedemption, InviteLink).join(InviteLink, InviteLink.id == InviteRedemption.invite_link_id)
                .where(InviteRedemption.user_id == uid).order_by(InviteRedemption.created_at)).all()
        ],
    }
