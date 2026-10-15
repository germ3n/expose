"""Consumer consents before a purchase: the wording shown at checkout, the stored proof and its confirmation.

Consumers have a 14-day right of withdrawal. For an exposé (digital content) it expires once we start, if the
customer expressly agreed to that and acknowledged the loss (§ 356 Abs. 5 BGB); for a subscription (an ongoing
service) the customer asks us to start early and owes a proportional amount on withdrawal (§ 356 Abs. 4, § 357a
Abs. 2 BGB). The wording must match the checkbox in the web app (messages: wizard.review.buy.waiver,
billing.waiver). DRAFT wording: to be confirmed by a lawyer together with the terms.
"""
import logging

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Consent, User
from app.services import emails

log = logging.getLogger("consents")

WAIVER: dict[str, dict[str, str]] = {
    "expose": {
        "de": "Ich stimme ausdrücklich zu, dass Sie vor Ablauf der Widerrufsfrist mit der Ausführung des Vertrags "
              "beginnen und das Exposé sofort zum Download freischalten. Mir ist bekannt, dass ich dadurch mein "
              "Widerrufsrecht verliere.",
        "en": "I expressly agree that you start performing the contract before the withdrawal period ends and unlock "
              "the brochure for download at once. I understand that I thereby lose my right of withdrawal.",
    },
    "plan": {
        "de": "Ich verlange ausdrücklich, dass Sie vor Ablauf der Widerrufsfrist mit der Leistung beginnen. Mir ist "
              "bekannt, dass ich bei einem Widerruf für die bis dahin erbrachten Leistungen anteilig Wertersatz "
              "leiste und dass das Widerrufsrecht für bereits freigeschaltete Exposés erloschen ist.",
        "en": "I expressly request that you start the service before the withdrawal period ends. I understand that if "
              "I withdraw, I pay a proportionate amount for what has been provided until then, and that the right "
              "of withdrawal has expired for brochures already unlocked.",
    },
}


def waiver_text(what: str, locale: str) -> str:
    return WAIVER[what].get(locale, WAIVER[what]["en"])


def require_waiver(given: bool) -> None:
    if not given:
        raise ApiError(422, "withdrawal_waiver_required", fields={"withdrawal_waiver": "required"})


def record_waiver(db: Session, user: User, what: str, ref: str) -> Consent:
    """Stores the consent with the exact wording the customer confirmed (committed by the caller)."""
    c = Consent(user_id=user.id, email=user.email, kind="withdrawal_waiver", ref=ref, text=waiver_text(what, user.locale),
                created_at=utcnow())
    db.add(c)
    return c


def send_confirmation(db: Session, user: User, ref: str, item: str) -> None:
    """Order confirmation on a durable medium (§ 312f BGB) including the consent, after the payment went through.
    A failed mail is logged (and alerted on) but never blocks the webhook that unlocks what the customer paid for."""
    c = (db.query(Consent).filter(Consent.user_id == user.id, Consent.ref == ref, Consent.kind == "withdrawal_waiver")
         .order_by(Consent.created_at.desc()).first())
    base = get_settings().app_base_url.rstrip("/")
    subject, body = emails.render(
        "order_confirmation", user.locale, item=item,
        consent=(f"{c.text}\n({c.created_at:%d.%m.%Y %H:%M} UTC)" if c else "-"),
        terms=f"{base}/{user.locale}/legal/terms", withdrawal=f"{base}/{user.locale}/legal/withdrawal",
    )
    try:
        get_integrations().mailer.send(user.email, subject, body)
    except Exception:  # noqa: BLE001  support re-sends it by hand
        log.exception("order confirmation mail failed for user %s (%s)", user.id, ref)
