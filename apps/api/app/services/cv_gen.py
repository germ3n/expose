"""AI drafting for CVs: the three ways a CV gets its content.

- generate_from_brief: the person's own notes about their career -> a full CV.
- extract_from_document: the text of an old CV or profile export -> a CV holding what the document states.
- draft_section: notes for one section -> that section rewritten (the rest of the CV is untouched).

Each path renders a versioned prompt (app/services/prompts.py) and calls the active AI client (fake without a key).
"""
import json
import logging

from app.config import get_settings
from app.cv import DRAFTABLE, SECTION_FIELDS, CvData, normalise
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.security import rate_limiter
from app.services import prompts

log = logging.getLogger("cv_gen")
MAX_TEXT_CHARS = 40000  # of an uploaded document; a CV is far shorter


def _ai():
    return get_integrations().ai


def _system(language: str) -> str:
    return prompts.render("cv_system", language=prompts.language_name(language))


def check_ai_budget(user_id: str) -> None:
    """Refuses a model call (429) once the account has used up its rolling minute, hour or day budget. Without this
    an account could run up unlimited model costs."""
    s = get_settings()
    try:
        for name, limit, window in (("m", s.ai_jobs_per_minute, 60), ("h", s.ai_jobs_per_hour, 3600),
                                    ("d", s.ai_jobs_per_day, 86400)):
            if limit > 0:
                rate_limiter.check(f"ai_{name}:{user_id}", limit, window=window)
    except ApiError as exc:
        raise ApiError(429, "ai_rate_limited", "too many AI requests, try again later") from exc


def _call(fn, **kwargs) -> CvData:
    """One model call. A failure of the model or its service is the customer's 502, not a crash."""
    try:
        return fn(**kwargs).to_cv()
    except ApiError:
        raise
    except Exception as exc:  # noqa: BLE001
        log.exception("AI call failed")
        raise ApiError(502, "ai_failed", "the text could not be written, try again") from exc


def generate_from_brief(brief: str, language: str) -> CvData:
    return _call(_ai().generate_cv, system=_system(language), user=prompts.render("cv_generate", brief=brief))


def extract_from_document(text: str, language: str) -> CvData:
    return _call(_ai().extract_cv, system=_system(language), user=prompts.render("cv_extract", document=text[:MAX_TEXT_CHARS]))


def draft_section(cv: CvData, section: str, notes: str, language: str) -> CvData:
    """Rewrites one section from the person's notes and returns the CV with only that section changed."""
    if section not in DRAFTABLE:
        raise ValueError(f"section cannot be drafted: {section}")
    fields = SECTION_FIELDS[section]
    person = cv.model_dump(include={"full_name", "title"}, exclude_none=True)
    current = cv.model_dump(mode="json", include=set(fields))
    user = prompts.render(
        "cv_section",
        section=section,
        person_json=json.dumps(person, ensure_ascii=False),
        current_json=json.dumps(current, ensure_ascii=False),
        notes=notes,
    )
    drafted = _call(_ai().draft_cv_section, system=_system(language), user=user, section=section)
    for field in fields:  # the model must not change anything outside this section
        setattr(cv, field, getattr(drafted, field))
    return normalise(cv)
