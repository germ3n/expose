"""Operator notifications: a new sign-up (plain or through an affiliate link), a successful or failed payment.
They go to the Telegram chat from TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID; without those they are only logged.
A notification must never break or delay the request it belongs to: errors are logged and swallowed."""
import logging

from sqlalchemy.orm import Session

from app import e2e
from app.config import get_settings
from app.integrations.registry import get_integrations
from app.models import User

log = logging.getLogger("notify")
_PENDING = "notify_pending"


def send(text: str) -> None:
    try:
        get_integrations().notifier.send(text)
    except Exception as exc:  # noqa: BLE001
        log.error("notification not sent: %s", exc)


def queue(db: Session, text: str) -> None:
    """For code that runs inside a transaction: the message goes out with `flush`, after the commit."""
    db.info.setdefault(_PENDING, []).append(text)


def flush(db: Session) -> None:
    for text in db.info.pop(_PENDING, []):
        send(text)


def discard(db: Session) -> None:
    db.info.pop(_PENDING, None)


def who(user: User | None) -> str:
    """The account in a message: only its id unless TELEGRAM_SHOW_EMAIL is set. The chat is a third party, and
    the id is enough to find the account."""
    if user is None:
        return "unknown account"
    if get_settings().telegram_show_email:
        return f"{user.email} ({user.id})"
    return f"account {user.id}"


def money(cents: int | None, currency: str | None = "EUR") -> str:
    if cents is None:
        return "amount unknown"
    return f"{cents / 100:.2f} {(currency or 'EUR').upper()}"


def signup(db: Session, user: User, via: str) -> None:
    """`via`: "e-mail" or "Google". A sign-up through an affiliate link names the referrer and the code."""
    if user is not None and e2e.is_test_email(user.email):  # test runs stay out of the operator chat
        return
    referrer = db.get(User, user.referred_by) if user.referred_by else None
    if referrer is not None:
        send(f"🤝 Affiliate link used\nNew sign-up: {who(user)} via {via}\n"
             f"Referred by: {who(referrer)}, code {referrer.affiliate_code}")
    else:
        send(f"🆕 New sign-up\n{who(user)} via {via}, {user.locale}/{user.region}")


def payment_succeeded(db: Session, user: User | None, what: str, cents: int | None, currency: str | None) -> None:
    if user is not None and e2e.is_test_email(user.email):  # test runs stay out of the operator chat
        return
    queue(db, f"✅ Payment received\n{what}: {money(cents, currency)} net\n{who(user)}")


def payment_failed(user: User | None, what: str, cents: int | None, currency: str | None, reason: str | None = None,
                   db: Session | None = None) -> None:
    if user is not None and e2e.is_test_email(user.email):  # test runs stay out of the operator chat
        return
    text = f"❌ Payment failed\n{what}: {money(cents, currency)}\n{who(user)}"
    if reason:
        text += f"\nReason: {reason[:200]}"
    queue(db, text) if db is not None else send(text)
