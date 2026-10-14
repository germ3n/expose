"""AI planning of a trip: day plans, the places they visit, phrases of the local language, safety tips, a packing
list and a budget split, in one model call (a background job, like the texts). The result is written into the guide's
data, where it stays editable; a new plan replaces these lists, everything else is left alone."""
import json
import logging

from sqlalchemy.orm import Session

from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, Job, User
from app.repositories import exposes as repo
from app.services import exposes as expose_service
from app.services import jobs, prompts
from app.services.units import english_variant

log = logging.getLogger("plan")
PLAN_FIELDS = ("day_plans", "places", "phrases", "safety", "packing", "budget_split")
SENSITIVE = ("dietary", "mobility")  # health or religious data: only with the traveller's explicit consent
MAX_PLANS = 10  # model calls per guide


def request(db: Session, user: User, e: Expose) -> str:
    expose_service.ensure_editable(e)
    d = e.data or {}
    if not d.get("destination") or not d.get("days"):
        raise ApiError(422, "plan_needs_basics", fields={"destination": "required", "days": "required"})
    if repo.count_jobs(db, e.id, "plan") >= MAX_PLANS:
        raise ApiError(429, "plan_limit_reached")
    jobs.check_ai_budget(db, user.id)
    return jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind="plan").id


def facts(e: Expose) -> dict:
    """What the model gets: the trip and its wishes. Dietary needs and mobility only with explicit consent; of the
    base only the place, never the street address."""
    d = {k: v for k, v in (e.data or {}).items() if k not in PLAN_FIELDS and k != "sensitive_consent"}
    if not (e.data or {}).get("sensitive_consent"):
        for k in SENSITIVE:
            d.pop(k, None)
    if isinstance(d.get("address"), dict):
        d["address"] = {k: v for k, v in d["address"].items() if k in ("city", "country")}
    return d


def run(db: Session, job: Job) -> None:
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    f = facts(e)
    system = prompts.render("plan_system", language_name=prompts.language_name(
        e.language, english_variant(e.data or {}, e.region)), language_code=e.language)
    user = prompts.render("plan", facts_json=json.dumps(f, ensure_ascii=False, indent=1))
    draft = get_integrations().ai.generate_plan(system=system, user=user)
    values = draft.to_values((e.data or {}).get("start_date"), (e.data or {}).get("days"))
    if not values["day_plans"]:
        raise ApiError(502, "ai_empty_response")
    expose_service.apply_values(e, values, "ai", respect_manual=False)
    e.updated_at = utcnow()
    db.commit()
