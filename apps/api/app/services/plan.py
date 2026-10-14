"""AI planning of an event: the planning timeline, the run-of-show, the budget split and the vendor inquiries, in one
model call (a background job, like the texts). The result is written into the packet data, where it stays editable;
a new plan replaces the four lists, everything else is left alone."""
import json
import logging

from sqlalchemy.orm import Session

from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, Job, User
from app.repositories import exposes as repo
from app.services import exposes as expose_service
from app.services import guests as guest_service
from app.services import jobs, prompts
from app.services.units import english_variant

log = logging.getLogger("plan")
PLAN_FIELDS = ("timeline", "schedule", "budget_split", "inquiries")
MAX_PLANS = 10  # model calls per event


def request(db: Session, user: User, e: Expose) -> str:
    expose_service.ensure_editable(e)
    d = e.data or {}
    if not d.get("event_type") or not d.get("date"):
        raise ApiError(422, "plan_needs_basics", fields={"event_type": "required", "date": "required"})
    if repo.count_jobs(db, e.id, "plan") >= MAX_PLANS:
        raise ApiError(429, "plan_limit_reached")
    jobs.check_ai_budget(db, user.id)
    return jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind="plan").id


def facts(db: Session, e: Expose) -> dict:
    """What the model gets: the event and its wishes. Of the guests only numbers and groups, never names, and of
    their dietary needs only how many guests have any (the details can be health or religious data)."""
    d = {k: v for k, v in (e.data or {}).items() if k not in PLAN_FIELDS}
    if isinstance(d.get("address"), dict):
        d["address"] = {k: v for k, v in d["address"].items() if k in ("city", "country")}
    gs = guest_service.list_guests(db, e)
    groups: dict[str, int] = {}
    for g in gs:
        groups[g.group or "-"] = groups.get(g.group or "-", 0) + 1 + g.plus_ones
    return {"event": d, "guest_list": {"invited": sum(1 + g.plus_ones for g in gs), "groups": groups,
                                       "with_dietary_needs": sum(1 + g.plus_ones for g in gs if g.dietary)}}


def run(db: Session, job: Job) -> None:
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    f = facts(db, e)
    system = prompts.render("plan_system", language_name=prompts.language_name(
        e.language, english_variant(e.data or {}, e.region)), language_code=e.language)
    user = prompts.render("plan", facts_json=json.dumps(f, ensure_ascii=False, indent=1))
    draft = get_integrations().ai.generate_plan(system=system, user=user)
    values = draft.to_values()
    if not values["timeline"] and not values["schedule"]:
        raise ApiError(502, "ai_empty_response")
    expose_service.apply_values(e, values, "ai", respect_manual=False)
    e.updated_at = utcnow()
    db.commit()
