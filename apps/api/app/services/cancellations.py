"""The public cancellation page (§ 312k BGB, "Verträge hier kündigen"): anyone can declare a cancellation without
signing in. It is stored as proof, an active subscription of the account with that email ends at the end of the paid
period, the sender gets a confirmation at once, and support is told (to review cancellations for cause by hand).
The customer can take an ordinary cancellation back in the billing page, should someone else have sent it.
"""
import logging

from sqlalchemy.orm import Session

from app import e2e
from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Cancellation
from app.repositories import billing as billing_repo
from app.repositories import users as users_repo
from app.schemas import CancellationIn, CancellationOut
from app.services import billing, emails

log = logging.getLogger("cancellations")


def submit(db: Session, body: CancellationIn) -> CancellationOut:
    now = utcnow()
    if body.website:  # honeypot: a bot. Answer like for a person, keep nothing.
        return CancellationOut(id="0", received_at=now)
    if body.kind == "extraordinary" and not (body.reason or "").strip():
        raise ApiError(422, "validation_error", fields={"reason": "required"})
    email = str(body.email).lower()
    user = users_repo.get_by_email(db, email)
    ends_at = None
    if user is not None and billing_repo.active_subscription(db, user.id) is not None:
        state = billing.set_cancellation(db, user, True)
        ends_at = state.current_period_end
    row = Cancellation(user_id=user.id if user else None, name=" ".join(body.name.split()), email=email,
                       contract=(body.contract or "").strip() or None, kind=body.kind,
                       reason=(body.reason or "").strip() or None, ends_at=ends_at, created_at=now)
    db.add(row)
    db.commit()
    _confirm(row, body.locale)
    _notify_support(row, user is not None)
    return CancellationOut(id=row.id, received_at=row.created_at, ends_at=row.ends_at)


def _confirm(row: Cancellation, locale: str) -> None:
    """Confirmation of receipt in text form, at once (§ 312k Abs. 4 BGB): content, date and time, end of contract."""
    when = f"{row.created_at:%d.%m.%Y %H:%M} UTC"
    if row.ends_at is not None:
        end = emails.render("cancellation_end", locale, date=f"{row.ends_at:%d.%m.%Y}")[1]
    else:
        end = emails.render("cancellation_end_unknown", locale)[1]
    kind = emails.render(f"cancellation_{row.kind}", locale)[1]
    subject, body = emails.render(
        "cancellation_received", locale, name=row.name, email=row.email, contract=row.contract or "-", type=kind,
        reason=row.reason or "-", when=when, end=end, ref=row.id,
    )
    try:
        get_integrations().mailer.send(row.email, subject, body)
    except Exception:  # noqa: BLE001  stored and shown on the page; support follows up on a failed mail
        log.exception("cancellation %s stored but the confirmation mail failed", row.id)


def _notify_support(row: Cancellation, has_account: bool) -> None:
    if e2e.is_test_email(row.email):
        return
    lines = [f"Cancellation {row.id} ({row.kind})", f"From: {row.name} <{row.email}>",
             f"Account: {'yes' if has_account else 'no account with this email'}", f"Contract: {row.contract or '-'}",
             f"Ends: {row.ends_at:%Y-%m-%d}" if row.ends_at else "Ends: no active subscription found, please check",
             "", row.reason or ""]
    try:
        get_integrations().mailer.send(get_settings().support_address, f"[Kündigung] {row.name}", "\n".join(lines),
                                       reply_to=row.email)
    except Exception:  # noqa: BLE001
        log.exception("cancellation %s: support notification failed", row.id)
