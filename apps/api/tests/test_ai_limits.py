"""Per-account limits on jobs that call the AI model (texts, PDF extraction, listing import)."""
from datetime import timedelta

import pytest

from app.config import get_settings
from app.db import utcnow
from app.models import Job
from tests.conftest import DE_FULL, create_expose, make_pdf, register


@pytest.fixture
def limits(monkeypatch):
    def set_(concurrent=0, minute=0, hour=0, day=0):
        monkeypatch.setenv("AI_JOBS_MAX_CONCURRENT", str(concurrent))
        monkeypatch.setenv("AI_JOBS_PER_MINUTE", str(minute))
        monkeypatch.setenv("AI_JOBS_PER_HOUR", str(hour))
        monkeypatch.setenv("AI_JOBS_PER_DAY", str(day))
        get_settings.cache_clear()
    yield set_
    get_settings.cache_clear()


def _text(client, eid, kind="welcome"):
    return client.post(f"/api/exposes/{eid}/texts/generate", json={"kind": kind, "force": True})


def test_hourly_budget_spans_all_exposes_and_rolls(client, user, db, limits):
    limits(hour=3)
    a, b = create_expose(client, DE_FULL), create_expose(client, DE_FULL)
    assert _text(client, a["id"]).status_code == 200
    assert _text(client, b["id"]).status_code == 200  # a second exposé does not give a fresh budget
    assert _text(client, a["id"], "contact").status_code == 200
    r = _text(client, b["id"], "contact")
    assert r.status_code == 429 and r.json()["error"]["code"] == "ai_rate_limited"
    assert db.query(Job).count() == 3  # the refused request created no job
    # PDF extraction and listing import draw from the same budget
    r = client.post(f"/api/exposes/{a['id']}/source-pdf", files={"file": ("a.pdf", make_pdf(), "application/pdf")})
    assert r.status_code == 429
    assert client.post(f"/api/exposes/{a['id']}/import-url", json={"url": "https://example.com/x"}).status_code == 429
    # things that do not call the model are unaffected
    assert client.patch(f"/api/exposes/{a['id']}", json={"data": {"rooms": 4}}).status_code == 200

    oldest = db.query(Job).order_by(Job.created_at).first()
    oldest.created_at = utcnow() - timedelta(minutes=61)
    db.commit()
    assert _text(client, b["id"], "contact").status_code == 200
    assert _text(client, b["id"], "contact").status_code == 429


def test_daily_budget(client, user, db, limits):
    limits(day=2)
    e = create_expose(client, DE_FULL)
    assert _text(client, e["id"]).status_code == 200
    assert _text(client, e["id"]).status_code == 200
    for j in db.query(Job):
        j.created_at = utcnow() - timedelta(hours=5)
    db.commit()
    assert _text(client, e["id"]).status_code == 429  # five hours ago is still today
    for j in db.query(Job):
        j.created_at = utcnow() - timedelta(hours=25)
    db.commit()
    assert _text(client, e["id"]).status_code == 200


def test_concurrent_jobs_are_capped_and_stuck_jobs_expire(client, user, db, limits):
    limits(concurrent=2)
    e = create_expose(client, DE_FULL)
    for kind in ("text_welcome", "text_contact"):
        db.add(Job(user_id=user["id"], expose_id=e["id"], kind=kind, status="running", created_at=utcnow()))
    db.add(Job(user_id=user["id"], expose_id=e["id"], kind="location", status="running", created_at=utcnow()))  # not AI
    db.commit()
    assert _text(client, e["id"]).status_code == 429
    stuck = db.query(Job).filter_by(kind="text_welcome").one()
    stuck.created_at = utcnow() - timedelta(minutes=11)
    db.commit()
    assert _text(client, e["id"]).status_code == 200
    # finished jobs do not count as concurrent: the inline test queue has already completed that one
    for j in db.query(Job).filter_by(status="running"):
        j.status = "done"
    db.commit()
    assert _text(client, e["id"]).status_code == 200


def test_budget_is_per_account(client, user, limits):
    limits(hour=1)
    e = create_expose(client, DE_FULL)
    assert _text(client, e["id"]).status_code == 200
    assert _text(client, e["id"]).status_code == 429
    client.post("/api/auth/logout")
    register(client, email="other@example.com")
    other = create_expose(client, DE_FULL)
    assert _text(client, other["id"]).status_code == 200


def test_rapid_calls_hit_the_default_limits(client, user, db, monkeypatch):
    """The pentest case (HP-06): rapid calls to /texts/generate must not all be accepted."""
    for k in ("AI_JOBS_MAX_CONCURRENT", "AI_JOBS_PER_MINUTE", "AI_JOBS_PER_HOUR", "AI_JOBS_PER_DAY"):
        monkeypatch.delenv(k)
    get_settings.cache_clear()
    s = get_settings()
    assert (s.ai_jobs_max_concurrent, s.ai_jobs_per_minute) == (3, 6)
    exposes = [create_expose(client, DE_FULL) for _ in range(4)]
    codes = [_text(client, exposes[n % 4]["id"], ("welcome", "contact")[n % 2]).status_code for n in range(10)]
    assert codes == [200] * 6 + [429] * 4  # per minute; the inline test queue finishes each job at once
    assert db.query(Job).count() == 6

    # parallel: three jobs still running block the fourth right away, well inside the minute budget
    db.query(Job).delete()
    for _ in range(3):
        db.add(Job(user_id=user["id"], expose_id=exposes[0]["id"], kind="text_welcome", status="pending", created_at=utcnow()))
    db.commit()
    assert _text(client, exposes[1]["id"]).status_code == 429
    get_settings.cache_clear()


def test_creating_exposes_is_rate_limited(client, user, monkeypatch):
    monkeypatch.setenv("EXPOSES_PER_HOUR", "3")
    monkeypatch.setenv("EXPOSES_PER_DAY", "4")
    get_settings.cache_clear()
    ids = [create_expose(client)["id"] for _ in range(2)]
    assert client.post(f"/api/exposes/{ids[0]}/duplicate").status_code == 201  # duplicates count too
    r = client.post("/api/exposes", json={})
    assert r.status_code == 429 and r.json()["error"]["code"] == "expose_rate_limited"
    for i in ids:  # deleting does not free a slot
        assert client.delete(f"/api/exposes/{i}").status_code == 204
    assert client.post("/api/exposes", json={}).status_code == 429
    assert len(client.get("/api/exposes").json()) == 1

    client.post("/api/auth/logout")
    register(client, email="other@example.com")  # another account has its own allowance
    assert client.post("/api/exposes", json={}).status_code == 201
    get_settings.cache_clear()
