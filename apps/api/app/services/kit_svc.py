"""Application kits: persistence (the `data` column of their `exposes` row), the CV snapshot, and AI writing.

The kit keeps its own copy of the CV it was made from (app/kit.py), taken when the kit is created or its source is
changed, so a letter that was already sent does not change when the CV is edited later."""
import json
import logging
from datetime import date

from sqlalchemy.orm import Session

from app.cv import CvData, normalise
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.kit import KitData, KitIn, is_kit
from app.models import Expose
from app.services import cv_svc, prompts, web_fetch

log = logging.getLogger("kit")

TONE_RULES = {
    "confident": "confident and warm: clear claims backed by results, active verbs, no hedging and no arrogance.",
    "concise": "concise and direct: short sentences, only what matters, every paragraph two or three sentences.",
    "technical": "technical and precise: name the methods, tools and systems from the CV that match the ad, with "
                 "concrete numbers; plain words, no jargon for its own sake.",
}
_MONTHS = {
    "en": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
           "November", "December"],
    "de": ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November",
           "Dezember"],
    "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre",
           "noviembre", "diciembre"],
}


def letter_date(d: date, language: str) -> str:
    """The date line of a letter, written out the way the language does it."""
    m = _MONTHS.get(language, _MONTHS["en"])[d.month - 1]
    if language == "de":
        return f"{d.day}. {m} {d.year}"
    if language == "es":
        return f"{d.day} de {m} de {d.year}"
    return f"{d.day} {m} {d.year}"


def get_kit(e: Expose) -> KitData:
    if not is_kit(e.data):
        raise ApiError(404, "expose_not_found")
    return KitData.model_validate(e.data)


def _store(db: Session, e: Expose, kit: KitData) -> KitData:
    if e.status == "downloaded":
        raise ApiError(409, "expose_locked")
    e.data = kit.model_dump(mode="json")
    e.title = " · ".join(x for x in (kit.company, kit.role) if x) or e.title
    e.updated_at = utcnow()
    db.commit()
    return kit


def snapshot(cv: CvData) -> CvData:
    """The copy of a CV a kit keeps: content and design, without the portrait (a letter has no photo)."""
    copy = CvData.model_validate(cv.model_dump(mode="json"))
    copy.photo = None
    return normalise(copy)


def start(db: Session, e: Expose, source: Expose | None) -> KitData:
    """Turns a new document into a kit, made from `source` (a CV of the same account) when given."""
    kit = KitData()
    if source is not None:
        kit.cv = snapshot(cv_svc.get_cv(source))
        kit.source_cv_id = source.id
    return _store(db, e, kit)


def set_source(db: Session, e: Expose, source: Expose) -> KitData:
    kit = get_kit(e)
    kit.cv = snapshot(cv_svc.get_cv(source))
    kit.source_cv_id = source.id
    return _store(db, e, kit)


def set_cv(db: Session, e: Expose, cv: CvData) -> KitData:
    """A CV read from an uploaded resume (it is not stored as a CV document of its own)."""
    kit = get_kit(e)
    kit.cv = snapshot(cv)
    kit.source_cv_id = None
    return _store(db, e, kit)


def save(db: Session, e: Expose, body: KitIn) -> KitData:
    kit = get_kit(e)
    for field in KitIn.model_fields:
        setattr(kit, field, getattr(body, field))
    return _store(db, e, kit)


def generate(db: Session, e: Expose) -> KitData:
    """Writes letter, plan and messages from the CV snapshot and the job. Needs a CV and an ad or a company page."""
    kit = get_kit(e)
    if kit.cv is None:
        raise ApiError(422, "kit_needs_cv", fields={"cv": "required"})
    if not (kit.job_text or "").strip() and not (kit.company_url or "").strip():
        raise ApiError(422, "kit_needs_job", fields={"job_text": "required"})
    company_text = web_fetch.read(kit.company_url) if (kit.company_url or "").strip() else ""
    cv = kit.cv.model_dump(mode="json", exclude={"photo", "theme", "accent", "font", "kind"}, exclude_none=True)
    language = e.language if e.language in prompts.LANGUAGE_NAMES else "en"
    system = prompts.render("kit_system", language=prompts.language_name(language), tone_rule=TONE_RULES[kit.tone])
    user = prompts.render(
        "kit_generate", role=kit.role or "(see the ad)", company=kit.company or "(see the ad)",
        hiring_manager=kit.hiring_manager or "(none given)", cv_json=json.dumps(cv, ensure_ascii=False, indent=1),
        job_text=(kit.job_text or "").strip() or "(no ad text; use the company page)",
        company_text=company_text or "(none)",
    )
    try:
        draft = get_integrations().ai.generate_kit(system=system, user=user)
    except ApiError:
        raise
    except Exception as exc:  # noqa: BLE001  a failing model or service is the customer's 502, not a crash
        log.exception("AI call failed")
        raise ApiError(502, "ai_failed", "the texts could not be written, try again") from exc
    draft.apply_to(kit)
    if not kit.letter.date:
        kit.letter.date = letter_date(date.today(), language)
    if not kit.letter.recipient:
        kit.letter.recipient = "\n".join(x for x in (kit.hiring_manager, kit.company) if x) or None
    return _store(db, e, kit)


def missing_required(kit: KitData) -> list[str]:
    """Ready to export: a CV (the sender) and a letter."""
    missing: list[str] = []
    if kit.cv is None or not (kit.cv.full_name or "").strip():
        missing.append("cv")
    if not kit.letter.paragraphs:
        missing.append("letter")
    return missing


def render_data(e: Expose) -> dict:
    """Payload for the render route / PDF renderer: the kit with its CV snapshot and design."""
    kit = get_kit(e)
    cv = kit.cv or CvData()
    return {"kind": "kit", "kit": kit.model_dump(mode="json"), "theme": cv.theme or cv_svc.DEFAULT_THEME,
            "language": e.language, "watermark": False}
