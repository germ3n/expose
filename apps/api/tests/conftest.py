import hashlib
import hmac
import io
import json
import os
import tempfile
import time
from pathlib import Path

import pytest

_TMP = Path(tempfile.mkdtemp(prefix="expose-test-"))
os.environ.update({
    "DATABASE_URL": f"sqlite:///{_TMP}/seed.db",
    "TASK_QUEUE": "inline",
    "STORAGE_LOCAL_DIR": str(_TMP / "storage"),
    "AUTH_RATE_LIMIT_PER_MINUTE": "1000", "SIGNUP_MAX_PER_IP": "0", "EXPOSES_PER_HOUR": "0", "EXPOSES_PER_DAY": "0",
    "AI_JOBS_MAX_CONCURRENT": "0", "AI_JOBS_PER_MINUTE": "0", "AI_JOBS_PER_HOUR": "0", "AI_JOBS_PER_DAY": "0",  # test_ai_limits.py opts in
    "OPENAI_API_KEY": "", "GOOGLE_MAPS_API_KEY": "", "STRIPE_SECRET_KEY": "", "GOOGLE_CLIENT_ID": "",
    "GOOGLE_CLIENT_SECRET": "", "PDF_RENDERER": "fake", "MAIL_BACKEND": "log", "ENV": "test",
    "STRIPE_WEBHOOK_SECRET": "whsec_test",
})

from fastapi.testclient import TestClient  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.db import Base, get_engine, get_sessionmaker, reset_db_caches  # noqa: E402
from app.integrations.registry import get_integrations, set_integrations  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Plan  # noqa: E402
from app.security import rate_limiter  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_env(tmp_path):
    """Fresh DB (SQLite file, or TEST_DATABASE_URL e.g. MySQL), fresh storage, fresh fakes for every test."""
    os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{tmp_path}/t.db"
    os.environ["STORAGE_LOCAL_DIR"] = str(tmp_path / "storage")
    os.environ["FREE_EXPOSES_PER_USER"] = "0"  # payment tests assume the first exposé is paid; test_free_expose.py opts in
    get_settings.cache_clear()
    reset_db_caches()
    set_integrations(None)
    eng = get_engine()
    Base.metadata.drop_all(eng)
    Base.metadata.create_all(eng)
    rate_limiter.reset()
    with get_sessionmaker()() as db:
        for i, n in enumerate(["starter", "pro", "ultra"], 1):
            db.add(Plan(name=n, sort_order=i))
        db.commit()
    yield
    eng.dispose()


@pytest.fixture
def client():
    # like a browser on the web app: state-changing requests without an Origin are refused (CSRF check)
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as c:
        yield c


@pytest.fixture
def db():
    with get_sessionmaker()() as s:
        yield s


@pytest.fixture
def mailer():
    return get_integrations().mailer


def register(c: TestClient, email="anna@example.com", password="correct-horse-1", locale="de", region="DE",
             verify=True):
    r = c.post("/api/auth/register", json={"email": email, "password": password, "locale": locale, "region": region})
    assert r.status_code == 201, r.text
    out = r.json()
    if verify:
        confirm_email(email)
        out["email_verified"] = True
    return out


def confirm_email(email: str) -> None:
    """Marks the address as confirmed, as the link in the verification mail would (the API refuses unconfirmed
    accounts). Tests about the verification flow itself register with verify=False."""
    from app.db import utcnow
    from app.models import User

    with get_sessionmaker()() as s:
        u = s.query(User).filter_by(email=email.lower()).one()
        u.email_verified_at = utcnow()
        s.commit()


@pytest.fixture
def user(client):
    return register(client)


DE_FULL = {
    "title": "Anna & Ben's wedding", "event_type": "wedding", "hosts": "Anna & Ben", "date": "2027-06-12",
    "start_time": "14:00", "end_time": "01:00", "guests": 80, "budget": 25000, "currency": "EUR",
    "vibe": "Relaxed garden party, sage green and cream", "venue_name": "Gut Lindenhof",
    "address": {"street": "Musterstrasse", "number": "12", "zip": "10115", "city": "Berlin", "country": "DE"},
    "key_dates": [{"date": "2027-03-01", "label": "RSVP deadline"}],
    "vendors": [{"category": "photo", "name": "", "note": "Documentary style", "booked": False}],
}


def create_expose(c: TestClient, data: dict | None = None, language: str | None = None) -> dict:
    r = c.post("/api/exposes", json={"language": language} if language else {})
    assert r.status_code == 201, r.text
    e = r.json()
    if data:
        r = c.patch(f"/api/exposes/{e['id']}", json={"data": data})
        assert r.status_code == 200, r.text
        e = r.json()
    return e


def make_pdf(text="Wedding brief. Anna and Ben, 12 June 2027 near Potsdam, about 80 guests, budget 25000 EUR.") -> bytes:
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    cv = canvas.Canvas(buf)
    cv.drawString(72, 750, text)
    cv.save()
    return buf.getvalue()


def make_png(color=(200, 30, 30)) -> bytes:
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (40, 30), color).save(buf, "PNG")
    return buf.getvalue()


def sign(payload: bytes, secret="whsec_test") -> dict:
    t = int(time.time())
    sig = hmac.new(secret.encode(), f"{t}.".encode() + payload, hashlib.sha256).hexdigest()
    return {"Stripe-Signature": f"t={t},v1={sig}", "Content-Type": "application/json"}


def post_event(c: TestClient, event: dict, headers: dict | None = None):
    payload = json.dumps(event).encode()
    return c.post("/api/webhooks/stripe", content=payload, headers=headers or sign(payload))


def complete_checkout(c: TestClient, url: str):
    """Follow the fake checkout URL (dev endpoint simulating the Stripe webhook)."""
    assert "/api/dev/stripe/checkout/" in url
    r = c.get(url[url.index("/api/"):], follow_redirects=False)
    assert r.status_code == 302, r.text
    return r


def set_plan_quota(name="starter", quota=1):
    with get_sessionmaker()() as s:
        p = s.query(Plan).filter_by(name=name).one()
        p.monthly_quota = quota
        s.commit()
