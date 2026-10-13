"""The real Stripe gateway against stubbed library calls that answer with the library's own objects. Those are not
dictionaries (`.get()` raises on them), which the fake gateway used by every other test cannot show."""
import pytest
import stripe

from app.config import get_settings
from app.integrations.stripe_client import RealStripeGateway


def _obj(cls, data: dict):
    return cls.construct_from(data, "sk_test_x")


@pytest.fixture
def gateway(monkeypatch):
    calls: list[tuple] = []
    subscription = {"id": "sub_1", "schedule": "sub_sched_1", "status": "active", "items": {"data": [{"id": "si_1"}]}}
    schedule = {"id": "sub_sched_1", "phases": [{"items": [{"price": "price_old"}], "start_date": 1, "end_date": 2}]}
    session = {"id": "cs_test_1", "mode": "payment", "customer": "cus_1", "success_url": "https://x/en/w?checkout=success",
               "metadata": {"user_id": "u1", "expose_id": "e1"}}

    def stub(target, name, answer):
        def call(*args, **kw):
            calls.append((f"{target.__name__}.{name}", args, kw))
            return answer
        monkeypatch.setattr(target, name, call)

    stub(stripe.Subscription, "retrieve", _obj(stripe.Subscription, subscription))
    stub(stripe.Subscription, "modify", _obj(stripe.Subscription, subscription))
    stub(stripe.SubscriptionSchedule, "release", None)
    stub(stripe.SubscriptionSchedule, "retrieve", _obj(stripe.SubscriptionSchedule, schedule))
    stub(stripe.SubscriptionSchedule, "modify", None)
    stub(stripe.Invoice, "retrieve", _obj(stripe.Invoice, {"id": "in_1", "invoice_pdf": "https://pay.stripe.com/in_1.pdf"}))
    stub(stripe.checkout.Session, "retrieve", _obj(stripe.checkout.Session, session))
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_x")
    get_settings.cache_clear()
    gw = RealStripeGateway(get_settings())
    gw.calls = calls
    yield gw
    monkeypatch.setenv("STRIPE_SECRET_KEY", "")
    get_settings.cache_clear()


def _names(gw) -> list[str]:
    return [c[0] for c in gw.calls]


def test_cancel_and_resume_release_a_schedule_first(gateway):
    gateway.set_cancel_at_period_end(subscription_id="sub_1", cancel=True)
    assert _names(gateway) == ["Subscription.retrieve", "SubscriptionSchedule.release", "Subscription.modify"]
    assert gateway.calls[-1][2]["cancel_at_period_end"] is True


def test_plan_change_now_and_at_period_end(gateway):
    changed = gateway.change_subscription(subscription_id="sub_1", user_id="u1", price_id="price_new", plan="pro",
                                          interval="month")
    assert isinstance(changed, dict) and changed["id"] == "sub_1"
    gateway.calls.clear()
    gateway.schedule_subscription_change(subscription_id="sub_1", user_id="u1", price_id="price_new", plan="pro",
                                         interval="month")
    phases = gateway.calls[-1][2]["phases"]
    assert phases[0]["items"] == [{"price": "price_old", "quantity": 1}]
    assert phases[1]["items"] == [{"price": "price_new", "quantity": 1}]
    gateway.clear_scheduled_change(subscription_id="sub_1")
    assert _names(gateway)[-1] == "SubscriptionSchedule.release"


def test_invoice_pdf_link_and_checkout_lookup(gateway):
    assert gateway.invoice_pdf_url("in_1") == "https://pay.stripe.com/in_1.pdf"
    assert gateway.checkout_meta("cs_test_1") == {
        "user_id": "u1", "expose_id": "e1", "mode": "payment", "customer": "cus_1",
        "success_url": "https://x/en/w?checkout=success"}
