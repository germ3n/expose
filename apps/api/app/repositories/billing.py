from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Invoice, Order, Plan, Subscription, WebhookEvent

ACTIVE = ("active", "trialing")


def list_plans(db: Session) -> list[Plan]:
    return list(db.scalars(select(Plan).order_by(Plan.sort_order)))


def get_plan_by_name(db: Session, name: str) -> Plan | None:
    return db.scalar(select(Plan).where(Plan.name == name))


def get_plan(db: Session, plan_id: str) -> Plan | None:
    return db.get(Plan, plan_id)


def find_plan_by_price(db: Session, price_id: str) -> tuple[Plan, str] | None:
    for p in list_plans(db):
        if p.stripe_price_id_month == price_id:
            return p, "month"
        if p.stripe_price_id_year == price_id:
            return p, "year"
    return None


def get_subscription_by_stripe_id(db: Session, sid: str) -> Subscription | None:
    return db.scalar(select(Subscription).where(Subscription.stripe_subscription_id == sid))


def active_subscription(db: Session, user_id: str) -> Subscription | None:
    return db.scalar(
        select(Subscription)
        .where(Subscription.user_id == user_id, Subscription.status.in_(ACTIVE))
        .order_by(Subscription.current_period_end.desc(), Subscription.stripe_subscription_id.desc())  # stable on ties
    )


def latest_subscription(db: Session, user_id: str) -> Subscription | None:
    """The newest subscription row regardless of status (used to display state and for cleanup)."""
    subs = list(db.scalars(select(Subscription).where(Subscription.user_id == user_id)))
    if not subs:
        return None
    live = [s for s in subs if s.status not in ("canceled", "incomplete_expired", "incomplete")]
    pool = live or subs
    floor = datetime.min.replace(tzinfo=UTC)
    return max(pool, key=lambda s: s.current_period_end or s.ended_at or s.current_period_start or floor)


def get_order_by_session(db: Session, session_id: str) -> Order | None:
    return db.scalar(select(Order).where(Order.stripe_session_id == session_id))


def list_invoices(db: Session, user_id: str) -> list[Invoice]:
    return list(db.scalars(select(Invoice).where(Invoice.user_id == user_id).order_by(Invoice.issued_at.desc())))


def get_invoice_by_stripe_id(db: Session, sid: str) -> Invoice | None:
    return db.scalar(select(Invoice).where(Invoice.stripe_invoice_id == sid))


def event_seen(db: Session, event_id: str) -> bool:
    return db.get(WebhookEvent, event_id) is not None
