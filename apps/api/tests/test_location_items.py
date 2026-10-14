"""Places of the surroundings analysis can be removed and added by hand; edits survive a re-analysis."""
from tests.conftest import DE_FULL, create_expose


def _places(client, eid):
    loc = client.get(f"/api/exposes/{eid}").json()["location"]
    return {i["id"]: (c["key"], i["name"], i["custom"]) for c in loc["categories"] for i in c["items"]}


def test_remove_add_and_survive_reanalysis(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    assert client.post(f"/api/exposes/{eid}/location/analyze").status_code == 200
    before = _places(client, eid)
    assert before and not any(c for _, _, c in before.values())
    gone_id, (_, gone_name, _) = next(iter(before.items()))

    assert client.delete(f"/api/exposes/{eid}/location/items/{gone_id}").status_code == 204
    assert gone_id not in _places(client, eid)
    assert client.delete(f"/api/exposes/{eid}/location/items/{gone_id}").status_code == 404

    r = client.post(f"/api/exposes/{eid}/location/items", json={"category": "florists", "name": "Blumen Hauptplatz", "distance_m": 250})
    assert r.status_code == 201 and r.json()["custom"] is True and r.json()["lat"] is None
    now = _places(client, eid)
    assert now[r.json()["id"]] == ("florists", "Blumen Hauptplatz", True)

    assert client.post(f"/api/exposes/{eid}/location/analyze").status_code == 200  # second (last) analysis
    after = _places(client, eid)
    assert gone_name not in {n for _, n, c in after.values() if not c}  # stays removed
    assert ("florists", "Blumen Hauptplatz", True) in after.values()  # stays added

    # removing a hand-added place deletes it for good
    custom_id = next(i for i, v in after.items() if v[2])
    assert client.delete(f"/api/exposes/{eid}/location/items/{custom_id}").status_code == 204
    assert custom_id not in _places(client, eid)


def test_add_needs_an_analysis_and_valid_input(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    body = {"category": "florists", "name": "Blumen", "distance_m": 100}
    assert client.post(f"/api/exposes/{eid}/location/items", json=body).status_code == 409
    client.post(f"/api/exposes/{eid}/location/analyze")
    assert client.post(f"/api/exposes/{eid}/location/items", json={**body, "category": "zoo"}).status_code == 422
    assert client.post(f"/api/exposes/{eid}/location/items", json={**body, "distance_m": -5}).status_code == 422
    assert client.post(f"/api/exposes/{eid}/location/items", json={**body, "name": ""}).status_code == 422


def test_other_users_cannot_edit_places(client, user):
    e = create_expose(client, DE_FULL)
    eid = e["id"]
    client.post(f"/api/exposes/{eid}/location/analyze")
    item = next(iter(_places(client, eid)))
    client.post("/api/auth/logout")
    assert client.delete(f"/api/exposes/{eid}/location/items/{item}").status_code in (401, 403)
