"""Data protection behaviour: minimisation before AI calls, storage limitation, erasure at Stripe, no raw addresses."""
from datetime import timedelta

from app.db import utcnow
from app.integrations.registry import get_integrations
from app.models import Invoice, Order, RateLimitCounter, SupportMessage, User
from app.services import cleanup
from app.services.redact import redact
from tests.conftest import register


def test_redact_removes_contact_and_bank_details_but_keeps_facts():
    text = ("Kaufpreis 450.000 EUR, Wohnfläche 92,5 m², Baujahr 1998, frei ab 01.03.2025 oder 01/03/2025, "
            "Energie 85,4 kWh, PLZ 10115 Berlin, Objekt-Nr. 2024-0815.\n"
            "Eigentümer: max.mustermann@example.com, Tel. +49 30 1234567, mobil 0171 / 123 45 67, (030) 987654-3.\n"
            "IBAN DE89 3704 0044 0532 0130 00")
    out = redact(text)
    for kept in ("450.000", "92,5", "1998", "01.03.2025", "01/03/2025", "85,4", "10115", "2024-0815"):
        assert kept in out, kept
    for gone in ("max.mustermann", "1234567", "123 45 67", "987654", "3704 0044"):
        assert gone not in out, gone
    assert out.count("[phone]") == 3 and "[e-mail]" in out and "[iban]" in out


def test_extraction_sends_redacted_text(client, user, monkeypatch):
    from tests.conftest import create_expose

    seen = {}
    ai = get_integrations().ai
    real = ai.extract
    monkeypatch.setattr(ai, "extract", lambda **kw: seen.update(kw) or real(**kw))
    import fitz

    doc = fitz.open()
    doc.new_page().insert_text((72, 72), "3-Zimmer-Wohnung Berlin, 92,5 m2, Kaufpreis 450.000 EUR. Kontakt owner@example.com")
    eid = create_expose(client)["id"]
    r = client.post(f"/api/exposes/{eid}/source-pdf", files={"file": ("a.pdf", doc.tobytes(), "application/pdf")})
    assert client.get(f"/api/jobs/{r.json()['job_id']}").json()["status"] == "done"
    assert "owner@example.com" not in seen["text"] and "450.000" in seen["text"]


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
