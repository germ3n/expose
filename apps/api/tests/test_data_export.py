"""GET /account/export: the account's own data, without secrets and without other accounts."""
from app.models import SupportMessage, User
from tests.conftest import register


def test_export_requires_login(client):
    assert client.get("/api/account/export").status_code == 401


def test_export_contains_own_data_only(client, db):
    register(client, email="other@example.com")
    client.post("/api/auth/logout")
    register(client, email="anna@example.com")
    anna = db.query(User).filter_by(email="anna@example.com").one()
    other = db.query(User).filter_by(email="other@example.com").one()
    anna.referred_by = other.id
    db.add(SupportMessage(user_id=anna.id, email="anna@example.com", message="Hallo"))
    db.add(SupportMessage(user_id=other.id, email="other@example.com", message="not mine"))
    db.commit()
    expose_id = client.post("/api/exposes", json={}).json()["id"]
    client.post(f"/api/exposes/{expose_id}/guests", json={"guests": [{"name": "Inge", "dietary": "vegan"}]})

    r = client.get("/api/account/export")
    assert r.status_code == 200, r.text
    assert "attachment" in r.headers["content-disposition"]
    data = r.json()
    assert data["account"]["email"] == "anna@example.com"
    assert data["account"]["has_password"] is True
    assert data["account"]["came_through_referral_link"] is True
    assert [e["id"] for e in data["exposes"]] == [expose_id]
    assert [(g["name"], g["dietary"]) for g in data["exposes"][0]["guests"]] == [("Inge", "vegan")]
    assert [m["message"] for m in data["support_messages"]] == ["Hallo"]
    assert len(data["sessions"]) == 1 and "id" not in data["sessions"][0]
    raw = r.text
    assert "password_hash" not in raw and "other@example.com" not in raw and other.id not in raw
