"""Support form: stores the message and notifies the support mailbox (reply-to = the sender)."""
import logging

from sqlalchemy.orm import Session

from app import e2e
from app.config import get_settings
from app.integrations.registry import get_integrations
from app.models import SupportMessage, User
from app.schemas import SupportIn

log = logging.getLogger("support")


def submit(db: Session, body: SupportIn, user: User | None) -> None:
    if body.website:  # honeypot filled in: a bot. Pretend it worked, keep nothing.
        log.info("support form: honeypot hit, message dropped")
        return
    email = str(body.email).lower()
    row = SupportMessage(user_id=user.id if user else None, name=" ".join((body.name or "").split()) or None, email=email,
                         topic=body.topic, message=body.message.strip(), locale=body.locale)
    db.add(row)
    db.commit()
    lines = [
        f"Topic: {row.topic}",
        f"From: {row.name or '-'} <{email}>",
        f"Account: {user.email + ' (' + user.id + ')' if user else 'not signed in'}",
        f"Language: {row.locale}",
        f"Message id: {row.id}",
        "",
        row.message,
    ]
    if e2e.is_test_email(email):  # stored like any other message, but the support inbox is spared the test runs
        return
    try:
        get_integrations().mailer.send(get_settings().support_address, f"[Support/{row.topic}] {row.name or email}",
                                       "\n".join(lines), reply_to=email)
    except Exception:  # noqa: BLE001  the message is stored; a mail outage must not lose it or fail the request
        log.exception("support message %s stored but the notification mail failed", row.id)
