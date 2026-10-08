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


def test_preview_always_has_watermark(client, user):
    e = create_expose(client, DE_FULL)
    for url in (f"/api/exposes/{e['id']}/preview", f"/api/exposes/{e['id']}/preview?watermark=false",
                f"/api/exposes/{e['id']}/preview?watermark=0&token=x"):
        r = client.get(url)
        assert r.status_code == 200 and r.json()["watermark"] is True
    # also after purchase
    complete_checkout(client, client.post(f"/api/exposes/{e['id']}/checkout").json()["url"])
    assert client.get(f"/api/exposes/{e['id']}/preview").json()["watermark"] is True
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
    r = client.post(f"/api/exposes/{e['id']}/checkout")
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
    r = client.post(f"/api/exposes/{e['id']}/checkout")
    assert r.json() == {"url": Sess.url, "paid_with_plan": False}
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
    r = client.post(f"/api/exposes/{e1['id']}/checkout")
    assert r.json() == {"url": None, "paid_with_plan": True}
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
    r = client.post(f"/api/exposes/{e3['id']}/checkout")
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
    r = client.post("/api/billing/subscribe", json={"plan": "pro", "interval": "year"})
    assert r.status_code == 200
    complete_checkout(client, r.json()["url"])
    me = client.get("/api/auth/me").json()
    assert me["plan"]["name"] == "pro" and me["plan"]["interval"] == "year"
    assert client.post("/api/billing/subscribe", json={"plan": "pro", "interval": "year"}).status_code == 409
    # invoice from a one-time purchase appears in the list with tax
    e = create_expose(client, DE_FULL)
    set_plan_quota("pro", 0)
    complete_checkout(client, client.post(f"/api/exposes/{e['id']}/checkout").json()["url"])
    inv = client.get("/api/billing/invoices").json()
    assert len(inv) == 1 and inv[0]["amount_net"] == 3000 and inv[0]["tax"] == 570 and inv[0]["amount_gross"] == 3570
    assert client.post("/api/billing/portal").status_code == 200
