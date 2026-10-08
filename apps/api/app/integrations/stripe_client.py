"""Stripe gateway. The webhook signature is always verified with the real algorithm (also in fake mode)."""
import json
import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass, field

import stripe

from app.config import Settings


@dataclass
class CheckoutSession:
    id: str
    url: str


class InvalidSignature(Exception):
    pass


def verify_webhook(payload: bytes, sig_header: str | None, secret: str) -> dict:
    if not sig_header:
        raise InvalidSignature("missing signature")
    try:
        stripe.WebhookSignature.verify_header(payload.decode("utf-8"), sig_header, secret, 300)
    except Exception as exc:  # stripe.SignatureVerificationError / ValueError
        raise InvalidSignature(str(exc)) from exc
    return json.loads(payload)


class StripeGateway(ABC):
    is_fake = False

    @abstractmethod
    def ensure_customer(self, *, existing_id: str | None, email: str, user_id: str) -> str: ...

    @abstractmethod
    def create_payment_checkout(
        self, *, customer_id: str, expose_id: str, user_id: str, success_url: str, cancel_url: str, locale: str
    ) -> CheckoutSession: ...

    @abstractmethod
    def create_subscription_checkout(
        self, *, customer_id: str, user_id: str, price_id: str | None, plan: str, interval: str,
        success_url: str, cancel_url: str, locale: str,
    ) -> CheckoutSession: ...

    @abstractmethod
    def create_portal(self, *, customer_id: str, return_url: str, locale: str) -> str: ...

    def verify_webhook(self, payload: bytes, sig_header: str | None) -> dict:
        return verify_webhook(payload, sig_header, self.webhook_secret)

    webhook_secret: str = ""


_STRIPE_LOCALES = {"de": "de", "en": "en", "es": "es"}


class RealStripeGateway(StripeGateway):
    def __init__(self, s: Settings):
        self.s = s
        self.key = s.stripe_secret_key
        self.webhook_secret = s.stripe_webhook_secret

    def ensure_customer(self, *, existing_id, email, user_id) -> str:
        if existing_id:
            return existing_id
        c = stripe.Customer.create(api_key=self.key, email=email, metadata={"user_id": user_id})
        return c.id

    def create_payment_checkout(self, *, customer_id, expose_id, user_id, success_url, cancel_url, locale):
        s = self.s
        if s.stripe_price_id_expose:
            line_item = {"price": s.stripe_price_id_expose, "quantity": 1}
        else:
            line_item = {
                "quantity": 1,
                "price_data": {
                    "currency": "eur",
                    "unit_amount": s.expose_price_cents,  # net price
                    "tax_behavior": "exclusive",
                    "product_data": {"name": "Expose", "tax_code": "txcd_10000000"},
                },
            }
        params = dict(
            mode="payment",
            customer=customer_id,
            line_items=[line_item],
            automatic_tax={"enabled": True},
            tax_id_collection={"enabled": True},
            billing_address_collection="required",
            customer_update={"address": "auto", "name": "auto"},
            invoice_creation={"enabled": True},
            locale=_STRIPE_LOCALES.get(locale, "auto"),
            metadata={"expose_id": expose_id, "user_id": user_id},
            success_url=success_url,
            cancel_url=cancel_url,
        )
        if s.stripe_require_tos:
            params["consent_collection"] = {"terms_of_service": "required"}
        sess = stripe.checkout.Session.create(api_key=self.key, **params)
        return CheckoutSession(sess.id, sess.url)

    def create_subscription_checkout(self, *, customer_id, user_id, price_id, plan, interval, success_url,
                                     cancel_url, locale):
        sess = stripe.checkout.Session.create(
            api_key=self.key,
            mode="subscription",
            customer=customer_id,
            line_items=[{"price": price_id, "quantity": 1}],
            automatic_tax={"enabled": True},
            tax_id_collection={"enabled": True},
            billing_address_collection="required",
            customer_update={"address": "auto", "name": "auto"},
            locale=_STRIPE_LOCALES.get(locale, "auto"),
            metadata={"user_id": user_id, "plan": plan, "interval": interval},
            subscription_data={"metadata": {"user_id": user_id, "plan": plan, "interval": interval}},
            success_url=success_url,
            cancel_url=cancel_url,
        )
        return CheckoutSession(sess.id, sess.url)

    def create_portal(self, *, customer_id, return_url, locale) -> str:
        p = stripe.billing_portal.Session.create(
            api_key=self.key, customer=customer_id, return_url=return_url,
            locale=_STRIPE_LOCALES.get(locale, "auto"),
        )
        return p.url


@dataclass
class FakeStripeGateway(StripeGateway):
    """No network. Checkout URLs point to a dev endpoint that simulates the paid webhook."""

    s: Settings
    sessions: dict[str, dict] = field(default_factory=dict)
    is_fake = True

    def __post_init__(self):
        self.webhook_secret = self.s.stripe_webhook_secret

    def ensure_customer(self, *, existing_id, email, user_id) -> str:
        return existing_id or f"cus_fake_{uuid.uuid4().hex[:14]}"

    def _session(self, meta: dict) -> CheckoutSession:
        sid = f"cs_fake_{uuid.uuid4().hex[:20]}"
        self.sessions[sid] = meta
        return CheckoutSession(sid, f"{self.s.api_public_url.rstrip('/')}/api/dev/stripe/checkout/{sid}")

    def create_payment_checkout(self, *, customer_id, expose_id, user_id, success_url, cancel_url, locale):
        return self._session({"mode": "payment", "customer": customer_id, "expose_id": expose_id,
                              "user_id": user_id, "success_url": success_url})

    def create_subscription_checkout(self, *, customer_id, user_id, price_id, plan, interval, success_url,
                                     cancel_url, locale):
        return self._session({"mode": "subscription", "customer": customer_id, "user_id": user_id,
                              "plan": plan, "interval": interval, "success_url": success_url})

    def create_portal(self, *, customer_id, return_url, locale) -> str:
        return return_url
