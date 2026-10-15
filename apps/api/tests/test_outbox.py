"""Mail outbox: failed mails are queued instead of lost, retried with pauses, given up after a day, purged later."""
import logging
from datetime import timedelta

from sqlalchemy import select

from app.db import utcnow
from app.models import OutboxMail
from app.services import outbox
from app.services.cleanup import purge_retained


class Flaky:
    """Inner mailer that fails while `down` is set."""

    def __init__(self):
        self.down, self.sent = True, []

    def send(self, to, subject, body, reply_to=None, expires_at=None):
        if self.down:
            raise ConnectionError("smtp down")
        self.sent.append(to)


def _rows(db):
    db.expire_all()
    return db.scalars(select(OutboxMail)).all()


def test_a_failed_mail_is_queued_not_raised(db, mailer, monkeypatch, caplog):
    monkeypatch.setattr(outbox.log, "disabled", False)  # alembic's fileConfig (test_migrations) disables it
    flaky = Flaky()
    monkeypatch.setattr(mailer, "inner", flaky)
    with caplog.at_level(logging.ERROR):
        mailer.send("anna@example.com", "Hallo", "Text", reply_to="support@example.com")
    [m] = _rows(db)
    assert (m.to, m.subject, m.reply_to, m.status, m.attempts) == ("anna@example.com", "Hallo", "support@example.com",
                                                                     "pending", 1)
    assert m.last_error == "ConnectionError: smtp down"
    assert "mail failed, queued for retry" in caplog.text and "anna@" not in caplog.text  # alert line, no address


def test_retry_waits_backs_off_and_sends(db, mailer, monkeypatch):
    flaky = Flaky()
    monkeypatch.setattr(mailer, "inner", flaky)
    mailer.send("anna@example.com", "Hallo", "Text")
    now = utcnow()
    assert outbox.retry_pending(db, now).sent == 0  # not due yet (first pause: 10 minutes)
    r = outbox.retry_pending(db, now + timedelta(minutes=11))
    assert (r.sent, r.retry_later) == (0, 1)
    [m] = _rows(db)
    assert m.attempts == 2 and m.next_attempt_at > now + timedelta(minutes=40)  # second pause: 30 minutes
    flaky.down = False
    r = outbox.retry_pending(db, now + timedelta(hours=1))
    assert r.sent == 1 and flaky.sent == ["anna@example.com"]
    assert _rows(db) == []  # deleted once sent


def test_gives_up_after_a_day(db, mailer, monkeypatch, caplog):
    monkeypatch.setattr(outbox.log, "disabled", False)  # alembic's fileConfig (test_migrations) disables it
    monkeypatch.setattr(mailer, "inner", Flaky())
    mailer.send("anna@example.com", "Hallo", "Text")
    with caplog.at_level(logging.ERROR):
        r = outbox.retry_pending(db, utcnow() + timedelta(hours=25))
    assert r.failed == 1
    [m] = _rows(db)
    assert m.status == "failed"
    assert "mail permanently failed" in caplog.text
    assert outbox.retry_pending(db, utcnow() + timedelta(hours=48)).failed == 0  # not tried again


def test_a_mail_with_a_dead_link_is_dropped(db, mailer, monkeypatch):
    flaky = Flaky()
    monkeypatch.setattr(mailer, "inner", flaky)
    mailer.send("anna@example.com", "Passwort", "Link", expires_at=utcnow() + timedelta(minutes=5))
    flaky.down = False
    r = outbox.retry_pending(db, utcnow() + timedelta(minutes=11))
    assert (r.expired, r.sent) == (1, 0) and flaky.sent == [] and _rows(db) == []


def test_password_reset_mail_expires_with_its_token(client, db, mailer, monkeypatch):
    from tests.conftest import register

    register(client)
    monkeypatch.setattr(mailer, "inner", Flaky())
    assert client.post("/api/auth/forgot-password", json={"email": "anna@example.com"}).status_code == 204
    [m] = _rows(db)
    assert m.expires_at is not None and m.expires_at <= utcnow() + timedelta(minutes=61)


def test_failed_mails_are_purged_after_the_retention_period(db, mailer, monkeypatch):
    monkeypatch.setattr(mailer, "inner", Flaky())
    mailer.send("anna@example.com", "Hallo", "Text")
    outbox.retry_pending(db, utcnow() + timedelta(hours=25))
    purge_retained(db, utcnow() + timedelta(days=29))
    db.commit()
    assert len(_rows(db)) == 1
    purge_retained(db, utcnow() + timedelta(days=31))
    db.commit()
    assert _rows(db) == []


def test_reports_the_backlog(db, mailer, monkeypatch):
    monkeypatch.setattr(mailer, "inner", Flaky())
    for i in range(3):
        mailer.send(f"user{i}@example.com", "Hallo", "Text")
    assert outbox.retry_pending(db, utcnow() + timedelta(minutes=30)).waiting_over_1h == 0
    assert outbox.retry_pending(db, utcnow() + timedelta(minutes=61)).waiting_over_1h == 3
