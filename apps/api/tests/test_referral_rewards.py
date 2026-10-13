"""Referral rewards: free exposés for inviter and invitee once the invited account has a confirmed address."""
import pytest

from app.config import get_settings
from app.models import User
from app.services import accounts, affiliate, billing

BODY = {"password": "correct-horse-1", "locale": "de", "region": "DE"}


@pytest.fixture
def rewards(monkeypatch):
    monkeypatch.setenv("REFERRAL_FREE_EXPOSES_INVITER", "2")
    monkeypatch.setenv("REFERRAL_FREE_EXPOSES_INVITEE", "1")
    monkeypatch.setenv("REFERRAL_MAX_REWARDED_SIGNUPS", "2")
    monkeypatch.setenv("FREE_EXPOSES_PER_USER", "1")
    get_settings.cache_clear()
    yield
    for k in ("REFERRAL_FREE_EXPOSES_INVITER", "REFERRAL_FREE_EXPOSES_INVITEE", "REFERRAL_MAX_REWARDED_SIGNUPS"):
        monkeypatch.delenv(k)
    get_settings.cache_clear()


def _signup(client, db, email, code=None, verify=True):
    client.cookies.clear()
    r = client.post("/api/auth/register", json={**BODY, "email": email, **({"ref": code} if code else {})})
    assert r.status_code == 201, r.text
    user = db.query(User).filter_by(email=email).one()
    if verify:
        accounts.verify_email(db, accounts._verify_serializer().dumps({"uid": user.id, "email": user.email}))
    db.expire_all()
    return db.query(User).filter_by(email=email).one()


def test_both_sides_get_free_exposes_after_confirmation(client, db, rewards):
    inviter = _signup(client, db, "inviter@example.com")
    code = affiliate.create_code(db, inviter).code
    invitee = _signup(client, db, "new@example.com", code, verify=False)
    assert invitee.free_exposes_bonus == 0 and billing.free_remaining(db, inviter.id) == 1  # nothing before confirmation

    accounts.verify_email(db, accounts._verify_serializer().dumps({"uid": invitee.id, "email": invitee.email}))
    db.expire_all()
    assert billing.free_remaining(db, invitee.id) == 2  # 1 standard + 1 reward
    assert billing.free_remaining(db, inviter.id) == 3  # 1 standard + 2 reward
    # confirming again changes nothing
    accounts.verify_email(db, accounts._verify_serializer().dumps({"uid": invitee.id, "email": invitee.email}))
    db.expire_all()
    assert billing.free_remaining(db, inviter.id) == 3

    out = affiliate.to_out(db, db.get(User, inviter.id))
    assert (out.reward_inviter, out.reward_invitee, out.reward_cap, out.rewarded_signups) == (2, 1, 2, 1)


def test_inviter_reward_stops_at_the_cap_but_invitees_still_get_theirs(client, db, rewards):
    inviter = _signup(client, db, "inviter@example.com")
    code = affiliate.create_code(db, inviter).code
    for i in range(3):
        invitee = _signup(client, db, f"new{i}@example.com", code)
        assert invitee.free_exposes_bonus == 1
    db.expire_all()
    assert db.get(User, inviter.id).free_exposes_bonus == 4  # two rewarded sign-ups of 2 each, the third is over the cap
    assert affiliate.to_out(db, db.get(User, inviter.id)).rewarded_signups == 2


def test_no_reward_without_a_referral_or_when_switched_off(client, db):
    user = _signup(client, db, "plain@example.com")
    assert user.free_exposes_bonus == 0 and user.referral_rewarded_at is None


def test_payment_mode_rewards_only_once_the_invited_account_pays(client, db, rewards, monkeypatch):
    monkeypatch.setenv("REFERRAL_REWARD_AFTER", "payment")
    get_settings.cache_clear()
    try:
        inviter = _signup(client, db, "inviter@example.com")
        code = affiliate.create_code(db, inviter).code
        invitee = _signup(client, db, "new@example.com", code)  # confirmed, but has not paid
        assert invitee.free_exposes_bonus == 0 and db.get(User, inviter.id).free_exposes_bonus == 0
        assert affiliate.to_out(db, db.get(User, inviter.id)).reward_after == "payment"

        invitee.stripe_customer_id = "cus_new"
        db.commit()
        invoice = {"id": "in_1", "customer": "cus_new", "currency": "eur", "total": 3570, "total_excluding_tax": 3000,
                   "billing_reason": "manual", "invoice_pdf": "https://example.com/i.pdf"}
        billing.apply_event(db, {"id": "evt_1", "type": "invoice.paid", "data": {"object": invoice}})
        db.expire_all()
        assert db.get(User, invitee.id).free_exposes_bonus == 1 and db.get(User, inviter.id).free_exposes_bonus == 2
        # further payments do not reward again
        billing.apply_event(db, {"id": "evt_2", "type": "invoice.paid", "data": {"object": {**invoice, "id": "in_2"}}})
        db.expire_all()
        assert db.get(User, inviter.id).free_exposes_bonus == 2
    finally:
        monkeypatch.delenv("REFERRAL_REWARD_AFTER")
        get_settings.cache_clear()
