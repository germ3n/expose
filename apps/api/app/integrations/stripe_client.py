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


class PaymentFailed(Exception):
    """The card was declined while charging a plan change."""


class BillingUnavailable(Exception):
    """Stripe rejected the request or could not be reached."""


def verify_webhook(payload: bytes, sig_header: str | None, secret: str) -> dict:
    if not sig_header:
        raise InvalidSignature("missing signature")
    try:
        stripe.WebhookSignature.verify_header(payload.decode("utf-8"), sig_header, secret, 300)
    except Exception as exc:  # stripe.SignatureVerificationError / ValueError
        raise InvalidSignature(str(exc)) from exc
    return json.loads(payload)


def _plain(obj) -> dict:
    """Objects of the Stripe library are not dictionaries (`.get()` raises on them): everything that is read with
    dictionary methods goes through here right where it is fetched."""
    return obj.to_dict() if hasattr(obj, "to_dict") else obj


class StripeGateway(ABC):
    is_fake = False

    @abstractmethod
    def ensure_customer(self, *, existing_id: str | None, email: str, user_id: str) -> str: ...

    @abstractmethod
    def delete_customer(self, customer_id: str) -> None:
        """Erasure: removes the customer record (e-mail, name, address). Stripe keeps the issued invoices."""

    @abstractmethod
    def create_payment_checkout(
        self, *, customer_id: str, expose_id: str, user_id: str, success_url: str, cancel_url: str, locale: str,
        amount_cents: int, product: str,
    ) -> CheckoutSession: ...

    @abstractmethod
    def create_subscription_checkout(
        self, *, customer_id: str, user_id: str, price_id: str | None, plan: str, interval: str,
        success_url: str, cancel_url: str, locale: str,
    ) -> CheckoutSession: ...

    @abstractmethod
    def create_portal(self, *, customer_id: str, return_url: str, locale: str) -> str: ...

    @abstractmethod
    def change_subscription(
        self, *, subscription_id: str, user_id: str, price_id: str | None, plan: str, interval: str
    ) -> dict:
        """Upgrade now: switch the subscription to another price, start a new billing period today and charge the
        full price of the new plan immediately (no proration, nothing credited for the old plan). Drops a scheduled
        change, if any. Returns the subscription as a webhook-shaped dict."""

    @abstractmethod
    def schedule_subscription_change(
        self, *, subscription_id: str, user_id: str, price_id: str | None, plan: str, interval: str
    ) -> None:
        """Downgrade later: keep the current price until the period ends, then continue with `price_id`. No credit."""

    @abstractmethod
    def set_cancel_at_period_end(self, *, subscription_id: str, cancel: bool) -> None:
        """Cancel the subscription when the paid period ends (or take that back). Drops a scheduled change."""

    @abstractmethod
    def clear_scheduled_change(self, *, subscription_id: str) -> None:
        """Forget a scheduled change; the subscription simply renews on its current price."""

    def invoice_pdf_url(self, invoice_id: str) -> str | None:
        """Stripe's hosted PDF link of an invoice, or None when there is none (yet)."""
        return None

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

    def delete_customer(self, customer_id: str) -> None:
        try:
            stripe.Customer.delete(customer_id, api_key=self.key)
        except stripe.InvalidRequestError as exc:
            if getattr(exc, "code", None) != "resource_missing":  # already gone is fine
                raise

    def create_payment_checkout(self, *, customer_id, expose_id, user_id, success_url, cancel_url, locale,
                                amount_cents, product):
        s = self.s
        # the configured Stripe price is the CV's; any other product (or price) goes inline
        if s.stripe_price_id_expose and product == "CV" and amount_cents == s.expose_price_cents:
            line_item = {"price": s.stripe_price_id_expose, "quantity": 1}
        else:
            line_item = {
                "quantity": 1,
                "price_data": {
                    "currency": "eur",
                    "unit_amount": amount_cents,  # net price
                    "tax_behavior": "exclusive",
                    "product_data": {"name": product, "tax_code": "txcd_10000000"},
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
            # lets payment_intent.payment_failed be recognised as a failed exposé purchase (services/notify.py)
            payment_intent_data={"metadata": {"expose_id": expose_id, "user_id": user_id}},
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


    def change_subscription(self, *, subscription_id, user_id, price_id, plan, interval) -> dict:
        meta = {"user_id": user_id, "plan": plan, "interval": interval}
        try:
            current = _plain(stripe.Subscription.retrieve(subscription_id, api_key=self.key))
            if current.get("schedule"):  # a subscription that follows a schedule cannot be edited directly
                stripe.SubscriptionSchedule.release(current["schedule"], api_key=self.key)
            item_id = current["items"]["data"][0]["id"]
            updated = stripe.Subscription.modify(
                subscription_id, api_key=self.key,
                items=[{"id": item_id, "price": price_id}],
                billing_cycle_anchor="now",  # new period starts today and the new price is invoiced in full
                proration_behavior="none",
                payment_behavior="error_if_incomplete",
                metadata=meta,
            )
        except stripe.CardError as exc:
            raise PaymentFailed(str(exc)) from exc
        except stripe.StripeError as exc:
            raise BillingUnavailable(str(exc)) from exc
        return updated.to_dict()

    def invoice_pdf_url(self, invoice_id: str) -> str | None:
        return _plain(stripe.Invoice.retrieve(invoice_id, api_key=self.key)).get("invoice_pdf")

    def checkout_meta(self, session_id: str) -> dict | None:
        """What a checkout session was opened for, in the shape the fake gateway keeps (end-to-end tests only)."""
        try:
            sess = _plain(stripe.checkout.Session.retrieve(session_id, api_key=self.key))
        except stripe.InvalidRequestError:
            return None
        return {**dict(sess.get("metadata") or {}), "mode": sess["mode"], "customer": sess.get("customer"),
                "success_url": sess.get("success_url")}

    def schedule_subscription_change(self, *, subscription_id, user_id, price_id, plan, interval) -> None:
        try:
            current = _plain(stripe.Subscription.retrieve(subscription_id, api_key=self.key))
            schedule_id = current.get("schedule") or stripe.SubscriptionSchedule.create(
                api_key=self.key, from_subscription=subscription_id).id
            phase = _plain(stripe.SubscriptionSchedule.retrieve(schedule_id, api_key=self.key))["phases"][0]
            stripe.SubscriptionSchedule.modify(
                schedule_id, api_key=self.key, end_behavior="release",
                phases=[
                    {"items": [{"price": i["price"], "quantity": i.get("quantity", 1)} for i in phase["items"]],
                     "start_date": phase["start_date"], "end_date": phase["end_date"]},
                    {"items": [{"price": price_id, "quantity": 1}], "iterations": 1,
                     "metadata": {"user_id": user_id, "plan": plan, "interval": interval}},
                ],
            )
        except stripe.StripeError as exc:
            raise BillingUnavailable(str(exc)) from exc

    def set_cancel_at_period_end(self, *, subscription_id, cancel) -> None:
        try:
            current = _plain(stripe.Subscription.retrieve(subscription_id, api_key=self.key))
            if current.get("schedule"):
                stripe.SubscriptionSchedule.release(current["schedule"], api_key=self.key)
            stripe.Subscription.modify(subscription_id, api_key=self.key, cancel_at_period_end=cancel)
        except stripe.StripeError as exc:
            raise BillingUnavailable(str(exc)) from exc

    def clear_scheduled_change(self, *, subscription_id) -> None:
        try:
            current = _plain(stripe.Subscription.retrieve(subscription_id, api_key=self.key))
            if current.get("schedule"):
                stripe.SubscriptionSchedule.release(current["schedule"], api_key=self.key)
        except stripe.StripeError as exc:
            raise BillingUnavailable(str(exc)) from exc


@dataclass
class FakeStripeGateway(StripeGateway):
    """No network. Checkout URLs point to a dev endpoint that simulates the paid webhook."""

    s: Settings
    sessions: dict[str, dict] = field(default_factory=dict)
    deleted_customers: list[str] = field(default_factory=list)
    is_fake = True

    def __post_init__(self):
        self.webhook_secret = self.s.stripe_webhook_secret

    def ensure_customer(self, *, existing_id, email, user_id) -> str:
        return existing_id or f"cus_fake_{uuid.uuid4().hex[:14]}"

    def delete_customer(self, customer_id: str) -> None:
        self.deleted_customers.append(customer_id)

    def checkout_meta(self, session_id: str) -> dict | None:
        return self.sessions.get(session_id)

    def _session(self, meta: dict) -> CheckoutSession:
        sid = f"cs_fake_{uuid.uuid4().hex[:20]}"
        self.sessions[sid] = meta
        return CheckoutSession(sid, f"{self.s.api_public_url.rstrip('/')}/api/dev/stripe/checkout/{sid}")

    def create_payment_checkout(self, *, customer_id, expose_id, user_id, success_url, cancel_url, locale,
                                amount_cents, product):
        return self._session({"mode": "payment", "customer": customer_id, "expose_id": expose_id,
                              "user_id": user_id, "success_url": success_url})

    def create_subscription_checkout(self, *, customer_id, user_id, price_id, plan, interval, success_url,
                                     cancel_url, locale):
        return self._session({"mode": "subscription", "customer": customer_id, "user_id": user_id,
                              "plan": plan, "interval": interval, "success_url": success_url})

    def create_portal(self, *, customer_id, return_url, locale) -> str:
        return return_url

    def change_subscription(self, *, subscription_id, user_id, price_id, plan, interval) -> dict:
        return {"id": subscription_id, "metadata": {"user_id": user_id, "plan": plan, "interval": interval}}

    def schedule_subscription_change(self, *, subscription_id, user_id, price_id, plan, interval) -> None:
        pass

    def clear_scheduled_change(self, *, subscription_id) -> None:
        pass

    def set_cancel_at_period_end(self, *, subscription_id, cancel) -> None:
        pass
