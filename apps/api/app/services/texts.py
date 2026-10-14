"""AI text generation (welcome message, neighbourhood guide, host note) in the book's language."""
import io
import json
import logging

from PIL import Image
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, ExposeText, Job, User
from app.repositories import exposes as repo
from app.repositories import users as users_repo
from app.schemas import TextGenerateIn
from app.services import exposes as expose_service
from app.services import jobs, prompts
from app.services.units import english_variant


def request_generation(db: Session, user: User, e: Expose, body: TextGenerateIn) -> str:
    expose_service.ensure_editable(e)
    existing = repo.get_texts(db, e.id).get(body.kind)
    if existing and existing.is_manual_edit and not body.force:
        raise ApiError(409, "text_manually_edited", "set force=true to overwrite the manually edited text")
    if body.kind == "location" and not repo.get_location_items(db, e.id):
        raise ApiError(422, "location_required")
    if repo.count_jobs(db, e.id, f"text_{body.kind}") >= get_settings().text_generation_max_per_expose:
        raise ApiError(429, "text_generation_limit_reached")
    jobs.check_ai_budget(db, user.id)
    return jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind=f"text_{body.kind}").id


# not sent for the texts: the plan lists (long, and written by the model itself) and the health-related needs
PRIVATE_FIELDS = ("day_plans", "places", "phrases", "safety", "packing", "budget_split", "dietary", "mobility",
                  "sensitive_consent")


def build_facts(db: Session, e: Expose, kind: str) -> dict:
    data = json.loads(json.dumps(e.data or {}))
    for k in PRIVATE_FIELDS:
        data.pop(k, None)
    if e.hide_address and isinstance(data.get("address"), dict):
        data["address"].pop("street", None)
        data["address"].pop("number", None)
    profile = users_repo.get_profile(db, e.user_id)
    host = {"name": profile.name if profile else None, "company": profile.company if profile else None}  # the organiser
    facts: dict = {"hide_address": e.hide_address, "host": host}
    if kind == "welcome":
        facts["data"] = data
    elif kind == "contact":
        facts["title"] = data.get("title")
        facts["city"] = (data.get("address") or {}).get("city")
    else:
        loc = expose_service.location_out(db, e, public=True)
        facts["city"] = (data.get("address") or {}).get("city")
        facts["nearby"] = {
            "categories": [
                {"key": c.key, "items": [{"name": i.name, "distance_m": i.distance_m} for i in c.items]}
                for c in (loc.categories if loc else [])
            ]
        }
        facts["favourites"] = data.get("favourites") or []
    return facts


log = logging.getLogger("texts")
PHOTO_SIDE = 1024  # px; enough for the model to see rooms and finishes, small enough to keep the request cheap


def photos_for_prompt(db: Session, e: Expose) -> list[bytes]:
    """The rental's photos (cover first, then gallery order) as small JPEGs for the welcome prompt."""
    limit = get_settings().text_photos_max
    if limit <= 0:
        return []
    photos = sorted(repo.list_files(db, e.id, ("photo",)), key=lambda f: (not f.is_cover, f.position))
    storage = get_integrations().storage
    out: list[bytes] = []
    for f in photos[:limit]:
        try:
            img = Image.open(io.BytesIO(storage.get(f.storage_key)))
            img.thumbnail((PHOTO_SIDE, PHOTO_SIDE))
            buf = io.BytesIO()
            img.convert("RGB").save(buf, format="JPEG", quality=80)
            out.append(buf.getvalue())
        except Exception:  # noqa: BLE001  a missing or broken photo must not stop the text
            log.warning("photo %s of expose %s could not be prepared for the prompt", f.id, e.id)
    return out


def run(db: Session, job: Job) -> None:
    kind = job.kind.removeprefix("text_")  # welcome | location | contact
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    facts = build_facts(db, e, kind)
    values = dict(
        language_name=prompts.language_name(e.language, english_variant(e.data or {}, e.region)),
        language_code=e.language,
        tone=prompts.TONES.get((e.style or {}).get("layout", "elegant"), "warm"),
    )
    system = prompts.render("system", **values)
    images = photos_for_prompt(db, e) if kind == "welcome" else []
    photo_note = prompts.render("welcome_photos", count=str(len(images))) if images else ""
    user = prompts.render(kind, facts_json=json.dumps(facts, ensure_ascii=False, indent=2), photo_note=photo_note,
                          **values)
    text = get_integrations().ai.generate_text(system=system, user=user, facts=facts, kind=kind, language=e.language,
                                               images=images or None)
    if not text:
        raise ApiError(502, "ai_empty_response")
    if kind == "contact":
        text = text.strip().strip('"“”').strip()[:600]
    row = repo.get_texts(db, e.id).get(kind)
    version = prompts.PROMPT_VERSIONS[kind]
    if row:
        row.text, row.is_manual_edit, row.version, row.prompt_version = text, False, row.version + 1, version
    else:
        db.add(ExposeText(expose_id=e.id, kind=kind, text=text, is_manual_edit=False, version=1, prompt_version=version))
    e.updated_at = utcnow()
    db.commit()
