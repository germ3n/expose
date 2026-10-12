"""GCP integrations against fake client libraries (no network, google-cloud-* not required)."""
import sys
import types

import httpx
import pytest

from app.config import Settings
from app.integrations.pdf_render import _METADATA_ID_TOKEN
from app.security import client_ip, rate_limiter


# ---- GCS ------------------------------------------------------------------------------------------
class FakeBlob:
    def __init__(self, store, name):
        self.store, self.name = store, name

    def upload_from_string(self, data, content_type=None):
        self.store[self.name] = data

    def download_as_bytes(self):
        return self.store[self.name]

    def exists(self):
        return self.name in self.store

    def delete(self):
        if self.name not in self.store:
            raise NotFound()
        del self.store[self.name]


class NotFound(Exception):
    pass


class FakeBucket:
    def __init__(self):
        self.store = {}

    def blob(self, name):
        return FakeBlob(self.store, name)

    def list_blobs(self, prefix=""):
        return [FakeBlob(self.store, k) for k in list(self.store) if k.startswith(prefix)]


@pytest.fixture
def gcs(monkeypatch):
    bucket = FakeBucket()
    storage_mod = types.SimpleNamespace(Client=lambda: types.SimpleNamespace(bucket=lambda name: bucket))
    google = types.ModuleType("google")
    cloud = types.ModuleType("google.cloud")
    cloud.storage = storage_mod
    api_core = types.ModuleType("google.api_core")
    exceptions = types.ModuleType("google.api_core.exceptions")
    exceptions.NotFound = NotFound
    google.cloud, google.api_core = cloud, api_core
    monkeypatch.setitem(sys.modules, "google", google)
    monkeypatch.setitem(sys.modules, "google.cloud", cloud)
    monkeypatch.setitem(sys.modules, "google.cloud.storage", storage_mod)
    monkeypatch.setitem(sys.modules, "google.api_core", api_core)
    monkeypatch.setitem(sys.modules, "google.api_core.exceptions", exceptions)
    from app.integrations.storage import GcsStorage

    return GcsStorage("bkt"), bucket


def test_gcs_roundtrip_and_prefix_delete(gcs):
    st, bucket = gcs
    st.put("users/1/a.pdf", b"a", "application/pdf")
    st.put("users/10/a.pdf", b"b", "application/pdf")
    assert st.exists("users/1/a.pdf") and st.get("users/1/a.pdf") == b"a"
    st.delete_prefix("users/1")
    assert not st.exists("users/1/a.pdf")
    assert st.exists("users/10/a.pdf")  # prefix match respects the path boundary
    st.delete("users/1/missing.pdf")  # idempotent
    with pytest.raises(ValueError):
        st.put("../evil", b"x", "text/plain")


# ---- Cloud Tasks ----------------------------------------------------------------------------------
def test_cloud_tasks_queue_creates_oidc_http_task(monkeypatch):
    created = []

    class AlreadyExists(Exception):
        pass

    class Client:
        def queue_path(self, p, loc, q):
            return f"projects/{p}/locations/{loc}/queues/{q}"

        def create_task(self, parent, task):
            created.append((parent, task))
            if len(created) == 2:
                raise AlreadyExists()

    class Obj(types.SimpleNamespace):
        def __init__(self, **kw):
            super().__init__(**kw)

    tasks_v2 = types.SimpleNamespace(
        CloudTasksClient=Client, Task=Obj, HttpRequest=Obj, OidcToken=Obj,
        HttpMethod=types.SimpleNamespace(POST="POST"),
    )
    google = types.ModuleType("google")
    cloud = types.ModuleType("google.cloud")
    cloud.tasks_v2 = tasks_v2
    api_core = types.ModuleType("google.api_core")
    exceptions = types.ModuleType("google.api_core.exceptions")
    exceptions.AlreadyExists = AlreadyExists
    google.cloud, google.api_core = cloud, api_core
    for name, mod in {"google": google, "google.cloud": cloud, "google.cloud.tasks_v2": tasks_v2,
                      "google.api_core": api_core, "google.api_core.exceptions": exceptions}.items():
        monkeypatch.setitem(sys.modules, name, mod)
    from app.integrations.taskqueue import CloudTasksQueue

    s = Settings(gcp_project="p", gcp_location="europe-west3", cloud_tasks_queue="jobs",
                 worker_url="https://worker.run.app/", tasks_service_account="tasks@p.iam.gserviceaccount.com")
    q = CloudTasksQueue(s)
    q.enqueue("abc")
    q.enqueue("abc")  # duplicate is swallowed
    parent, task = created[0]
    assert parent == "projects/p/locations/europe-west3/queues/jobs"
    assert task.name.endswith("/tasks/job-abc")
    assert task.http_request.url == "https://worker.run.app/internal/jobs/abc/run"
    assert task.http_request.oidc_token.audience == "https://worker.run.app"
    with pytest.raises(RuntimeError):
        CloudTasksQueue(Settings())


# ---- internal endpoints / remote renderer -----------------------------------------------------------
def test_internal_endpoints_mounted_by_role(client, monkeypatch):
    r = client.post("/internal/render", json={"expose_id": "x", "token": "t", "payload": {}})
    assert r.status_code == 200 and r.content.startswith(b"%PDF")
    monkeypatch.setenv("SERVICE_ROLE", "api")
    from fastapi.testclient import TestClient

    from app.config import get_settings
    from app.main import create_app

    get_settings.cache_clear()
    with TestClient(create_app()) as c:
        assert c.post("/internal/jobs/x/run").status_code == 404
        assert c.get("/api/health").status_code == 200


def test_internal_job_run_unknown_job_is_noop(client):
    assert client.post("/internal/jobs/does-not-exist/run").status_code == 204


def test_remote_renderer_calls_worker_with_id_token(monkeypatch):
    from app.integrations.pdf_render import RemotePdfRenderer

    calls = []

    def fake_get(url, **kw):
        calls.append(("get", url, kw["params"]["audience"]))
        return httpx.Response(200, text="idtoken", request=httpx.Request("GET", url))

    def fake_post(url, **kw):
        calls.append(("post", url, kw["headers"]["Authorization"]))
        return httpx.Response(200, content=b"%PDF-1.7 x", request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)
    r = RemotePdfRenderer(Settings(worker_url="https://worker.run.app/"))
    assert r.render(expose_id="e", token="t", payload={}).startswith(b"%PDF")
    r.render(expose_id="e", token="t", payload={})
    assert calls[0] == ("get", _METADATA_ID_TOKEN, "https://worker.run.app")
    assert calls[1] == ("post", "https://worker.run.app/internal/render", "Bearer idtoken")
    assert sum(1 for c in calls if c[0] == "get") == 1  # token cached

    monkeypatch.setattr(httpx, "post", lambda *a, **k: httpx.Response(403, request=httpx.Request("POST", "x")))
    from app.errors import ApiError

    with pytest.raises(ApiError) as exc:
        r.render(expose_id="e", token="t", payload={})
    assert exc.value.code == "render_failed"


# ---- rate limiter / client ip ---------------------------------------------------------------------
def test_db_rate_limiter_counts_per_key_and_purges():
    from app.errors import ApiError

    for _ in range(3):
        rate_limiter.check("k1", 3)
    with pytest.raises(ApiError):
        rate_limiter.check("k1", 3)
    rate_limiter.check("k2", 3)  # independent key
    assert rate_limiter.purge_expired() == 0
    assert rate_limiter.purge_expired(max_age_seconds=-600) == 2  # everything is older than the cutoff


def test_client_ip_uses_trusted_hops(monkeypatch):
    from starlette.requests import Request

    def req(xff):
        return Request({"type": "http", "headers": [(b"x-forwarded-for", xff.encode())] if xff else [],
                        "client": ("10.0.0.1", 1234)})

    assert client_ip(req("6.6.6.6, 1.2.3.4, 35.1.1.1")) == "10.0.0.1"  # hops=0: socket peer
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "2")
    from app.config import get_settings

    get_settings.cache_clear()
    assert client_ip(req("6.6.6.6, 1.2.3.4, 35.1.1.1")) == "1.2.3.4"  # spoofed left entry ignored
    assert client_ip(req("")) == "10.0.0.1"
