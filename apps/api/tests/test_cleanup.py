from datetime import timedelta

from app.db import utcnow
from app.integrations.registry import get_integrations
from app.models import AccountReminder, Expose, Invoice, Plan, Subscription, User
from app.services.billing import add_months
from app.services.cleanup import run_cleanup
from tests.conftest import DE_FULL, create_expose, register


def _user(db, email="old@example.com", last_login_days=None, created_days=400):
    now = utcnow()
    u = User(email=email, locale="en", region="DE", created_at=now - timedelta(days=created_days),
             last_login_at=None if last_login_days is None else now - timedelta(days=last_login_days))
    db.add(u)
    db.commit()
    return u


def test_inactive_user_warning_then_deletion_no_duplicates(db, mailer):
    now = utcnow()
    _user(db, last_login_days=190)  # > 6 months
    fresh = _user(db, "fresh@example.com", last_login_days=100)

    r1 = run_cleanup(db, now)
    assert r1.mails == [("inactivity_warning", "old@example.com")] and r1.deleted == []
    assert len(mailer.outbox) == 1 and "deleted" in mailer.outbox[0]["body"]

    # same day and the following weeks: no duplicate mail, no deletion
    run_cleanup(db, now)
    run_cleanup(db, now + timedelta(days=29))
    assert len(mailer.outbox) == 1
    assert db.query(User).count() == 2

    r2 = run_cleanup(db, now + timedelta(days=31))
    assert r2.deleted == ["old@example.com"]
    assert db.query(User).filter_by(email="old@example.com").count() == 0
    assert db.query(User).filter_by(email=fresh.email).count() == 1


def test_login_after_warning_cancels_deletion(db, mailer):
    now = utcnow()
    u = _user(db, last_login_days=190)
    run_cleanup(db, now)
    assert len(mailer.outbox) == 1
    u.last_login_at = now + timedelta(days=5)  # user logs in within the grace period
    db.commit()
    r = run_cleanup(db, now + timedelta(days=40))
    assert r.deleted == [] and db.query(User).count() == 1
    # a *new* inactivity period starts from the new login: warning after 6 months again, once
    r = run_cleanup(db, add_months(u.last_login_at, 6) + timedelta(days=1))
    assert len(r.mails) == 1 and len(mailer.outbox) == 2
    run_cleanup(db, add_months(u.last_login_at, 6) + timedelta(days=2))
    assert len(mailer.outbox) == 2


def test_never_logged_in_user_counts_from_creation(db, mailer):
    _user(db, "never@example.com", last_login_days=None, created_days=200)
    assert run_cleanup(db, utcnow()).mails == [("inactivity_warning", "never@example.com")]


def _sub(db, user, status, ended_days_ago=None):
    plan = db.query(Plan).filter_by(name="starter").one()
    now = utcnow()
    ended = None if ended_days_ago is None else now - timedelta(days=ended_days_ago)
    s = Subscription(user_id=user.id, stripe_subscription_id=f"sub_{user.email}", plan_id=plan.id, status=status,
                     current_period_start=now - timedelta(days=60), current_period_end=ended or now + timedelta(days=20),
                     ended_at=ended)
    db.add(s)
    db.commit()
    return s


def test_active_subscriber_is_never_cleaned_up(db, mailer):
    u = _user(db, "sub@example.com", last_login_days=400)  # inactive for >6 months but subscribed
    _sub(db, u, "active")
    r = run_cleanup(db, utcnow())
    assert r.mails == [] and r.deleted == []


def test_subscriber_schedule_after_subscription_end(db, mailer):
    u = _user(db, "ex@example.com", last_login_days=1)
    _sub(db, u, "canceled", ended_days_ago=0)
    now = utcnow()

    r = run_cleanup(db, now + timedelta(hours=1))
    assert r.mails == [("subscription_ended", "ex@example.com")]
    run_cleanup(db, now + timedelta(days=10))
    assert len(mailer.outbox) == 1  # no duplicate

    r = run_cleanup(db, now + timedelta(days=24))  # 7 days before deletion (GRACE_DAYS=30)
    assert r.mails == [("subscription_deletion", "ex@example.com")]
    run_cleanup(db, now + timedelta(days=25))
    assert len(mailer.outbox) == 2

    assert run_cleanup(db, now + timedelta(days=29)).deleted == []
    assert run_cleanup(db, now + timedelta(days=31)).deleted == ["ex@example.com"]
    assert db.query(User).count() == 0


def test_resubscribing_cancels_pending_deletion(db, mailer):
    u = _user(db, "back@example.com", last_login_days=1)
    old = _sub(db, u, "canceled", ended_days_ago=20)
    run_cleanup(db, utcnow())
    assert len(mailer.outbox) == 1
    # reactivation: a new active subscription row
    new = Subscription(user_id=u.id, stripe_subscription_id="sub_new", plan_id=old.plan_id, status="active",
                       current_period_start=utcnow(), current_period_end=utcnow() + timedelta(days=30))
    db.add(new)
    db.commit()
    r = run_cleanup(db, utcnow() + timedelta(days=40))
    assert r.deleted == [] and db.query(User).count() == 1


def test_deletion_removes_data_files_but_keeps_invoices(client, db):
    u = register(client)
    e = create_expose(client, DE_FULL)
    from tests.conftest import make_png

    assert client.put(f"/api/exposes/{e['id']}/cv/photo", files={"file": ("a.png", make_png(), "image/png")}).status_code == 200
    storage = get_integrations().storage
    key = db.query(Expose).one().files[0].storage_key
    assert storage.exists(key)
    db.add(Invoice(user_id=u["id"], stripe_invoice_id="in_1", amount_net=3000, tax=570, amount_gross=3570))
    db.commit()
    user = db.get(User, u["id"])
    user.last_login_at = utcnow() - timedelta(days=300)
    db.commit()
    now = utcnow()
    run_cleanup(db, now)
    r = run_cleanup(db, now + timedelta(days=31))
    assert r.deleted == ["anna@example.com"]
    assert db.query(Expose).count() == 0 and not storage.exists(key)
    assert db.query(AccountReminder).count() == 0
    inv = db.query(Invoice).one()
    assert inv.user_id is None and inv.amount_gross == 3570


def test_delete_account_endpoint(client):
    register(client)
    create_expose(client, DE_FULL)
    assert client.delete("/api/account").status_code == 204
    assert client.get("/api/auth/me").status_code == 401
