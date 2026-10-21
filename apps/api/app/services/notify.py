"""Operator notifications: a new sign-up (plain or through an affiliate link), a successful or failed payment, a
redeemed invite link, a sign-in to the ops dashboard.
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


def tag(user: User | None) -> str:
    """Prefix for messages about an account of the end-to-end tests (app/e2e.py), so they are not taken for customers."""
    return "[e2e test] " if user is not None and e2e.is_test_email(user.email) else ""


def who(user: User | None) -> str:
    """The account in a message: nothing that identifies a person unless TELEGRAM_SHOW_EMAIL is set. The chat is a
    third party outside the EU, so it gets only what happened and the amount (the account is found in Stripe or the
    admin tools by time and amount)."""
    if user is not None and get_settings().telegram_show_email:
        return f"\n{user.email} ({user.id})"
    return ""


def money(cents: int | None, currency: str | None = "EUR") -> str:
    if cents is None:
        return "amount unknown"
    return f"{cents / 100:.2f} {(currency or 'EUR').upper()}"


def signup(db: Session, user: User, via: str) -> None:
    """`via`: "e-mail" or "Google". A sign-up through an affiliate link names the referrer and the code."""
    referrer = db.get(User, user.referred_by) if user.referred_by else None
    if referrer is not None:
        send(f"{tag(user)}🤝 Affiliate link used\nNew sign-up via {via}{who(user)}{who(referrer)}")
    else:
        send(f"{tag(user)}🆕 New sign-up\nvia {via}, {user.locale}/{user.region}{who(user)}")


def payment_succeeded(db: Session, user: User | None, what: str, cents: int | None, currency: str | None) -> None:
    queue(db, f"{tag(user)}✅ Payment received\n{what}: {money(cents, currency)} net{who(user)}")


def invite_redeemed(db: Session, user: User, link) -> None:
    """`link`: the InviteLink (already counted). The code and the operator's label can point at the person who got the
    invite, so like the e-mail address they are only sent with TELEGRAM_SHOW_EMAIL; which invite was used shows in
    `list-invites`. A shared invite (several uses) carries its use count, which says nothing about who used it."""
    show = get_settings().telegram_show_email
    label = f" „{link.note}“" if link.note and show else ""
    plan = link.plan.name.title() if link.plan else "?"
    single = link.max_redemptions == 1
    what = "Single-use invite used" if single else "Invite link used"
    ref = [f"code {link.code}"] if show else []
    if not single:
        ref.append(f"use {link.redeemed_count}/{link.max_redemptions}" if link.max_redemptions
                   else f"use {link.redeemed_count}")
    detail = f" ({', '.join(ref)})" if ref else ""
    queue(db, f"{tag(user)}🎟️ {what}{label}\n{plan} free for {link.duration_days} days{detail}{who(user)}")


def ops_event(text: str) -> None:
    """Sign-ins to the ops dashboard, as a security signal. Never who: the chat is outside the EU."""
    send(f"📊 Ops dashboard: {text}")


def payment_failed(user: User | None, what: str, cents: int | None, currency: str | None, reason: str | None = None,
                   db: Session | None = None) -> None:
    text = f"{tag(user)}❌ Payment failed\n{what}: {money(cents, currency)}{who(user)}"
    if reason:
        text += f"\nReason: {reason[:200]}"
    queue(db, text) if db is not None else send(text)
