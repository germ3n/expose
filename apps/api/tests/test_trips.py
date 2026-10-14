"""Trips: the AI plan (days, places, phrases, safety, packing, budget) and the consent for health-related needs."""
from app.integrations.registry import get_integrations
from tests.conftest import DE_FULL, create_expose


def _job(client, r) -> dict:
    assert r.status_code == 200, r.text
    return client.get(f"/api/jobs/{r.json()['job_id']}").json()


def test_the_plan_writes_every_part_of_the_guide(client, user):
    e = create_expose(client, DE_FULL)
    assert _job(client, client.post(f"/api/exposes/{e['id']}/plan/generate"))["status"] == "done"
    d = client.get(f"/api/exposes/{e['id']}").json()["data"]
    assert [p["date"] for p in d["day_plans"]] == ["2027-05-10", "2027-05-11", "2027-05-12", "2027-05-13", "2027-05-14"]
    assert d["places"] and d["phrases"] and d["safety"] and d["packing"]
    assert round(sum(b["percent"] for b in d["budget_split"])) == 100
    prompt = get_integrations().ai.last_plan_prompt
    assert "Lisbon" in prompt and "Musterstrasse" not in prompt  # of the base only city and country


def test_the_plan_needs_destination_and_days(client, user):
    e = create_expose(client, {"title": "Somewhere"})
    r = client.post(f"/api/exposes/{e['id']}/plan/generate")
    assert r.status_code == 422 and r.json()["error"]["code"] == "plan_needs_basics"


def test_dietary_needs_and_mobility_are_kept_only_with_consent(client, user):
    needs = {"dietary": "coeliac", "mobility": "no long stairs, uses a cane"}
    e = create_expose(client, {**DE_FULL, **needs})
    assert e["data"]["dietary"] is None and e["data"]["mobility"] is None  # not stored without consent
    e = client.patch(f"/api/exposes/{e['id']}", json={"data": {**needs, "sensitive_consent": True}}).json()
    assert e["data"]["dietary"] == "coeliac" and e["data"]["mobility"].startswith("no long stairs")
    client.post(f"/api/exposes/{e['id']}/plan/generate")
    prompt = get_integrations().ai.last_plan_prompt
    assert "coeliac" in prompt and "cane" in prompt and "sensitive_consent" not in prompt
    # taking consent back deletes them
    e = client.patch(f"/api/exposes/{e['id']}", json={"data": {"sensitive_consent": False}}).json()
    assert e["data"]["dietary"] is None and e["data"]["mobility"] is None
    client.patch(f"/api/exposes/{e['id']}", json={"data": {**needs, "sensitive_consent": True}})
    # never in the texts (introduction, surroundings), with or without consent
    client.post(f"/api/exposes/{e['id']}/texts/generate", json={"kind": "welcome"})
    from app.db import get_sessionmaker
    from app.repositories import exposes as repo
    from app.services import texts

    with get_sessionmaker()() as db:
        facts = texts.build_facts(db, repo.get(db, e["id"]), "welcome")
    assert "dietary" not in facts["data"] and "mobility" not in facts["data"]
