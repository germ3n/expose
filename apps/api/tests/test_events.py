"""Events: the AI plan, the guest list (editable after the download), and the public RSVP link (premium)."""
from app.integrations.registry import get_integrations
from tests.conftest import DE_FULL, complete_checkout, create_expose


def _job(client, r) -> dict:
    assert r.status_code == 200, r.text
    return client.get(f"/api/jobs/{r.json()['job_id']}").json()


def _subscribe(client):
    r = client.post("/api/billing/subscribe", json={"plan": "starter", "interval": "month"})
    complete_checkout(client, r.json()["url"])


def test_the_plan_fills_timeline_schedule_budget_and_inquiries(client, user):
    e = create_expose(client, DE_FULL)
    client.post(f"/api/exposes/{e['id']}/guests", json={"guests": [
        {"name": "Oma Inge", "group": "Family", "plus_ones": 1, "dietary": "vegetarian"}]})
    assert _job(client, client.post(f"/api/exposes/{e['id']}/plan/generate"))["status"] == "done"
    d = client.get(f"/api/exposes/{e['id']}").json()
    assert d["data"]["timeline"] and d["data"]["schedule"] and d["data"]["inquiries"]
    assert round(sum(b["percent"] for b in d["data"]["budget_split"])) == 100  # shares are scaled to 100 %
    assert d["field_sources"]["timeline"] == "ai"
    # the model gets numbers and groups of the guest list, never names
    prompt = get_integrations().ai.last_plan_prompt
    assert '"invited": 2' in prompt and "Family" in prompt and "Oma Inge" not in prompt
    assert '"with_dietary_needs": 2' in prompt and "vegetarian" not in prompt  # only how many, never what
    assert "Musterstrasse" not in prompt  # only city and country of the venue


def test_the_plan_needs_type_and_date(client, user):
    e = create_expose(client, {"title": "Party"})
    r = client.post(f"/api/exposes/{e['id']}/plan/generate")
    assert r.status_code == 422 and r.json()["error"]["code"] == "plan_needs_basics"


def test_the_guest_list_stays_editable_after_the_download(client, user, monkeypatch):
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "free_exposes_per_user", 1)
    e = create_expose(client, DE_FULL)
    url = f"/api/exposes/{e['id']}/guests"
    added = client.post(url, json={"guests": [{"name": "Anna"}, {"name": "Ben", "email": "ben@example.com", "group": "Friends"}]})
    assert added.status_code == 201 and [g["name"] for g in added.json()] == ["Anna", "Ben"]
    assert client.post(f"/api/exposes/{e['id']}/download").status_code == 200  # the packet is final now
    assert client.patch(f"/api/exposes/{e['id']}", json={"data": {"guests": 90}}).status_code == 409
    gid = added.json()[1]["id"]
    r = client.patch(f"{url}/{gid}", json={"rsvp": "yes", "plus_ones": 1, "dietary": "  "})
    assert r.status_code == 200 and r.json()["rsvp"] == "yes" and r.json()["dietary"] is None
    assert client.delete(f"{url}/{added.json()[0]['id']}").status_code == 204
    assert [g["name"] for g in client.get(url).json()] == ["Ben"]
    # the editor sees the e-mail address, the PDF renderer does not
    assert client.get(f"/api/exposes/{e['id']}").json()["guest_list"][0]["email"] == "ben@example.com"
    preview = client.get(f"/api/exposes/{e['id']}/preview").json()["expose"]
    assert preview["guest_list"][0]["email"] is None and preview["guest_list"][0]["group"] == "Friends"


def test_guests_of_another_account_are_out_of_reach(client, user):
    from tests.conftest import register

    e = create_expose(client, DE_FULL)
    gid = client.post(f"/api/exposes/{e['id']}/guests", json={"guests": [{"name": "Anna"}]}).json()[0]["id"]
    other = create_expose(client, DE_FULL)
    assert client.patch(f"/api/exposes/{other['id']}/guests/{gid}", json={"rsvp": "no"}).status_code == 404
    client.post("/api/auth/logout")
    register(client, email="mallory@example.com")
    assert client.get(f"/api/exposes/{e['id']}/guests").status_code == 404


def test_the_rsvp_link_needs_a_plan_and_collects_answers(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    r = client.put(f"/api/exposes/{eid}/rsvp-link")
    assert r.status_code == 402 and r.json()["error"]["code"] == "plan_required"
    _subscribe(client)
    path = client.put(f"/api/exposes/{eid}/rsvp-link").json()["path"]
    assert path.startswith("/rsvp/") and client.put(f"/api/exposes/{eid}/rsvp-link").json()["path"] == path
    assert client.get(f"/api/exposes/{eid}").json()["rsvp_link"] == path
    client.post(f"/api/exposes/{eid}/guests", json={"guests": [{"name": "Ben Weber", "group": "Friends"}]})

    token = path.rsplit("/", 1)[-1]
    client.post("/api/auth/logout")  # guests have no account
    info = client.get(f"/api/rsvp/{token}").json()
    assert info["title"] == DE_FULL["title"] and info["city"] == "Berlin" and info["accent"]
    assert "address" not in info and "guests" not in info
    # an invited guest answers (matched by name, any case), a new one is added
    no_consent = client.post(f"/api/rsvp/{token}", json={"name": "ben weber", "attending": True, "dietary": "vegan"})
    assert no_consent.status_code == 422 and no_consent.json()["error"]["fields"] == {"dietary_consent": "required"}
    assert client.post(f"/api/rsvp/{token}", json={"name": "ben weber", "attending": True, "plus_ones": 1,
                                                    "dietary": "vegan", "dietary_consent": True}).status_code == 204
    assert client.post(f"/api/rsvp/{token}", json={"name": "Clara", "email": "clara@example.com",
                                                    "attending": False, "plus_ones": 2}).status_code == 204
    # Clara changes her mind: matched by e-mail address
    client.post(f"/api/rsvp/{token}", json={"name": "Clara M.", "email": "CLARA@example.com", "attending": True})
    # someone else cannot overwrite Ben's answer by typing his name: that becomes an entry of its own
    client.post(f"/api/rsvp/{token}", json={"name": "Ben Weber", "attending": False})

    client.post("/api/auth/login", json={"email": "anna@example.com", "password": "correct-horse-1"})
    rows = {g["name"]: g for g in client.get(f"/api/exposes/{eid}/guests").json() if g["source"] == "manual" or g["name"] != "Ben Weber"}
    assert rows["Ben Weber"]["rsvp"] == "yes" and rows["Ben Weber"]["plus_ones"] == 1 and rows["Ben Weber"]["dietary"] == "vegan"
    assert rows["Ben Weber"]["dietary_consent"] is True and rows["Clara"]["dietary_consent"] is False
    assert rows["Clara"]["rsvp"] == "yes" and rows["Clara"]["source"] == "rsvp"
    answers = sorted((g["name"], g["rsvp"]) for g in client.get(f"/api/exposes/{eid}/guests").json())
    assert answers == [("Ben Weber", "no"), ("Ben Weber", "yes"), ("Clara", "yes")]

    # switched off: the link stops working, the answers stay
    assert client.delete(f"/api/exposes/{eid}/rsvp-link").json()["path"] is None
    assert client.get(f"/api/rsvp/{token}").status_code == 404
    assert len(client.get(f"/api/exposes/{eid}/guests").json()) == 3


def test_rsvp_answers_are_rate_limited(client, user):
    e = create_expose(client, DE_FULL)
    _subscribe(client)
    token = client.put(f"/api/exposes/{e['id']}/rsvp-link").json()["path"].rsplit("/", 1)[-1]
    codes = [client.post(f"/api/rsvp/{token}", json={"name": f"Guest {i}", "attending": True}).status_code
             for i in range(32)]
    assert codes.count(204) == 30 and codes[-1] == 429


def test_a_duplicate_keeps_the_guests_but_not_their_answers(client, user):
    e = create_expose(client, DE_FULL)
    client.post(f"/api/exposes/{e['id']}/guests", json={"guests": [{"name": "Anna", "rsvp": "yes"}]})
    copy = client.post(f"/api/exposes/{e['id']}/duplicate").json()
    rows = client.get(f"/api/exposes/{copy['id']}/guests").json()
    assert [(g["name"], g["rsvp"]) for g in rows] == [("Anna", "pending")]
    assert client.get(f"/api/exposes/{copy['id']}").json()["rsvp_link"] is None


def test_dietary_needs_need_consent_and_can_be_withdrawn(client, user):
    e = create_expose(client, DE_FULL)
    _subscribe(client)
    token = client.put(f"/api/exposes/{e['id']}/rsvp-link").json()["path"].rsplit("/", 1)[-1]
    body = {"name": "Clara", "email": "clara@example.com", "attending": True, "dietary": "coeliac", "dietary_consent": True}
    assert client.post(f"/api/rsvp/{token}", json=body).status_code == 204
    guest = client.get(f"/api/exposes/{e['id']}/guests").json()[0]
    assert guest["dietary"] == "coeliac" and guest["dietary_consent"] is True
    # answering again without it withdraws the information and the consent
    client.post(f"/api/rsvp/{token}", json={**body, "dietary": "", "dietary_consent": False})
    guest = client.get(f"/api/exposes/{e['id']}/guests").json()[0]
    assert guest["dietary"] is None and guest["dietary_consent"] is False
    # declining is not a reason to keep it either
    client.post(f"/api/rsvp/{token}", json={**body, "attending": False})
    assert client.get(f"/api/exposes/{e['id']}/guests").json()[0]["dietary"] is None
    # an edit by the organiser is not covered by the guest's consent
    client.post(f"/api/rsvp/{token}", json=body)
    gid = client.get(f"/api/exposes/{e['id']}/guests").json()[0]["id"]
    r = client.patch(f"/api/exposes/{e['id']}/guests/{gid}", json={"dietary": "coeliac, no nuts"})
    assert r.json()["dietary_consent"] is False
