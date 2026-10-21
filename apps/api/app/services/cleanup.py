"""Daily retention job (tech.md section 13). Idempotent: reminders are stored, so nothing is mailed twice.

Subscribers: data is deleted GRACE_DAYS after the subscription ended; mails: "ended" notice and a last
reminder N days before deletion. Everyone else: INACTIVITY_MONTHS without login -> warning mail ->
deletion INACTIVITY_WARNING_DAYS later. A login changes `last_login_at` and thereby cancels the cycle;
an active (re)subscription cancels the subscriber cycle. Invoices/orders are kept (user_id -> NULL) for the
statutory retention period and deleted after it; support messages are deleted after SUPPORT_RETENTION_DAYS.
"""
import logging
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.integrations.registry import get_integrations
from app.models import (
    AccountReminder,
    BrokerProfile,
    Cancellation,
    Consent,
    Expose,
    HouseStyle,
    InviteRedemption,
    Invoice,
    Job,
    OAuthIdentity,
    Order,
    PasswordResetToken,
    Session_,
    Subscription,
    SupportMessage,
    User,
)
from app.repositories import billing as billing_repo
from app.repositories import users as users_repo
from app.services import emails, exposes, outbox
from app.services.billing import LIVE_STATUSES, add_months, expire_comp_subscriptions

log = logging.getLogger("cleanup")


@dataclass
class CleanupReport:
    mails: list[tuple[str, str]] = field(default_factory=list)  # (kind, email)
    deleted: list[str] = field(default_factory=list)  # emails
    comps_expired: int = 0  # complimentary plans (invite links) whose free period ended


def delete_account(db: Session, user: User) -> None:
    """Hard delete of the account and all its data/files (GDPR). Invoices and orders are retained."""
    if user.stripe_customer_id:
        try:  # the customer record at Stripe holds e-mail, name and address; Stripe keeps the invoices
            get_integrations().stripe.delete_customer(user.stripe_customer_id)
        except Exception:  # noqa: BLE001  the account must go even when Stripe is unreachable
            log.exception("could not delete the stripe customer of user %s; delete it by hand", user.id)
    for e in list(db.scalars(select(Expose).where(Expose.user_id == user.id))):
        exposes.purge(db, e)
    db.flush()
    get_integrations().storage.delete_prefix(f"users/{user.id}")
    db.execute(update(Invoice).where(Invoice.user_id == user.id).values(user_id=None))
    db.execute(update(Order).where(Order.user_id == user.id).values(user_id=None))
    for model in (Job, Session_, PasswordResetToken, OAuthIdentity, BrokerProfile, HouseStyle, Subscription,
                  AccountReminder, SupportMessage, InviteRedemption):
        db.execute(delete(model).where(model.user_id == user.id))
    db.delete(user)
    db.commit()


def purge_retained(db: Session, now: datetime) -> None:
    """Storage limitation for what outlives an account or never had one."""
    s = get_settings()
    db.execute(delete(SupportMessage).where(SupportMessage.created_at < now - timedelta(days=s.support_retention_days)))
    old = add_months(now, -12 * s.billing_retention_years)
    db.execute(delete(Invoice).where(Invoice.user_id.is_(None), Invoice.issued_at < old))
    db.execute(delete(Order).where(Order.user_id.is_(None), Order.created_at < old))
    proof = add_months(now, -12 * s.proof_retention_years)
    db.execute(delete(Consent).where(Consent.created_at < proof))
    db.execute(delete(Cancellation).where(Cancellation.created_at < proof))
    outbox.purge_failed(db, now)


def _record(db: Session, user: User, kind: str, ref: str, now: datetime, deletion_at: datetime | None) -> bool:
    if users_repo.get_reminder(db, user.id, kind, ref):
        return False
    db.add(AccountReminder(user_id=user.id, kind=kind, ref=ref, sent_at=now, deletion_at=deletion_at))
    db.flush()
    return True


def run_cleanup(db: Session, now: datetime | None = None) -> CleanupReport:
    s = get_settings()
    now = now or utcnow()
    mailer = get_integrations().mailer
    report = CleanupReport()
    users_repo.purge_expired(db, now)
    purge_retained(db, now)
    # before the retention loop, so an account whose free period just ended is judged without it
    report.comps_expired = expire_comp_subscriptions(db, now)
    db.commit()
    for user in list(db.scalars(select(User))):
        sub = billing_repo.latest_subscription(db, user.id)
        if sub is not None:
            if sub.status in LIVE_STATUSES:
                continue
            ended = sub.ended_at or sub.current_period_end
            if ended is None:
                continue
            deletion_at = ended + timedelta(days=s.grace_days)
            if now >= deletion_at:
                report.deleted.append(user.email)
                delete_account(db, user)
                continue
            ref = ended.strftime("%Y-%m-%dT%H%M%S")
            if _record(db, user, "subscription_ended", ref, now, deletion_at):
                subj, body = emails.render("subscription_ended", user.locale, date=f"{deletion_at:%Y-%m-%d}")
                mailer.send(user.email, subj, body)
                report.mails.append(("subscription_ended", user.email))
            if now >= deletion_at - timedelta(days=s.subscription_reminder_days_before_deletion) and _record(
                db, user, "subscription_deletion", ref, now, deletion_at
            ):
                subj, body = emails.render("subscription_deletion", user.locale, date=f"{deletion_at:%Y-%m-%d}")
                mailer.send(user.email, subj, body)
                report.mails.append(("subscription_deletion", user.email))
            db.commit()
            continue

        last = user.last_login_at or user.created_at
        if now < add_months(last, s.inactivity_months):
            continue
        ref = last.strftime("%Y-%m-%dT%H%M%S")  # a new login changes the ref and thus restarts the cycle
        warning = users_repo.get_reminder(db, user.id, "inactivity_warning", ref)
        if warning is None:
            deletion_at = now + timedelta(days=s.inactivity_warning_days)
            _record(db, user, "inactivity_warning", ref, now, deletion_at)
            subj, body = emails.render("inactivity_warning", user.locale, months=s.inactivity_months,
                                       date=f"{deletion_at:%Y-%m-%d}")
            mailer.send(user.email, subj, body)
            report.mails.append(("inactivity_warning", user.email))
            db.commit()
        elif warning.deletion_at and now >= warning.deletion_at:
            report.deleted.append(user.email)
            delete_account(db, user)
    log.info("cleanup: %d mails, %d deletions", len(report.mails), len(report.deleted))
    return report
