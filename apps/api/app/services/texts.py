"""AI text generation (object / location) in the expose language using versioned prompts."""
import json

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
from app.services import jobs, prompts, regions
from app.services.units import area_unit_of, currency_of, english_variant


def request_generation(db: Session, user: User, e: Expose, body: TextGenerateIn) -> str:
    expose_service.ensure_editable(e)
    existing = repo.get_texts(db, e.id).get(body.kind)
    if existing and existing.is_manual_edit and not body.force:
        raise ApiError(409, "text_manually_edited", "set force=true to overwrite the manually edited text")
    if body.kind == "location" and not repo.get_location_items(db, e.id):
        raise ApiError(422, "location_required")
    if repo.count_jobs(db, e.id, f"text_{body.kind}") >= get_settings().text_generation_max_per_expose:
        raise ApiError(429, "text_generation_limit_reached")
    return jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind=f"text_{body.kind}").id


def build_facts(db: Session, e: Expose, kind: str) -> dict:
    data = json.loads(json.dumps(e.data or {}))
    if e.hide_address and isinstance(data.get("address"), dict):
        data["address"].pop("street", None)
        data["address"].pop("number", None)
    # the exposé's own currency and unit (the account's region only decides legal rules)
    facts: dict = {"hide_address": e.hide_address, "currency": currency_of(data), "area_unit": area_unit_of(data)}
    if kind == "object":
        facts["data"] = data
    elif kind == "contact":
        profile = users_repo.get_profile(db, e.user_id)
        facts["marketing_type"] = data.get("marketing_type")
        facts["property_type"] = data.get("property_type")
        facts["city"] = (data.get("address") or {}).get("city")
        facts["broker"] = {"name": profile.name if profile else None, "company": profile.company if profile else None}
    else:
        loc = expose_service.location_out(db, e, public=True)
        facts["city"] = (data.get("address") or {}).get("city")
        facts["location"] = {
            "categories": [
                {"key": c.key, "items": [{"name": i.name, "distance_m": i.distance_m} for i in c.items]}
                for c in (loc.categories if loc else [])
            ]
        }
    return facts


def run(db: Session, job: Job) -> None:
    kind = job.kind.removeprefix("text_")  # object | location | contact
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    facts = build_facts(db, e, kind)
    values = dict(
        language_name=prompts.language_name(e.language, english_variant(e.data or {}, e.region)),
        language_code=e.language,
        tone=prompts.TONES.get((e.style or {}).get("layout", "elegant"), "refined"),
        currency=facts["currency"], area_unit=facts["area_unit"],
    )
    system = prompts.render("system", **values)
    user = prompts.render(kind, facts_json=json.dumps(facts, ensure_ascii=False, indent=2), **values)
    text = get_integrations().ai.generate_text(system=system, user=user, facts=facts, kind=kind, language=e.language)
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
