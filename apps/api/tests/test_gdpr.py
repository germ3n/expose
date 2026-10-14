"""Data protection behaviour: minimisation before AI calls, storage limitation, erasure at Stripe, no raw addresses."""
from datetime import timedelta

from app.db import utcnow
from app.integrations.registry import get_integrations
from app.models import Invoice, Order, RateLimitCounter, SupportMessage, User
from app.services import cleanup
from tests.conftest import register


def test_rate_limit_counters_hold_no_client_address(client, db):
    client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "x"})
    client.post("/api/support", json={"email": "a@example.com", "message": "Hallo, eine Frage dazu."})
    keys = [k for (k,) in db.query(RateLimitCounter.key)]
    assert keys and not any("testclient" in k or "127.0.0.1" in k for k in keys)


def test_account_deletion_removes_stripe_customer_and_support_messages(client, db):
    register(client)
    user = db.query(User).one()
    user.stripe_customer_id = "cus_1"
    db.add(SupportMessage(user_id=user.id, email=user.email, message="Hallo"))
    db.commit()
    assert client.delete("/api/account").status_code == 204
    assert get_integrations().stripe.deleted_customers == ["cus_1"]
    assert db.query(SupportMessage).count() == 0 and db.query(User).count() == 0


def test_retention_purge(db):
    now = utcnow()
    old = now - timedelta(days=366 * 10 + 30)
    db.add_all([
        SupportMessage(email="a@example.com", message="alt", created_at=now - timedelta(days=400)),
        SupportMessage(email="b@example.com", message="neu", created_at=now - timedelta(days=10)),
        Invoice(user_id=None, stripe_invoice_id="in_old", issued_at=old),
        Invoice(user_id=None, stripe_invoice_id="in_new", issued_at=now - timedelta(days=400)),
        Order(user_id=None, stripe_session_id="cs_old", amount=3000, created_at=old),
    ])
    db.commit()
    cleanup.run_cleanup(db)
    assert [m.message for m in db.query(SupportMessage)] == ["neu"]
    assert [i.stripe_invoice_id for i in db.query(Invoice)] == ["in_new"]
    assert db.query(Order).count() == 0
