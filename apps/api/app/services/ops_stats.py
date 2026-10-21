"""Numbers and health signals for the ops dashboard (routers/ops.py). Read-only and aggregates only: counts, sums and
per-day series built from timestamps. No addresses, names, account ids, invite codes or free text leave the database:
a mail failure is reported by its error class (the full text can name the recipient), a failed job by its error code
(a fixed value set by the app)."""
from collections import Counter
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.integrations.registry import get_integrations
from app.models import (
    Cancellation,
    Expose,
    InviteLink,
    InviteRedemption,
    Invoice,
    Job,
    Order,
    OutboxMail,
    Plan,
    Subscription,
    SupportMessage,
    User,
    WebhookEvent,
)
from app.services import invites
from app.services.billing import COMP_PREFIX
from app.services.outbox import OutboxMailer

PAYMENT_FAILURE_EVENTS = ("invoice.payment_failed", "checkout.session.async_payment_failed",
                          "payment_intent.payment_failed")
ACTIVE = ("active", "trialing")
STUCK_AFTER = timedelta(minutes=30)  # a pending/running job not touched for this long is stuck
DEV_SECRET_KEY = "dev-insecure-change-me"
DAYS = 30  # length of the per-day series


@dataclass
class Alert:
    level: str  # "critical" | "warning" | "info"
    text: str


@dataclass
class Integration:
    what: str
    value: str
    ok: bool  # False: a fake/dev stand-in (an alert in production)


@dataclass
class Snapshot:
    generated_at: datetime
    users: dict[str, int] = field(default_factory=dict)
    exposes: dict[str, int] = field(default_factory=dict)
    plans: list[tuple[str, int, int]] = field(default_factory=list)  # (plan, paid active, complimentary active)
    revenue: dict[str, int] = field(default_factory=dict)  # net cents and counts
    activity: dict[str, int] = field(default_factory=dict)
    job_errors: list[tuple[str, int]] = field(default_factory=list)  # (error code, failed jobs), last 24 h
    mail: dict[str, object] = field(default_factory=dict)
    invites: dict[str, int] = field(default_factory=dict)
    signups_per_day: list[tuple[date, int]] = field(default_factory=list)  # oldest first
    revenue_per_day: list[tuple[date, int]] = field(default_factory=list)  # net cents, oldest first
    integrations: list[Integration] = field(default_factory=list)
    alerts: list[Alert] = field(default_factory=list)


def _count(db: Session, model, *where) -> int:
    return db.scalar(select(func.count()).select_from(model).where(*where)) or 0


def _sum(db: Session, column, *where) -> int:
    return int(db.scalar(select(func.coalesce(func.sum(column), 0)).where(*where)) or 0)


def _per_day(rows: list[tuple[datetime, int]], today: date) -> list[tuple[date, int]]:
    """(timestamp, amount) rows -> one total per UTC day for the last DAYS days, oldest first, zeros included."""
    totals: Counter[date] = Counter()
    for ts, amount in rows:
        totals[ts.date()] += amount
    return [(d, totals.get(d, 0)) for d in (today - timedelta(days=i) for i in range(DAYS - 1, -1, -1))]


def _stripe_mode() -> str:
    if get_integrations().stripe.is_fake:
        return "fake"
    return "live" if get_settings().stripe_secret_key.startswith(("sk_live", "rk_live")) else "test"


def integrations() -> list[Integration]:
    s = get_settings()
    i = get_integrations()
    mailer = i.mailer.inner if isinstance(i.mailer, OutboxMailer) else i.mailer

    def name(obj) -> str:
        return type(obj).__name__

    ai = name(i.ai)
    if hasattr(i.ai, "model_text"):
        ai += f" (extract {i.ai.model_extract}, text {i.ai.model_text}, short {i.ai.model_short})"
    stripe = _stripe_mode()
    captcha = s.captcha_provider or ("turnstile" if s.turnstile_secret_key else
                                     "friendly" if s.friendly_captcha_api_key else "none")
    return [
        Integration("AI", ai, not ai.startswith("Fake")),
        Integration("Maps", name(i.maps), not name(i.maps).startswith("Fake")),
        Integration("Stripe", stripe, stripe != "fake"),
        Integration("Mail", name(mailer), not name(mailer).startswith("Log")),
        Integration("Storage", name(i.storage), not name(i.storage).startswith("Local")),
        Integration("PDF renderer", name(i.pdf), not name(i.pdf).startswith("Fake")),
        Integration("Task queue", name(i.queue), True),
        Integration("Operator notifications", name(i.notifier), not name(i.notifier).startswith("Log")),
        Integration("Bot check", captcha, True),
    ]


def collect(db: Session, now: datetime | None = None) -> Snapshot:
    now = now or utcnow()
    d1, d7, d30 = now - timedelta(days=1), now - timedelta(days=7), now - timedelta(days=30)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    since = datetime.combine(now.date() - timedelta(days=DAYS - 1), datetime.min.time(), now.tzinfo)
    snap = Snapshot(generated_at=now)

    snap.users = {
        "total": _count(db, User),
        "verified": _count(db, User, User.email_verified_at.is_not(None)),
        "new_24h": _count(db, User, User.created_at >= d1),
        "new_7d": _count(db, User, User.created_at >= d7),
        "new_30d": _count(db, User, User.created_at >= d30),
        "active_7d": _count(db, User, User.last_login_at >= d7),
    }
    snap.signups_per_day = _per_day([(ts, 1) for ts in db.scalars(select(User.created_at).where(
        User.created_at >= since))], now.date())
    snap.exposes = {
        "total": _count(db, Expose),
        "created_7d": _count(db, Expose, Expose.created_at >= d7),
        "purchased": _count(db, Expose, Expose.status.in_(("purchased", "downloaded"))),
        "purchased_30d": _count(db, Expose, Expose.purchased_at >= d30),
        "downloaded": _count(db, Expose, Expose.first_downloaded_at.is_not(None)),
    }
    comp = Subscription.stripe_subscription_id.like(f"{COMP_PREFIX}%")
    for plan in db.scalars(select(Plan).order_by(Plan.sort_order)):
        live = (Subscription.plan_id == plan.id, Subscription.status.in_(ACTIVE))
        snap.plans.append((plan.name, _count(db, Subscription, *live, ~comp), _count(db, Subscription, *live, comp)))
    snap.revenue = {
        "invoiced_net_month": _sum(db, Invoice.amount_net, Invoice.issued_at >= month_start),
        "invoiced_net_30d": _sum(db, Invoice.amount_net, Invoice.issued_at >= d30),
        "invoices_30d": _count(db, Invoice, Invoice.issued_at >= d30),
        "paid_orders_30d": _count(db, Order, Order.status == "paid", Order.created_at >= d30),
        "past_due": _count(db, Subscription, Subscription.status.in_(("past_due", "unpaid"))),
    }
    snap.revenue_per_day = _per_day(list(db.execute(select(Invoice.issued_at, Invoice.amount_net).where(
        Invoice.issued_at >= since)).tuples()), now.date())
    failed_jobs = (Job.status == "failed", Job.updated_at >= d1)
    snap.activity = {
        "jobs_24h": _count(db, Job, Job.created_at >= d1),
        "jobs_failed_24h": _count(db, Job, *failed_jobs),
        "jobs_stuck": _count(db, Job, Job.status.in_(("pending", "running")), Job.updated_at < now - STUCK_AFTER),
        "payment_failures_7d": _count(db, WebhookEvent, WebhookEvent.type.in_(PAYMENT_FAILURE_EVENTS),
                                      WebhookEvent.processed_at >= d7),
        "support_7d": _count(db, SupportMessage, SupportMessage.created_at >= d7),
        "cancellations_30d": _count(db, Cancellation, Cancellation.created_at >= d30),
    }
    snap.job_errors = [(code or "unknown", n) for code, n in db.execute(
        select(Job.error_code, func.count()).where(*failed_jobs).group_by(Job.error_code)
        .order_by(func.count().desc()).limit(5)).all()]
    newest = db.scalar(select(OutboxMail.last_error).order_by(OutboxMail.created_at.desc()).limit(1))
    snap.mail = {
        "backend": get_settings().mail_backend,
        "pending": _count(db, OutboxMail, OutboxMail.status == "pending"),
        "pending_over_1h": _count(db, OutboxMail, OutboxMail.status == "pending",
                                  OutboxMail.created_at <= now - timedelta(hours=1)),
        "failed": _count(db, OutboxMail, OutboxMail.status == "failed"),
        # stored as "<ErrorClass>: <message>"; the message can contain the recipient, so only the class is shown
        "last_error_class": newest.split(":", 1)[0].strip() if newest else None,
        "last_stripe_webhook": db.scalar(select(func.max(WebhookEvent.processed_at))),
    }
    states = Counter(invites.status(link, now) for link in db.scalars(select(InviteLink)))
    snap.invites = {
        "active": states["active"], "expired": states["expired"], "used_up": states["used_up"],
        "redemptions_30d": _count(db, InviteRedemption, InviteRedemption.created_at >= d30),
        "comp_active": _count(db, Subscription, comp, Subscription.status.in_(ACTIVE)),
    }
    snap.integrations = integrations()
    snap.alerts = _alerts(snap)
    return snap


def _alerts(snap: Snapshot) -> list[Alert]:
    s = get_settings()
    out: list[Alert] = []
    if s.env == "prod":
        if s.secret_key == DEV_SECRET_KEY:
            out.append(Alert("critical", "SECRET_KEY is the development default: sessions and tokens can be forged."))
        if not s.cookie_secure:
            out.append(Alert("critical", "COOKIE_SECURE is off: session cookies are also sent over plain HTTP."))
        for it in snap.integrations:
            if not it.ok and it.what != "Operator notifications":
                out.append(Alert("critical", f"{it.what} runs on a stand-in ({it.value}) in production."))
        if s.e2e_test_token:
            out.append(Alert("warning", "E2E test endpoints are on (E2E_TEST_TOKEN)."))
        if _stripe_mode() == "test":
            out.append(Alert("warning", "Stripe uses a test key: no real payments are taken."))
    m = snap.mail
    if m["failed"]:
        out.append(Alert("critical", f"{m['failed']} mail(s) could not be delivered even after retrying "
                                     f"(last error: {m['last_error_class'] or 'unknown'})."))
    if m["pending_over_1h"]:
        out.append(Alert("warning", f"{m['pending_over_1h']} mail(s) waiting for over an hour: delivery keeps failing."))
    a = snap.activity
    if a["jobs_failed_24h"]:
        top = ", ".join(f"{code} ×{n}" for code, n in snap.job_errors)
        out.append(Alert("warning", f"{a['jobs_failed_24h']} background job(s) failed in the last 24 h ({top})."))
    if a["jobs_stuck"]:
        out.append(Alert("warning", f"{a['jobs_stuck']} background job(s) pending or running for over 30 minutes."))
    if a["payment_failures_7d"]:
        out.append(Alert("warning", f"{a['payment_failures_7d']} payment failure event(s) in the last 7 days."))
    if snap.revenue["past_due"]:
        out.append(Alert("warning", f"{snap.revenue['past_due']} subscription(s) past due or unpaid."))
    if any(it.what == "Operator notifications" and not it.ok for it in snap.integrations):
        out.append(Alert("info", "Telegram is not configured: operator notifications only go to the log."))
    return out
