"""CV persistence: the CV lives in the `data` JSON column of its `exposes` row. Thin layer between the CV router
and the stored document."""
from sqlalchemy.orm import Session, object_session

from app.cv import CvData, new_cv, normalise
from app.db import utcnow
from app.errors import ApiError
from app.models import Expose
from app.repositories import exposes as repo

DEFAULT_THEME = "classic"


def photo_id(e: Expose) -> str | None:
    """The uploaded portrait's file id. It lives in the files table, not in the document, so it survives AI
    rewrites and a duplicate gets its own copy."""
    db = object_session(e)
    f = next(iter(repo.list_files(db, e.id, ("cv_photo",))), None) if db is not None else None
    return f.id if f else None


def get_cv(e: Expose) -> CvData:
    cv = CvData.model_validate(e.data) if (e.data or {}).get("kind") == "cv" else new_cv()
    cv.photo = photo_id(e)
    return cv


def save_cv(db: Session, e: Expose, cv: CvData) -> CvData:
    if e.status == "downloaded":
        raise ApiError(409, "expose_locked")
    e.data = cv.model_dump(mode="json", exclude={"photo"})
    e.title = cv.full_name or e.title
    e.updated_at = utcnow()
    db.commit()
    cv.photo = photo_id(e)
    return cv


def set_theme(db: Session, e: Expose, theme: str) -> CvData:
    cv = get_cv(e)
    cv.theme = theme
    return save_cv(db, e, cv)


def missing_required(cv: CvData) -> list[str]:
    """A CV is ready to export when it has a name and at least one job or one education entry."""
    missing: list[str] = []
    if not (cv.full_name or "").strip():
        missing.append("full_name")
    if not cv.experience and not cv.education:
        missing.append("experience")
    return missing


def render_data(e: Expose, *, token: str, watermark: bool) -> dict:
    """Payload for the render route / PDF renderer (CV + theme), under a render token. The photo URL carries the
    token, because the renderer has no session."""
    cv = normalise(get_cv(e))
    return {"kind": "cv", "cv": cv.model_dump(mode="json"), "theme": cv.theme or DEFAULT_THEME, "language": e.language,
            "photo_url": f"/api/files/{cv.photo}?token={token}" if cv.photo else None, "watermark": watermark}
