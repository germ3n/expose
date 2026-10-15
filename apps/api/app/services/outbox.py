"""Mail outbox: a mail that cannot be sent is stored instead of lost, and the mail-retry job (`python -m app.cli
mail-retry`, every 10 minutes) sends it again with growing pauses. Sent mails are deleted at once; one that still
fails after MAIL_RETRY_HOURS is marked failed (alerted on) and deleted after MAIL_FAILED_RETENTION_DAYS. A mail with
a link that expires (password reset, e-mail confirmation) is dropped once the link is dead: the user asks for a new one.

The log lines "mail failed, queued for retry" and "mail permanently failed", and the job's `waiting_over_1h` count
(a backlog: mail keeps failing), are what the alerts in deploy/terraform/monitoring.tf match; they carry no address.
"""
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_sessionmaker, utcnow
from app.integrations.mailer import Mailer
from app.models import OutboxMail

log = logging.getLogger("outbox")

BACKOFF_MINUTES = [10, 30, 60, 180, 360, 720]  # pause after the 1st, 2nd, ... failed attempt; the last one repeats


def _next_attempt(now: datetime, attempts: int) -> datetime:
    return now + timedelta(minutes=BACKOFF_MINUTES[min(attempts, len(BACKOFF_MINUTES)) - 1])


class OutboxMailer(Mailer):
    """Wraps the real mailer: a failure is queued and logged, never raised, so no request breaks over a mail."""

    def __init__(self, inner: Mailer):
        self.inner = inner

    def __getattr__(self, name: str):  # e.g. LogMailer.outbox in tests
        return getattr(self.inner, name)

    def send(self, to: str, subject: str, body: str, reply_to: str | None = None,
             expires_at: datetime | None = None) -> None:
        try:
            self.inner.send(to, subject, body, reply_to=reply_to)
            return
        except Exception as exc:  # noqa: BLE001
            error = f"{type(exc).__name__}: {exc}"[:500]
        now = utcnow()
        try:
            with get_sessionmaker()() as db:  # its own transaction: the caller's may still roll back
                db.add(OutboxMail(to=to, subject=subject, body=body, reply_to=reply_to, last_error=error,
                                  next_attempt_at=_next_attempt(now, 1), expires_at=expires_at, created_at=now))
                db.commit()
        except Exception:
            log.exception("mail failed and could not be queued, it is lost")
            raise
        log.error("mail failed, queued for retry (%s)", error.split(":")[0])


@dataclass
class RetryReport:
    sent: int = 0
    retry_later: int = 0
    failed: int = 0
    expired: int = 0
    waiting_over_1h: int = 0  # still pending after this run and older than an hour


def retry_pending(db: Session, now: datetime | None = None, limit: int = 200) -> RetryReport:
    from app.integrations.registry import get_integrations  # late: the registry imports this module

    now = now or utcnow()
    give_up = timedelta(hours=get_settings().mail_retry_hours)
    mailer = get_integrations().mailer
    inner = mailer.inner if isinstance(mailer, OutboxMailer) else mailer  # a failure must not queue a second copy
    report = RetryReport()
    rows = db.scalars(
        select(OutboxMail).where(OutboxMail.status == "pending", OutboxMail.next_attempt_at <= now)
        .order_by(OutboxMail.created_at).limit(limit).with_for_update(skip_locked=True)
    ).all()
    for m in rows:
        if m.expires_at is not None and m.expires_at <= now:
            db.delete(m)
            report.expired += 1
            continue
        try:
            inner.send(m.to, m.subject, m.body, reply_to=m.reply_to)
        except Exception as exc:  # noqa: BLE001
            m.attempts += 1
            m.last_error = f"{type(exc).__name__}: {exc}"[:500]
            if now - m.created_at >= give_up:
                m.status = "failed"
                report.failed += 1
                log.error("mail permanently failed: outbox %s after %d attempts (%s)", m.id, m.attempts,
                          m.last_error.split(":")[0])
            else:
                m.next_attempt_at = _next_attempt(now, m.attempts)
                report.retry_later += 1
        else:
            db.delete(m)
            report.sent += 1
    db.commit()
    report.waiting_over_1h = db.scalar(select(func.count()).select_from(OutboxMail).where(
        OutboxMail.status == "pending", OutboxMail.created_at <= now - timedelta(hours=1))) or 0
    return report


def purge_failed(db: Session, now: datetime) -> None:
    """Storage limitation: a mail that never went out is kept only to resend or check it."""
    keep = timedelta(days=get_settings().mail_failed_retention_days)
    db.execute(delete(OutboxMail).where(OutboxMail.status == "failed", OutboxMail.created_at < now - keep))
