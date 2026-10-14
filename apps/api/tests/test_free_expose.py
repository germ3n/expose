"""Every user gets FREE_EXPOSES_PER_USER free exposé(s); plan quota is used first, then the free one, then payment."""
import pytest

from app.config import get_settings
from app.models import User
from tests.conftest import DE_FULL, create_expose, set_plan_quota


@pytest.fixture
def free_one(monkeypatch):
    monkeypatch.setenv("FREE_EXPOSES_PER_USER", "1")
    get_settings.cache_clear()


def test_first_expose_is_free_second_requires_payment(client, user, free_one):
    assert client.get("/api/auth/me").json()["free_exposes_remaining"] == 1
    e1 = create_expose(client, DE_FULL)
    assert client.get(f"/api/exposes/{e1['id']}").json()["can_download"] is True
    r = client.post(f"/api/exposes/{e1['id']}/download")
    assert r.status_code == 200 and r.content.startswith(b"%PDF")
    assert client.get("/api/auth/me").json()["free_exposes_remaining"] == 0
    # re-download of the same exposé stays free and does not consume anything
    assert client.post(f"/api/exposes/{e1['id']}/download").status_code == 200

    e2 = create_expose(client, DE_FULL)
    assert client.get(f"/api/exposes/{e2['id']}").json()["can_download"] is False
    r = client.post(f"/api/exposes/{e2['id']}/download")
    assert r.status_code == 402 and r.json()["error"]["code"] == "payment_required"
    r = client.post(f"/api/exposes/{e2['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.json()["url"] and r.json()["free"] is False


def test_free_expose_via_checkout(client, user, free_one):
    e = create_expose(client, DE_FULL)
    r = client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True})
    assert r.status_code == 200 and r.json() == {"url": None, "paid_with_plan": False, "free": True}
    assert client.get(f"/api/exposes/{e['id']}").json()["status"] == "purchased"
    assert client.get("/api/auth/me").json()["free_exposes_remaining"] == 0


def test_plan_quota_is_used_before_the_free_expose(client, user, free_one, db):
    from tests.test_billing import _sub_event
    from tests.conftest import post_event

    set_plan_quota("pro", 1)
    post_event(client, _sub_event(user["id"], plan="pro"))
    e = create_expose(client, DE_FULL)
    assert client.post(f"/api/exposes/{e['id']}/download").status_code == 200
    assert client.get("/api/auth/me").json()["plan"]["quota_used"] == 1
    assert client.get("/api/auth/me").json()["free_exposes_remaining"] == 1  # untouched
    db.expire_all()
    assert db.get(User, user["id"]).free_exposes_used == 0


def test_html_export_requires_a_paid_exposé(client, user, free_one):
    e = create_expose(client, DE_FULL)
    # a draft that has not been paid for gets nothing, not even for the free exposé before it is claimed
    r = client.post(f"/api/exposes/{e['id']}/html-export")
    assert r.status_code == 402 and r.json()["error"]["code"] == "payment_required"
    # claim the free exposé (status purchased): export works, does not lock and does not consume anything
    assert client.post(f"/api/exposes/{e['id']}/checkout", json={"withdrawal_waiver": True}).json()["free"] is True
    r = client.post(f"/api/exposes/{e['id']}/html-export")
    assert r.status_code == 200 and r.json()["filename"].endswith(".html")
    assert client.get(f"/api/exposes/{e['id']}").json()["status"] == "purchased"
    # the token opens the unwatermarked render data, nothing else
    token = r.json()["token"]
    rd = client.get(f"/api/exposes/{e['id']}/render-data", params={"token": token})
    assert rd.status_code == 200 and rd.json()["watermark"] is False
    other = create_expose(client, DE_FULL)
    assert client.get(f"/api/exposes/{other['id']}/render-data", params={"token": token}).status_code == 404
