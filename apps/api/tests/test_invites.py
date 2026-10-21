"""Invite links: creation, the ways to redeem one (link signed in, link before sign-up + confirmation, login, OAuth,
/auth/me, JSON), limits and expiry, and the complimentary plan they grant (billing interplay, expiry in the cleanup
job, account deletion, CLI)."""
import json
import re
import sys
from datetime import timedelta

import pytest

from app import cli
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import InviteLink, InviteRedemption, Subscription, User
from app.repositories import billing as billing_repo
from app.services import accounts, billing, invites
from app.services.billing import COMP_PREFIX, expire_comp_subscriptions
from app.services.cleanup import run_cleanup
from tests.conftest import complete_checkout, register, set_plan_quota

PASSWORD = "correct-horse-1"


def _invite(db, **kw) -> InviteLink:
    kw.setdefault("plan_name", "pro")
    return invites.create(db, **kw)


def _plan(client) -> dict | None:
    return client.get("/api/auth/me").json()["plan"]


def _telegram() -> list[str]:
    return get_integrations().notifier.outbox


def _user(db, email="anna@example.com") -> User:
    db.expire_all()
    return db.query(User).filter_by(email=email).one()


def _remember(client, code: str) -> None:
    """As if the link had been opened earlier in this browser (same domain the server sets and deletes it on)."""
    client.cookies.set(invites.COOKIE, code, domain="testserver.local", path="/")


def _expire_comp(db, user_id: str) -> None:
    sub = db.query(Subscription).filter(Subscription.user_id == user_id,
                                        Subscription.stripe_subscription_id.like(f"{COMP_PREFIX}%")).one()
    sub.current_period_end = utcnow() - timedelta(minutes=1)
    db.commit()


# ---- creation -------------------------------------------------------------------------------------------
def test_create_validates_input_and_every_invite_expires(db):
    link = _invite(db, duration_days=14, valid_days=7, max_redemptions=3, note="  Spring promo  ")
    assert re.fullmatch(r"[A-Z2-9]{10}", link.code)
    assert timedelta(days=6, hours=23) < link.expires_at - utcnow() <= timedelta(days=7)
    assert (link.duration_days, link.max_redemptions, link.note) == (14, 3, "Spring promo")
    assert invites.link_url(link.code) == f"http://localhost:3000/?invite={link.code}"  # forwarded by the web app
    assert invites.status(link) == "active"
    for bad in ({"valid_days": 0}, {"valid_days": 366}, {"duration_days": 0}, {"max_redemptions": 0}):
        with pytest.raises(ApiError) as exc:
            _invite(db, **bad)
        assert exc.value.status == 422
    with pytest.raises(ApiError) as exc:
        _invite(db, plan_name="gold")
    assert exc.value.code == "plan_not_found"


# ---- redeeming through the JSON endpoint ------------------------------------------------------------------
def test_redeem_grants_a_complimentary_plan_and_tells_telegram(client, db):
    set_plan_quota("pro", 5)
    register(client)
    link = _invite(db, duration_days=30, note="VIP Maier & Co")
    r = client.post("/api/invite/redeem", json={"code": link.code.lower()})  # case does not matter
    assert r.status_code == 200, r.text
    plan = r.json()["plan"]
    assert plan["name"] == "pro" and plan["complimentary"] is True and plan["cancel_at_period_end"] is True
    assert plan["quota_total"] == 5 and plan["quota_used"] == 0
    assert billing.quota_available(db, _user(db).id)
    msg = next(m for m in _telegram() if "invite used" in m.lower())
    assert msg.startswith("🎟️ Single-use invite used\nPro free for 30 days")
    # the chat is outside the EU: nothing that points at the person (a single-use code was made for one person)
    assert link.code not in msg and "Maier" not in msg and "anna@example.com" not in msg
    db.refresh(link)
    assert link.redeemed_count == 1 and invites.status(link) == "used_up"


def test_single_use_and_at_most_once_per_account(client, db):
    single = _invite(db, max_redemptions=1)
    register(client, "a@example.com")
    assert client.post("/api/invite/redeem", json={"code": single.code}).status_code == 200
    client.post("/api/auth/logout")
    register(client, "b@example.com")
    r = client.post("/api/invite/redeem", json={"code": single.code})
    assert r.status_code == 409 and r.json()["error"]["code"] == "invite_used_up"

    multi = _invite(db, max_redemptions=5)
    assert client.post("/api/invite/redeem", json={"code": multi.code}).status_code == 200
    _expire_comp(db, _user(db, "b@example.com").id)
    expire_comp_subscriptions(db)
    db.commit()
    r = client.post("/api/invite/redeem", json={"code": multi.code})  # the free period is over, same invite again
    assert r.status_code == 409 and r.json()["error"]["code"] == "invite_already_redeemed"


def test_expired_unknown_and_unconfirmed(client, db):
    link = _invite(db)
    link.expires_at = utcnow() - timedelta(minutes=1)
    db.commit()
    register(client)
    r = client.post("/api/invite/redeem", json={"code": link.code})
    assert r.status_code == 410 and r.json()["error"]["code"] == "invite_expired"
    r = client.post("/api/invite/redeem", json={"code": "NOPE234567"})
    assert r.status_code == 404 and r.json()["error"]["code"] == "invite_not_found"
    client.post("/api/auth/logout")
    register(client, "new@example.com", verify=False)
    r = client.post("/api/invite/redeem", json={"code": _invite(db).code})
    assert r.status_code == 403 and r.json()["error"]["code"] == "email_not_verified"


# ---- the shareable link ------------------------------------------------------------------------------------
def test_opening_the_link_signed_in_redeems_at_once(client, db):
    register(client)
    link = _invite(db)
    r = client.get(f"/api/invite/{link.code}", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/de/account/billing?invite_status=redeemed")
    assert _plan(client)["complimentary"] is True
    r = client.get(f"/api/invite/{link.code}", follow_redirects=False)  # single use: gone now
    assert r.status_code == 302 and "invite_error=invite_used_up" in r.headers["location"]


def test_invalid_or_expired_link_redirects_with_a_reason_and_sets_no_cookie(client, db):
    r = client.get("/api/invite/NOTACODE23", follow_redirects=False)
    assert r.status_code == 302 and r.headers["location"].endswith("/de?invite_error=invite_not_found")
    link = _invite(db)
    link.expires_at = utcnow() - timedelta(seconds=1)
    db.commit()
    r = client.get(f"/api/invite/{link.code}", follow_redirects=False)
    assert "invite_error=invite_expired" in r.headers["location"]
    assert invites.COOKIE not in client.cookies


def test_link_opened_before_sign_up_is_redeemed_once_the_address_is_confirmed(client, db):
    link = _invite(db, plan_name="ultra", note="newsletter")
    r = client.get(f"/api/invite/{link.code}?lang=en", follow_redirects=False)  # opened as /en?invite=…
    assert r.status_code == 302 and r.headers["location"].endswith("/en/register?invite_status=pending")
    # back on the web app the redirects never carry `invite=` (the web app would forward that to the API again)
    assert "invite=" not in r.headers["location"].replace("invite_status=", "")
    assert client.cookies.get(invites.COOKIE) == link.code
    register(client, "late@example.com", verify=False)
    assert _plan(client) is None  # not before the confirmation
    user = _user(db, "late@example.com")
    token = accounts._verify_serializer().dumps({"uid": user.id, "email": user.email})
    assert client.post("/api/auth/verify-email", json={"token": token}).status_code == 204
    assert invites.COOKIE not in client.cookies
    plan = _plan(client)
    assert plan["name"] == "ultra" and plan["complimentary"] is True
    assert any(m.startswith("🎟️ Single-use invite used\nUltra free") for m in _telegram())


def test_label_and_address_reach_telegram_only_when_opted_in(client, db, monkeypatch):
    monkeypatch.setenv("TELEGRAM_SHOW_EMAIL", "true")
    from app.config import get_settings

    get_settings.cache_clear()
    register(client)
    client.post("/api/invite/redeem", json={"code": _invite(db, note="newsletter").code})
    msg = next(m for m in _telegram() if "invite used" in m.lower())
    # opted in to identifying details: label, address and the single-use code
    assert "Single-use invite used „newsletter“" in msg and "anna@example.com" in msg and "(code " in msg


def test_a_shared_invite_shows_its_use_count_but_not_its_code(client, db, monkeypatch):
    link = _invite(db, max_redemptions=100)
    register(client)
    client.post("/api/invite/redeem", json={"code": link.code})
    assert "🎟️ Invite link used\nPro free for 30 days (use 1/100)" in _telegram()
    unlimited = _invite(db, max_redemptions=None)
    client.post("/api/auth/logout")
    register(client, "b@example.com")
    client.post("/api/invite/redeem", json={"code": unlimited.code})
    assert "🎟️ Invite link used\nPro free for 30 days (use 1)" in _telegram()
    assert not any(link.code in m or unlimited.code in m for m in _telegram())

    monkeypatch.setenv("TELEGRAM_SHOW_EMAIL", "true")  # opted in to identifying details: the code too
    from app.config import get_settings

    get_settings.cache_clear()
    client.post("/api/auth/logout")
    register(client, "c@example.com")
    client.post("/api/invite/redeem", json={"code": link.code})
    assert any(f"Pro free for 30 days (code {link.code}, use 2/100)" in m for m in _telegram())


def test_the_link_keeps_its_language_whatever_the_browser_or_account_says(client, db):
    def lands(path, **kw) -> str:
        loc = client.get(path, follow_redirects=False, **kw).headers["location"]
        return loc.split("localhost:3000", 1)[1]

    link = _invite(db, max_redemptions=5)
    english_browser = {"headers": {"accept-language": "en-US,en;q=0.9"}}
    # signed out: /?invite=… is German like "/" itself, even in an English browser; /en?invite=… is English
    assert lands(f"/api/invite/{link.code}", **english_browser) == "/de/register?invite_status=pending"
    assert lands(f"/api/invite/{link.code}?lang=en") == "/en/register?invite_status=pending"
    assert lands(f"/api/invite/{link.code}?lang=fr") == "/de/register?invite_status=pending"  # no such site
    assert lands("/api/invite/NOPE234567?lang=en") == "/en?invite_error=invite_not_found"
    # signed in with an English account: the link's language still decides
    register(client, "eng@example.com", locale="en")
    assert lands(f"/api/invite/{link.code}", **english_browser) == "/de/account/billing?invite_status=redeemed"


def test_link_opened_signed_out_is_redeemed_at_login(client, db):
    register(client)
    client.post("/api/auth/logout")
    link = _invite(db)
    client.get(f"/api/invite/{link.code}", follow_redirects=False)
    r = client.post("/api/auth/login", json={"email": "anna@example.com", "password": PASSWORD})
    assert r.status_code == 200 and r.json()["plan"]["complimentary"] is True
    assert invites.COOKIE not in client.cookies


def test_remembered_invite_is_picked_up_by_auth_me(client, db):
    register(client)
    link = _invite(db)
    _remember(client, link.code)
    assert _plan(client)["complimentary"] is True
    assert invites.COOKIE not in client.cookies


def test_a_dead_remembered_code_is_dropped_without_breaking_sign_in(client, db):
    register(client)
    _remember(client, "NOPE234567")
    r = client.get("/api/auth/me")
    assert r.status_code == 200 and r.json()["plan"] is None
    assert invites.COOKIE not in client.cookies


def test_oauth_sign_up_redeems_a_remembered_invite(client, db):
    link = _invite(db)
    client.get(f"/api/invite/{link.code}", follow_redirects=False)
    r = client.get("/api/auth/google/callback?mock=1", follow_redirects=False)  # the mock Google sign-in
    assert r.status_code == 302
    assert invites.COOKIE not in client.cookies
    assert _plan(client)["complimentary"] is True


# ---- the complimentary plan and billing ---------------------------------------------------------------------
def test_comp_cannot_be_changed_or_cancelled(client, db):
    register(client)
    client.post("/api/invite/redeem", json={"code": _invite(db).code})
    r = client.post("/api/billing/change-plan", json={"plan": "ultra", "interval": "month"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "complimentary_plan"
    r = client.post("/api/billing/cancel")
    assert r.status_code == 409 and r.json()["error"]["code"] == "complimentary_plan"


def test_a_paid_subscription_replaces_a_comp_and_blocks_redeeming(client, db):
    register(client)
    client.post("/api/invite/redeem", json={"code": _invite(db).code})
    r = client.post("/api/billing/subscribe", json={"plan": "ultra", "interval": "month", "withdrawal_waiver": True})
    assert r.status_code == 200, r.text  # a complimentary plan does not block buying one
    complete_checkout(client, r.json()["url"])
    plan = _plan(client)
    assert plan["name"] == "ultra" and plan["complimentary"] is False
    uid = _user(db).id
    assert not db.query(Subscription).filter(Subscription.user_id == uid,
                                             Subscription.stripe_subscription_id.like(f"{COMP_PREFIX}%")).count()
    r = client.post("/api/invite/redeem", json={"code": _invite(db).code})
    assert r.status_code == 409 and r.json()["error"]["code"] == "already_subscribed"


def test_cleanup_ends_a_comp_without_treating_the_account_as_a_former_subscriber(client, db):
    register(client)
    client.post("/api/invite/redeem", json={"code": _invite(db).code})
    uid = _user(db).id
    _expire_comp(db, uid)
    report = run_cleanup(db)
    assert report.comps_expired == 1 and report.deleted == []
    assert db.query(Subscription).filter_by(user_id=uid).count() == 0  # a free account again
    assert db.get(User, uid) is not None and _plan(client) is None


def test_a_former_paying_customer_gets_a_fresh_grace_period_after_the_comp(client, db):
    register(client)
    user = _user(db)
    pro = billing_repo.get_plan_by_name(db, "pro")
    db.add(Subscription(user_id=user.id, stripe_subscription_id="sub_old", plan_id=pro.id, status="canceled",
                        current_period_start=utcnow() - timedelta(days=60),
                        current_period_end=utcnow() - timedelta(days=20), ended_at=utcnow() - timedelta(days=20)))
    db.commit()
    assert client.post("/api/invite/redeem", json={"code": _invite(db).code}).status_code == 200
    _expire_comp(db, user.id)
    assert expire_comp_subscriptions(db) == 1
    db.commit()
    comp = db.query(Subscription).filter(Subscription.user_id == user.id,
                                         Subscription.stripe_subscription_id.like(f"{COMP_PREFIX}%")).one()
    assert comp.status == "canceled" and comp.ended_at == comp.current_period_end
    assert billing_repo.latest_subscription(db, user.id).id == comp.id  # the grace period counts from here


def test_the_data_export_lists_redeemed_invites(client, db):
    register(client)
    link = _invite(db, duration_days=21)
    client.post("/api/invite/redeem", json={"code": link.code})
    data = client.get("/api/account/export").json()
    assert [(r["code"], r["plan"], r["free_days"]) for r in data["invite_redemptions"]] == [(link.code, "pro", 21)]
    assert any(s["stripe_subscription_id"].startswith(COMP_PREFIX) for s in data["subscriptions"])


def test_an_account_on_a_comp_can_delete_itself(client, db):
    register(client)
    link = _invite(db)
    client.post("/api/invite/redeem", json={"code": link.code})
    uid = _user(db).id
    assert client.delete("/api/account").status_code == 204
    db.expire_all()
    assert db.get(User, uid) is None and db.query(InviteRedemption).count() == 0
    assert db.get(InviteLink, link.id) is not None  # the invite itself stays


# ---- CLI -----------------------------------------------------------------------------------------------------
def _cli(monkeypatch, capsys, *args):
    monkeypatch.setattr(sys, "argv", ["app.cli", *args])
    cli.main()
    return json.loads(capsys.readouterr().out)


def test_cli_chosen_code(monkeypatch, capsys, client, db):
    out = _cli(monkeypatch, capsys, "create-invite", "--code", "free1monthpro", "--plan", "pro", "--days", "30",
               "--max-uses", "100")
    assert (out["code"], out["plan"], out["duration_days"], out["max_uses"]) == ("FREE1MONTHPRO", "pro", 30, 100)
    register(client)
    r = client.get("/api/invite/free1monthpro", follow_redirects=False)  # the link works in any case
    assert r.headers["location"].endswith("?invite_status=redeemed") and _plan(client)["complimentary"] is True
    for code, reason in (("FREE1MONTHPRO", "invite_code_taken"), ("x-1", "validation_error")):
        monkeypatch.setattr(sys, "argv", ["app.cli", "create-invite", "--plan", "pro", "--code", code])
        with pytest.raises(SystemExit, match=reason):
            cli.main()


def test_cli_create_list_delete(monkeypatch, capsys):
    out = _cli(monkeypatch, capsys, "create-invite", "--plan", "starter", "--days", "14", "--expires-days", "10",
               "--max-uses", "0", "--note", "Launch")
    assert out["plan"] == "starter" and out["duration_days"] == 14 and out["max_uses"] is None
    assert out["status"] == "active" and out["created_by"] == "cli" and out["url"].endswith(f"/?invite={out['code']}")
    assert [i["code"] for i in _cli(monkeypatch, capsys, "list-invites")] == [out["code"]]
    assert _cli(monkeypatch, capsys, "delete-invite", out["code"].lower()) == {"deleted": out["code"]}
    assert _cli(monkeypatch, capsys, "list-invites") == []
    monkeypatch.setattr(sys, "argv", ["app.cli", "delete-invite", "NOPE234567"])
    with pytest.raises(SystemExit):
        cli.main()
