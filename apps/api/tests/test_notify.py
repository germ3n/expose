"""Operator notifications (services/notify.py): sign-up, affiliate sign-up, payment received, payment failed."""
import json

import httpx
import pytest

from app.integrations.notifier import TelegramNotifier
from app.integrations.registry import get_integrations
from app.models import User
from app.services import affiliate, billing, notify
from tests.conftest import register


@pytest.fixture
def outbox():
    return get_integrations().notifier.outbox


def _event(etype: str, obj: dict, eid: str = "evt_1") -> dict:
    return {"id": eid, "type": etype, "data": {"object": obj}}


def test_signup_is_notified_without_personal_data(client, db, outbox):
    """The chat is a third party outside the EU: no address, no account id."""
    register(client, email="anna@example.com")
    assert len(outbox) == 1
    assert outbox[0].startswith("🆕 New sign-up")
    assert db.query(User).one().id not in outbox[0] and "example.com" not in outbox[0]


def test_affiliate_signup_is_notified_without_naming_anyone(client, db, outbox):
    register(client, email="ref@example.com")
    referrer = db.query(User).one()
    code = affiliate.create_code(db, referrer).code
    outbox.clear()
    r = client.post("/api/auth/register", json={"email": "new@example.com", "password": "correct-horse-1",
                                                "locale": "de", "region": "DE", "ref": code})
    assert r.status_code < 300, r.text
    assert len(outbox) == 1
    assert outbox[0].startswith("🤝 Affiliate link used")
    assert code not in outbox[0] and referrer.id not in outbox[0] and "example.com" not in outbox[0]


def test_subscription_invoice_reports_success_once(client, db, outbox):
    register(client)
    user = db.query(User).one()
    user.stripe_customer_id = "cus_1"
    db.commit()
    outbox.clear()
    inv = {"id": "in_1", "customer": "cus_1", "currency": "eur", "total": 5950, "total_excluding_tax": 5000,
           "billing_reason": "subscription_cycle", "invoice_pdf": "https://example.com/i.pdf"}
    assert billing.apply_event(db, _event("invoice.paid", inv))
    assert not billing.apply_event(db, _event("invoice.paid", inv))  # duplicate delivery
    assert len(outbox) == 1
    assert outbox[0].startswith("✅ Payment received") and "50.00 EUR" in outbox[0]


def test_single_purchase_invoice_is_not_reported_twice(client, db, outbox):
    register(client)
    user = db.query(User).one()
    user.stripe_customer_id = "cus_1"
    db.commit()
    outbox.clear()
    billing.apply_event(db, _event("invoice.paid", {
        "id": "in_2", "customer": "cus_1", "currency": "eur", "total": 3570, "total_excluding_tax": 3000,
        "billing_reason": "manual", "invoice_pdf": "https://example.com/i.pdf"}))
    assert outbox == []  # the checkout event reports a single exposé


def test_failed_payments_are_reported(client, db, outbox):
    register(client)
    user = db.query(User).one()
    user.stripe_customer_id = "cus_1"
    db.commit()
    outbox.clear()
    billing.apply_event(db, _event("invoice.payment_failed", {"id": "in_3", "customer": "cus_1", "amount_due": 5950,
                                                              "currency": "eur"}, "evt_a"))
    billing.apply_event(db, _event("payment_intent.payment_failed", {
        "id": "pi_1", "customer": "cus_1", "amount": 3570, "currency": "eur", "metadata": {"expose_id": "x"},
        "last_payment_error": {"message": "Your card was declined."}}, "evt_b"))
    # a subscription charge also fails as a payment intent, without our metadata: no second message
    billing.apply_event(db, _event("payment_intent.payment_failed", {"id": "pi_2", "customer": "cus_1",
                                                                     "amount": 5950, "currency": "eur"}, "evt_c"))
    assert len(outbox) == 2
    assert all(m.startswith("❌ Payment failed") for m in outbox)
    assert "59.50 EUR" in outbox[0] and "Your card was declined." in outbox[1]


def test_broken_notifier_never_raises(monkeypatch):
    def boom(text):
        raise RuntimeError("down")
    monkeypatch.setattr(get_integrations().notifier, "send", boom)
    notify.send("hello")


def test_telegram_request_and_token_stays_out_of_errors(monkeypatch):
    seen = {}

    def ok(url, json, timeout):  # noqa: A002
        seen.update(url=url, json=json)
        return httpx.Response(200, json={"ok": True})

    monkeypatch.setattr(httpx, "post", ok)
    TelegramNotifier("123:SECRET", "-100").send("hi")
    assert seen["url"] == "https://api.telegram.org/bot123:SECRET/sendMessage"
    assert seen["json"]["chat_id"] == "-100" and seen["json"]["text"] == "hi"

    def fail(url, json, timeout):  # noqa: A002
        raise httpx.ConnectError(f"cannot reach {url}")

    monkeypatch.setattr(httpx, "post", fail)
    with pytest.raises(RuntimeError) as exc:
        TelegramNotifier("123:SECRET", "-100").send("hi")
    assert "SECRET" not in str(exc.value) and "SECRET" not in json.dumps(repr(exc.value.__cause__))
