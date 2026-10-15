import json
import time
from datetime import timedelta

from app.db import get_sessionmaker, utcnow
from app.models import Expose, Order, Subscription, User
from app.services import billing
from tests.conftest import (
    DE_FULL,
    complete_checkout,
    create_expose,
    post_event,
    set_plan_quota,
    sign,
)


def test_unpaid_preview_always_has_watermark(client, user):
    e = create_expose(client, DE_FULL)
    for url in (f"/api/exposes/{e['id']}/preview", f"/api/exposes/{e['id']}/preview?watermark=false",
                f"/api/exposes/{e['id']}/preview?watermark=0&token=x"):
        r = client.get(url)
        assert r.status_code == 200 and r.json()["watermark"] is True
    # only payment removes it
    complete_checkout(client, client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["url"])
    assert client.get(f"/api/exposes/{e['id']}/preview").json()["watermark"] is False
    # the unwatermarked render data is not reachable without a valid render token
    assert client.get(f"/api/exposes/{e['id']}/render-data?token=bogus").status_code == 404
    assert client.get(f"/api/exposes/{e['id']}/render-data").status_code == 422


def test_download_requires_payment(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    r = client.post(f"/api/exposes/{eid}/download")
    assert r.status_code == 402 and r.json()["error"]["code"] == "payment_required"
    assert client.get(f"/api/exposes/{eid}/download").status_code == 409  # not downloaded yet
    assert client.get(f"/api/exposes/{eid}").json()["status"] == "draft"
    # forging a "paid" state through the API is impossible: PATCH has no status field
    assert client.patch(f"/api/exposes/{eid}", json={"status": "purchased"}).status_code == 422


def test_checkout_incomplete_expose_is_rejected(client, user):
    e = create_expose(client, {"title": "only a title"})
    r = client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.status_code == 422 and r.json()["error"]["code"] == "missing_required_fields"
    assert "price" in r.json()["error"]["fields"]


def test_checkout_uses_net_price_and_tax_params(client, user, monkeypatch):
    import stripe

    from app.integrations.registry import get_integrations
    from app.integrations.stripe_client import RealStripeGateway

    captured = {}

    class Sess:
        id, url = "cs_test_1", "https://checkout.stripe.test/1"

    monkeypatch.setattr(stripe.checkout.Session, "create", staticmethod(lambda **kw: captured.update(kw) or Sess()))
    monkeypatch.setattr(stripe.Customer, "create", staticmethod(lambda **kw: type("C", (), {"id": "cus_1"})()))
    gw = RealStripeGateway(__import__("app.config", fromlist=["x"]).get_settings())
    get_integrations().stripe = gw
    e = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.json() == {"url": Sess.url, "paid_with_plan": False, "free": False}
    assert captured["mode"] == "payment" and captured["automatic_tax"] == {"enabled": True}
    assert captured["tax_id_collection"] == {"enabled": True}
    assert captured["metadata"]["expose_id"] == e["id"]
    item = captured["line_items"][0]["price_data"]
    assert item["unit_amount"] == 3000 and item["currency"] == "eur" and item["tax_behavior"] == "exclusive"


def _checkout_event(eid, uid, event_id="evt_1", session_id="cs_1"):
    return {"id": event_id, "type": "checkout.session.completed", "data": {"object": {
        "id": session_id, "mode": "payment", "payment_status": "paid", "customer": "cus_x",
        "metadata": {"expose_id": eid, "user_id": uid}, "amount_subtotal": 3000}}}


def test_webhook_signature_and_idempotency(client, user):
    e = create_expose(client, DE_FULL)
    uid = user["id"]
    ev = _checkout_event(e["id"], uid)
    payload = json.dumps(ev).encode()

    bad = client.post("/api/webhooks/stripe", content=payload, headers={"Stripe-Signature": "t=1,v1=deadbeef"})
    assert bad.status_code == 400 and bad.json()["error"]["code"] == "invalid_signature"
    assert client.post("/api/webhooks/stripe", content=payload).status_code == 400  # no header
    stale = sign(payload)
    stale["Stripe-Signature"] = stale["Stripe-Signature"].replace(f"t={int(time.time())}", "t=1000")
    assert client.post("/api/webhooks/stripe", content=payload, headers=stale).status_code == 400
    assert client.get(f"/api/exposes/{e['id']}").json()["status"] == "draft"

    r = post_event(client, ev)
    assert r.status_code == 200 and r.json() == {"received": True, "duplicate": False}
    assert client.get(f"/api/exposes/{e['id']}").json()["status"] == "purchased"
    with get_sessionmaker()() as s:
        first = s.get(Expose, e["id"]).purchased_at
        assert s.query(Order).count() == 1

    # replay of the same event id changes nothing
    r = post_event(client, ev)
    assert r.status_code == 200 and r.json()["duplicate"] is True
    # a *different* event for the same checkout session (Stripe retried with new id) is also harmless
    post_event(client, _checkout_event(e["id"], uid, event_id="evt_2"))
    with get_sessionmaker()() as s:
        assert s.get(Expose, e["id"]).purchased_at == first
        assert s.query(Order).count() == 1


def test_webhook_unlocks_even_when_the_confirmation_mail_fails(client, user, monkeypatch, caplog):
    from app.integrations.registry import get_integrations

    def broken(*a, **kw):
        raise ConnectionError("smtp down")

    monkeypatch.setattr(get_integrations().mailer, "send", broken)
    e = create_expose(client, DE_FULL)
    assert post_event(client, _checkout_event(e["id"], user["id"])).status_code == 200
    assert client.get(f"/api/exposes/{e['id']}").json()["status"] == "purchased"
    assert "order confirmation mail failed" in caplog.text  # the line the mail alert matches


def test_webhook_does_not_downgrade_downloaded(client, user):
    e = create_expose(client, DE_FULL)
    post_event(client, _checkout_event(e["id"], user["id"]))
    assert client.post(f"/api/exposes/{e['id']}/download").status_code == 200
    post_event(client, _checkout_event(e["id"], user["id"], event_id="evt_9", session_id="cs_9"))
    assert client.get(f"/api/exposes/{e['id']}").json()["status"] == "downloaded"


def _sub_event(uid, etype="customer.subscription.updated", status="active", sub_id="sub_1", start=None, end=None,
               event_id="evt_s1", plan="starter", interval="month"):
    now = int(time.time())
    return {"id": event_id, "type": etype, "data": {"object": {
        "id": sub_id, "customer": "cus_x", "status": status, "cancel_at_period_end": False,
        "current_period_start": start or now, "current_period_end": end or now + 30 * 86400,
        "metadata": {"user_id": uid, "plan": plan, "interval": interval}, "items": {"data": []}}}}


def test_subscription_mirrored_and_quota(client, user):
    set_plan_quota("starter", 2)
    assert client.get("/api/billing/plans").json()[0] == {
        "name": "starter", "prices": {"month": {"amount": None, "currency": "EUR"}, "year": {"amount": None, "currency": "EUR"}},
        "monthly_quota": 2}
    post_event(client, _sub_event(user["id"]))
    plan = client.get("/api/auth/me").json()["plan"]
    assert plan["name"] == "starter" and plan["status"] == "active" and plan["quota_total"] == 2 and plan["quota_used"] == 0

    e1 = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e1['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.json() == {"url": None, "paid_with_plan": True, "free": False}
    assert client.get("/api/auth/me").json()["plan"]["quota_used"] == 1
    assert client.post(f"/api/exposes/{e1['id']}/download").status_code == 200
    assert client.get("/api/auth/me").json()["plan"]["quota_used"] == 1  # download of a plan-paid expose is free

    # direct download from draft consumes the second quota unit
    e2 = create_expose(client, DE_FULL)
    assert client.get(f"/api/exposes/{e2['id']}").json()["can_download"] is True
    assert client.post(f"/api/exposes/{e2['id']}/download").status_code == 200
    assert client.get("/api/auth/me").json()["plan"]["quota_used"] == 2

    # quota exhausted -> payment required
    e3 = create_expose(client, DE_FULL)
    assert client.get(f"/api/exposes/{e3['id']}").json()["can_download"] is False
    assert client.post(f"/api/exposes/{e3['id']}/download").status_code == 402
    r = client.post(f"/api/exposes/{e3['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.json()["url"] and r.json()["paid_with_plan"] is False


def test_quota_expires_each_period(db):
    from app.models import Plan

    user = User(email="q@example.com")
    db.add(user)
    db.flush()
    plan = db.query(Plan).filter_by(name="pro").one()
    plan.monthly_quota = 3
    start = utcnow() - timedelta(days=75)  # yearly plan: window rolls monthly
    sub = Subscription(user_id=user.id, stripe_subscription_id="sub_q", plan_id=plan.id, interval="year",
                       status="active", current_period_start=start, current_period_end=start + timedelta(days=365))
    db.add(sub)
    db.commit()
    now = utcnow()
    assert billing.consume_quota(db, user.id, now) and billing.consume_quota(db, user.id, now)
    assert billing.consume_quota(db, user.id, now) and not billing.consume_quota(db, user.id, now)
    nxt = now + timedelta(days=32)  # next month window: used quota expired, 3 new units
    assert billing.quota_available(db, user.id, nxt)
    assert billing.consume_quota(db, user.id, nxt)
    db.commit()
    db.refresh(sub)
    assert sub.quota_used == 1


def test_subscription_canceled_via_webhook(client, user):
    set_plan_quota("pro", 5)
    post_event(client, _sub_event(user["id"], plan="pro"))
    post_event(client, _sub_event(user["id"], "customer.subscription.deleted", status="canceled", event_id="evt_s2", plan="pro"))
    assert client.get("/api/auth/me").json()["plan"] is None
    with get_sessionmaker()() as s:
        assert s.query(Subscription).one().ended_at is not None


def test_subscribe_via_fake_checkout_and_invoices(client, user):
    r = client.post("/api/billing/subscribe", json={"plan": "pro", "interval": "year", "withdrawal_waiver": True})
    assert r.status_code == 200
    complete_checkout(client, r.json()["url"])
    me = client.get("/api/auth/me").json()
    assert me["plan"]["name"] == "pro" and me["plan"]["interval"] == "year"
    assert client.post("/api/billing/subscribe", json={"plan": "pro", "interval": "year", "withdrawal_waiver": True}).status_code == 409
    # invoice from a one-time purchase appears in the list with tax
    e = create_expose(client, DE_FULL)
    set_plan_quota("pro", 0)
    complete_checkout(client, client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["url"])
    inv = client.get("/api/billing/invoices").json()
    assert len(inv) == 1 and inv[0]["amount_net"] == 3000 and inv[0]["tax"] == 570 and inv[0]["amount_gross"] == 3570
    assert client.post("/api/billing/portal").status_code == 200


def _set_plan(name, quota, price_cents):
    with get_sessionmaker()() as s:
        from app.models import Plan
        p = s.query(Plan).filter_by(name=name).one()
        p.monthly_quota, p.price_month_cents = quota, price_cents
        s.commit()


def _subscribe(client, plan, interval="month"):
    r = client.post("/api/billing/subscribe", json={"plan": plan, "interval": interval, "withdrawal_waiver": True})
    complete_checkout(client, r.json()["url"])


def test_change_plan_requires_active_subscription(client, user):
    r = client.post("/api/billing/change-plan", json={"plan": "pro", "interval": "month"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "no_active_subscription"


def _spy(monkeypatch):
    """Record the gateway calls a plan change makes."""
    from app.integrations.stripe_client import FakeStripeGateway

    calls = []
    for name in ("change_subscription", "schedule_subscription_change", "clear_scheduled_change"):
        orig = getattr(FakeStripeGateway, name)

        def wrapper(self, _orig=orig, _name=name, **kw):
            calls.append(_name)
            return _orig(self, **kw)

        monkeypatch.setattr(FakeStripeGateway, name, wrapper)
    return calls


def _live_sub_id(user_id):
    """The Stripe id of the user's subscription (the fake checkout generates it)."""
    from app.models import Subscription

    with get_sessionmaker()() as s:
        return s.query(Subscription).filter_by(user_id=user_id).one().stripe_subscription_id


def _change(client, plan, interval="month"):
    return client.post("/api/billing/change-plan", json={"plan": plan, "interval": interval})


def test_upgrade_applies_now_with_a_fresh_allowance(client, user, monkeypatch):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _subscribe(client, "starter")
    e = create_expose(client, DE_FULL)
    assert client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["paid_with_plan"] is True
    calls = _spy(monkeypatch)
    r = _change(client, "pro")
    assert r.status_code == 200, r.text
    # what was used on the old plan does not count: the new plan starts with its full allowance
    assert r.json()["name"] == "pro" and r.json()["quota_total"] == 10 and r.json()["quota_used"] == 0
    assert r.json()["pending"] is None and calls == ["change_subscription"]
    again = create_expose(client, DE_FULL)
    assert client.post(f"/api/exposes/{again['id']}/checkout", json={"withdrawal_waiver": True}).json()["paid_with_plan"] is True
    assert client.get("/api/auth/me").json()["plan"]["quota_used"] == 1
    assert client.get("/api/auth/me").json()["plan"]["name"] == "pro"
    assert _change(client, "pro").json()["error"]["code"] == "already_on_plan"


def test_downgrade_waits_for_renewal_and_keeps_allowance(client, user, monkeypatch):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _subscribe(client, "pro")
    calls = _spy(monkeypatch)
    r = _change(client, "starter")
    assert r.status_code == 200, r.text
    # nothing changes yet: same plan, same allowance, change is only scheduled
    assert r.json()["name"] == "pro" and r.json()["quota_total"] == 10
    assert r.json()["pending"] == {"name": "starter", "interval": "month"} and calls == ["schedule_subscription_change"]
    assert client.get("/api/auth/me").json()["plan"]["pending"]["name"] == "starter"
    # a plain renewal of the current plan leaves the pending change alone
    # (events must carry the id of the subscription that exists; a made-up id creates a second row whose
    # period end can tie with the real one and make the test order-dependent)
    sid = _live_sub_id(user["id"])
    now = int(time.time())
    post_event(client, _sub_event(user["id"], plan="pro", sub_id=sid, event_id="evt_same", start=now, end=now + 30 * 86400))
    assert client.get("/api/auth/me").json()["plan"]["pending"] is not None
    # at the renewal Stripe switches the price: the new plan takes over and the allowance resets
    post_event(client, _sub_event(user["id"], plan="starter", sub_id=sid, event_id="evt_renew", start=now + 100, end=now + 30 * 86400 + 100))
    plan = client.get("/api/auth/me").json()["plan"]
    assert plan["name"] == "starter" and plan["quota_total"] == 2 and plan["quota_used"] == 0 and plan["pending"] is None


def test_choosing_current_plan_cancels_scheduled_change(client, user, monkeypatch):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _subscribe(client, "pro")
    _change(client, "starter")
    calls = _spy(monkeypatch)
    r = _change(client, "pro")
    assert r.status_code == 200 and r.json()["pending"] is None and r.json()["name"] == "pro"
    assert calls == ["clear_scheduled_change"]
    assert _change(client, "pro").json()["error"]["code"] == "already_on_plan"


def test_upgrade_discards_scheduled_downgrade(client, user):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _set_plan("ultra", 40, 9900)
    _subscribe(client, "pro")
    assert _change(client, "starter").json()["pending"]["name"] == "starter"
    r = _change(client, "ultra")
    assert r.status_code == 200 and r.json()["name"] == "ultra" and r.json()["pending"] is None


def test_same_tier_other_interval_is_scheduled(client, user):
    _set_plan("pro", 10, 4900)
    _subscribe(client, "pro", "month")
    r = _change(client, "pro", "year")
    assert r.status_code == 200 and r.json()["interval"] == "month"
    assert r.json()["pending"] == {"name": "pro", "interval": "year"}


def test_change_plan_unknown_plan_and_validation(client, user):
    _subscribe(client, "starter")
    assert client.post("/api/billing/change-plan", json={"plan": "gold", "interval": "month"}).status_code == 422


def test_real_gateway_change_subscription_calls_stripe(monkeypatch):
    import pytest
    import stripe

    from app.config import Settings
    from app.integrations.stripe_client import PaymentFailed, RealStripeGateway

    calls = {}
    monkeypatch.setattr(stripe.Subscription, "retrieve", lambda sid, **kw: {"items": {"data": [{"id": "si_1"}]}})

    def modify(sid, **kw):
        calls.update(kw, sid=sid)
        return stripe.StripeObject.construct_from({"id": sid, "status": "active"}, "k")

    monkeypatch.setattr(stripe.Subscription, "modify", modify)
    gw = RealStripeGateway(Settings(stripe_secret_key="sk_test_x", _env_file=None))
    out = gw.change_subscription(subscription_id="sub_1", user_id="u1", price_id="price_pro", plan="pro",
                                 interval="month")
    assert out["id"] == "sub_1"
    assert calls["items"] == [{"id": "si_1", "price": "price_pro"}]
    # full price now, new period from today, no credit for the old plan
    assert calls["billing_cycle_anchor"] == "now" and calls["proration_behavior"] == "none"
    assert calls["payment_behavior"] == "error_if_incomplete"
    assert calls["metadata"] == {"user_id": "u1", "plan": "pro", "interval": "month"}

    def declined(sid, **kw):
        raise stripe.CardError("declined", "card", "card_declined")

    monkeypatch.setattr(stripe.Subscription, "modify", declined)
    with pytest.raises(PaymentFailed):
        gw.change_subscription(subscription_id="sub_1", user_id="u1", price_id="p", plan="pro", interval="month")


def test_real_gateway_schedules_downgrade_for_period_end(monkeypatch):
    import stripe

    from app.config import Settings
    from app.integrations.stripe_client import RealStripeGateway

    seen = {}
    monkeypatch.setattr(stripe.Subscription, "retrieve", lambda sid, **kw: {"schedule": None})
    monkeypatch.setattr(stripe.SubscriptionSchedule, "create", lambda **kw: stripe.StripeObject.construct_from({"id": "sub_sched_1"}, "k"))
    monkeypatch.setattr(stripe.SubscriptionSchedule, "retrieve", lambda sid, **kw: {"phases": [{
        "start_date": 100, "end_date": 200, "items": [{"price": "price_pro", "quantity": 1}]}]})
    monkeypatch.setattr(stripe.SubscriptionSchedule, "modify", lambda sid, **kw: seen.update(kw, sid=sid))
    gw = RealStripeGateway(Settings(stripe_secret_key="sk_test_x", _env_file=None))
    gw.schedule_subscription_change(subscription_id="sub_1", user_id="u1", price_id="price_starter", plan="starter",
                                    interval="month")
    phases = seen["phases"]
    assert seen["sid"] == "sub_sched_1" and seen["end_behavior"] == "release"
    assert phases[0] == {"items": [{"price": "price_pro", "quantity": 1}], "start_date": 100, "end_date": 200}
    assert phases[1]["items"] == [{"price": "price_starter", "quantity": 1}] and phases[1]["iterations"] == 1
    assert "proration_behavior" not in seen  # no credit, no charge: it simply renews on the new price


def test_upgrade_restarts_the_billing_period(client, user):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    now = int(time.time())
    # starter subscription 20 days into its month: 10 days left
    post_event(client, _sub_event(user["id"], plan="starter", start=now - 20 * 86400, end=now + 10 * 86400))
    old_end = client.get("/api/auth/me").json()["plan"]["current_period_end"]
    r = _change(client, "pro")
    assert r.status_code == 200, r.text
    from datetime import datetime
    new_end = datetime.fromisoformat(r.json()["current_period_end"]).timestamp()
    assert datetime.fromisoformat(old_end).timestamp() < now + 11 * 86400
    assert abs(new_end - (now + 30 * 86400)) < 120  # a full new month from today
    # and the allowance window restarted with it
    with get_sessionmaker()() as s:
        sub = s.query(Subscription).one()
        assert sub.quota_used == 0 and abs(sub.current_period_start.timestamp() - now) < 120


def test_fake_subscription_and_upgrade_create_invoices(client, user):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _subscribe(client, "starter")
    inv = client.get("/api/billing/invoices").json()
    assert [i["amount_net"] for i in inv] == [1900]
    assert _change(client, "pro").status_code == 200
    inv = client.get("/api/billing/invoices").json()
    assert sorted(i["amount_net"] for i in inv) == [1900, 4900]  # the upgrade charges the full new price
    # a scheduled downgrade charges nothing yet
    assert _change(client, "starter").json()["pending"] is not None
    assert len(client.get("/api/billing/invoices").json()) == 2


def test_invoice_pdf_is_a_real_pdf_and_private(client, user):
    _set_plan("pro", 10, 4900)
    _subscribe(client, "pro")
    inv = client.get("/api/billing/invoices").json()[0]
    assert inv["pdf_url"] == f"/api/billing/invoices/{inv['id']}/pdf"
    r = client.get(inv["pdf_url"])
    assert r.status_code == 200 and r.headers["content-type"] == "application/pdf" and r.content.startswith(b"%PDF")
    # another account cannot fetch it
    client.post("/api/auth/logout")
    from tests.conftest import register
    register(client, email="other@example.com")
    assert client.get(inv["pdf_url"]).status_code == 404
    assert client.get("/api/billing/invoices/nope/pdf").status_code == 404


def test_invoice_keeps_stripe_pdf_link_when_present(client, user):
    event = {"id": "evt_inv", "type": "invoice.paid", "data": {"object": {
        "id": "in_real_1", "customer": "cus_x", "currency": "eur", "total_excluding_tax": 1000, "total": 1190,
        "created": int(time.time()), "number": "R-1", "invoice_pdf": "https://pay.stripe.com/invoice/x/pdf"}}}
    with get_sessionmaker()() as s:
        s.query(User).one().stripe_customer_id = "cus_x"
        s.commit()
    post_event(client, event)
    assert client.get("/api/billing/invoices").json()[0]["pdf_url"] == "https://pay.stripe.com/invoice/x/pdf"


def _invoice_event(event_id="evt_inv2", inv_id="in_real_2", pdf=None):
    return {"id": event_id, "type": "invoice.paid", "data": {"object": {
        "id": inv_id, "customer": "cus_x", "currency": "eur", "total_excluding_tax": 1000, "total": 1190,
        "created": int(time.time()), "number": "R-2", "invoice_pdf": pdf}}}


def _link_customer():
    with get_sessionmaker()() as s:
        s.query(User).one().stripe_customer_id = "cus_x"
        s.commit()


def test_missing_invoice_pdf_link_is_fetched_from_stripe(client, user, monkeypatch):
    from app.integrations.stripe_client import FakeStripeGateway

    _link_customer()
    asked = []
    monkeypatch.setattr(FakeStripeGateway, "invoice_pdf_url",
                        lambda self, invoice_id: asked.append(invoice_id) or "https://pay.stripe.com/i/refetched.pdf")
    post_event(client, _invoice_event())  # the event carried no invoice_pdf
    assert client.get("/api/billing/invoices").json()[0]["pdf_url"] == "https://pay.stripe.com/i/refetched.pdf"
    assert asked == ["in_real_2"]  # asked once, at webhook time; the stored link is reused afterwards


def test_invoice_list_retries_the_pdf_link_later(client, user, monkeypatch):
    from app.integrations.stripe_client import FakeStripeGateway

    _link_customer()
    monkeypatch.setattr(FakeStripeGateway, "invoice_pdf_url", lambda self, invoice_id: None)
    post_event(client, _invoice_event())
    first = client.get("/api/billing/invoices").json()[0]["pdf_url"]
    assert first.endswith("/pdf") and first.startswith("/api/billing/invoices/")  # generated copy for now
    monkeypatch.setattr(FakeStripeGateway, "invoice_pdf_url", lambda self, invoice_id: "https://pay.stripe.com/i/late.pdf")
    assert client.get("/api/billing/invoices").json()[0]["pdf_url"] == "https://pay.stripe.com/i/late.pdf"


def test_stripe_error_while_fetching_pdf_link_does_not_break_anything(client, user, monkeypatch):
    from app.integrations.stripe_client import FakeStripeGateway

    def boom(self, invoice_id):
        raise RuntimeError("stripe down")

    _link_customer()
    monkeypatch.setattr(FakeStripeGateway, "invoice_pdf_url", boom)
    assert post_event(client, _invoice_event()).status_code == 200  # webhook still succeeds
    inv = client.get("/api/billing/invoices")
    assert inv.status_code == 200 and inv.json()[0]["pdf_url"].endswith("/pdf")


def test_cancel_at_period_end_and_resume(client, user, monkeypatch):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _subscribe(client, "pro")
    assert _change(client, "starter").json()["pending"] is not None
    r = client.post("/api/billing/cancel")
    assert r.status_code == 200, r.text
    # still fully usable until the period ends; a scheduled downgrade is dropped
    assert r.json()["cancel_at_period_end"] is True and r.json()["name"] == "pro" and r.json()["pending"] is None
    assert client.get("/api/auth/me").json()["plan"]["cancel_at_period_end"] is True
    assert client.post("/api/billing/cancel").status_code == 200  # idempotent
    r = client.post("/api/billing/resume")
    assert r.status_code == 200 and r.json()["cancel_at_period_end"] is False
    assert client.get("/api/auth/me").json()["plan"]["cancel_at_period_end"] is False


def test_choosing_a_plan_resumes_a_cancelled_subscription(client, user):
    _set_plan("starter", 2, 1900)
    _set_plan("pro", 10, 4900)
    _subscribe(client, "starter")
    client.post("/api/billing/cancel")
    r = _change(client, "pro")
    assert r.status_code == 200 and r.json()["name"] == "pro" and r.json()["cancel_at_period_end"] is False


def test_cancel_needs_a_subscription(client, user):
    r = client.post("/api/billing/cancel")
    assert r.status_code == 409 and r.json()["error"]["code"] == "no_active_subscription"
    assert client.post("/api/billing/resume").status_code == 409


def test_real_gateway_cancels_at_period_end_and_releases_schedule(monkeypatch):
    import stripe

    from app.config import Settings
    from app.integrations.stripe_client import RealStripeGateway

    calls = []
    monkeypatch.setattr(stripe.Subscription, "retrieve", lambda sid, **kw: {"schedule": "sub_sched_9"})
    monkeypatch.setattr(stripe.SubscriptionSchedule, "release", lambda sid, **kw: calls.append(("release", sid)))
    monkeypatch.setattr(stripe.Subscription, "modify", lambda sid, **kw: calls.append(("modify", sid, kw["cancel_at_period_end"])))
    gw = RealStripeGateway(Settings(stripe_secret_key="sk_test_x", _env_file=None))
    gw.set_cancel_at_period_end(subscription_id="sub_1", cancel=True)
    assert calls == [("release", "sub_sched_9"), ("modify", "sub_1", True)]


def test_purchase_needs_the_withdrawal_waiver_and_confirms_it(client, user, db, mailer):
    """Consumers: no payment without the consent that the right of withdrawal expires; the consent is stored with its
    wording and repeated in the order confirmation."""
    from app.models import Consent
    from app.services.consents import waiver_text

    e = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e['id']}/checkout")
    assert r.status_code == 422 and r.json()["error"]["code"] == "withdrawal_waiver_required"
    assert db.query(Consent).count() == 0
    r = client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.status_code == 200 and r.json()["url"]
    c = db.query(Consent).one()
    assert (c.kind, c.ref, c.email) == ("withdrawal_waiver", f"expose:{e['id']}", "anna@example.com")
    assert c.text == waiver_text("expose", "de") and "Widerrufsrecht verliere" in c.text
    mailer.outbox.clear()
    complete_checkout(client, r.json()["url"])
    mail = next(m for m in mailer.outbox if m["subject"].startswith("Ihre Bestellung"))
    assert "{" not in mail["subject"] and "{" not in mail["body"]  # every placeholder filled
    assert mail["to"] == "anna@example.com" and c.text in mail["body"] and "/de/legal/withdrawal" in mail["body"]


def test_subscription_needs_the_withdrawal_waiver(client, user, db):
    from app.models import Consent

    r = client.post("/api/billing/subscribe", json={"plan": "pro", "interval": "month"})
    assert r.status_code == 422 and r.json()["error"]["code"] == "withdrawal_waiver_required"
    r = client.post("/api/billing/subscribe", json={"plan": "pro", "interval": "month", "withdrawal_waiver": True})
    assert r.status_code == 200
    assert db.query(Consent).one().ref == "plan:pro/month"


def test_waiver_wording_matches_the_checkbox_in_the_web_app():
    """The stored proof must be the text the customer saw."""
    from pathlib import Path

    from app.services.consents import WAIVER

    web = Path(__file__).resolve().parents[2] / "web" / "messages"
    for lang in ("de", "en"):
        m = json.loads((web / f"{lang}.json").read_text())
        assert m["wizard"]["review"]["buy"]["waiver"] == WAIVER["expose"][lang]
        assert m["billing"]["waiver"] == WAIVER["plan"][lang]


def test_public_cancellation_ends_the_plan_and_confirms_at_once(client, user, db, mailer):
    """§ 312k BGB: cancel without signing in; the plan ends with the paid period, the sender gets a confirmation."""
    from app.models import Cancellation

    _subscribe(client, "pro")
    assert client.get("/api/auth/me").json()["plan"] is not None
    client.cookies.clear()  # the page works signed out
    mailer.outbox.clear()
    r = client.post("/api/cancellations", json={"name": "Anna Muster", "email": "Anna@Example.com", "contract": "Pro"})
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["ends_at"] is not None
    row = db.get(Cancellation, out["id"])
    assert (row.email, row.kind, row.contract) == ("anna@example.com", "ordinary", "Pro")
    confirm = next(m for m in mailer.outbox if m["to"] == "anna@example.com")
    assert "Kündigung" in confirm["subject"] and "Anna Muster" in confirm["body"] and row.id in confirm["body"]
    assert any(m["subject"].startswith("[Kündigung]") for m in mailer.outbox)
    sub = db.query(Subscription).one()
    db.refresh(sub)
    assert sub.cancel_at_period_end is True


def test_cancellation_without_an_account_is_still_confirmed_and_for_cause_needs_a_reason(client, mailer):
    r = client.post("/api/cancellations", json={"name": "Bob", "email": "bob@example.com", "kind": "extraordinary"})
    assert r.status_code == 422
    r = client.post("/api/cancellations", json={"name": "Bob", "email": "bob@example.com", "kind": "extraordinary",
                                               "reason": "Dienst nicht erreichbar", "locale": "en"})
    assert r.status_code == 200 and r.json()["ends_at"] is None
    mail = next(m for m in mailer.outbox if m["to"] == "bob@example.com")
    assert "no active plan" in mail["body"] and "Dienst nicht erreichbar" in mail["body"]


def test_purchase_proofs_are_deleted_after_the_retention_period(client, user, db):
    from app.models import Cancellation, Consent
    from app.services import cleanup

    client.post("/api/cancellations", json={"name": "Anna", "email": "anna@example.com"})
    e = create_expose(client, DE_FULL)
    client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True})
    old = utcnow() - timedelta(days=4 * 366)
    db.query(Consent).update({"created_at": old})
    db.commit()
    cleanup.purge_retained(db, utcnow())
    db.commit()
    assert db.query(Consent).count() == 0 and db.query(Cancellation).count() == 1  # the recent one stays
