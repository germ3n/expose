"""CV document logic: create, duplicate, delete, lock, serialization. The table is still called `exposes` (the
product's first version made property brochures); a row is one CV, its content lives in `data` (app/cv.py)."""
import copy
import uuid

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.kit import is_kit
from app.models import Expose, ExposeFile, User
from app.repositories import exposes as repo
from app.schemas import ExposeOut, ExposeSummary
from app.security import rate_limiter
from app.services import billing


def file_url(file_id: str) -> str:
    return f"/api/files/{file_id}"


# ---- access / lock ---------------------------------------------------------------------------------
def get_owned(db: Session, user: User, expose_id: str) -> Expose:
    e = repo.get_owned(db, user.id, expose_id)
    if e is None:
        raise ApiError(404, "expose_not_found")
    return e


def is_locked(e: Expose) -> bool:
    return e.status == "downloaded"


def ensure_editable(e: Expose) -> None:
    if is_locked(e):
        raise ApiError(409, "expose_locked", "the document was downloaded and can no longer be changed")


# ---- create / duplicate / delete ---------------------------------------------------------------------
def check_create_rate(user: User) -> None:
    """Counted per account in the shared rate-limit table, so deleting CVs does not win the slots back."""
    s = get_settings()
    try:
        if s.exposes_per_hour > 0:
            rate_limiter.check(f"expose_create_h:{user.id}", s.exposes_per_hour, window=3600)
        if s.exposes_per_day > 0:
            rate_limiter.check(f"expose_create_d:{user.id}", s.exposes_per_day, window=86400)
    except ApiError as exc:
        raise ApiError(429, "expose_rate_limited", "too many new CVs, try again later") from exc


def create(db: Session, user: User, language: str | None) -> Expose:
    check_create_rate(user)
    e = Expose(user_id=user.id, language=language or user.locale, region=user.region, status="draft",
               data={}, field_sources={}, style={}, created_at=utcnow(), updated_at=utcnow())
    db.add(e)
    db.commit()
    return e


def duplicate(db: Session, user: User, src: Expose) -> Expose:
    """A new draft with the same content and its own copy of the photo."""
    check_create_rate(user)
    storage = get_integrations().storage
    e = Expose(user_id=user.id, language=src.language, region=src.region, status="draft", title=src.title,
               data=copy.deepcopy(src.data), field_sources={}, style={})
    db.add(e)
    db.flush()
    for f in repo.list_files(db, src.id, ("cv_photo",)):
        ext = f.storage_key.rsplit(".", 1)[-1]
        key = f"users/{user.id}/exposes/{e.id}/{uuid.uuid4()}.{ext}"
        storage.put(key, storage.get(f.storage_key), f.content_type)
        db.add(ExposeFile(expose_id=e.id, kind=f.kind, storage_key=key, content_type=f.content_type,
                          original_name=f.original_name, size=f.size))
    db.commit()
    return e


def delete(db: Session, e: Expose) -> None:
    if e.status != "draft":
        raise ApiError(409, "expose_locked", "only drafts can be deleted")
    purge(db, e)
    db.commit()


def purge(db: Session, e: Expose) -> None:
    """Remove stored blobs and the DB row (cascades to its files)."""
    get_integrations().storage.delete_prefix(f"users/{e.user_id}/exposes/{e.id}")
    db.delete(e)


# ---- serialization --------------------------------------------------------------------------------------
def summary(e: Expose) -> ExposeSummary:
    return ExposeSummary(id=e.id, title=e.title, status=e.status, language=e.language,  # type: ignore[arg-type]
                         kind="kit" if is_kit(e.data) else "cv",
                         created_at=e.created_at, updated_at=e.updated_at, locked=is_locked(e))


def can_download(db: Session, e: Expose) -> bool:
    if e.status in ("purchased", "downloaded"):
        return True
    return billing.can_pay_without_checkout(db, e.user_id)


def to_out(db: Session, e: Expose) -> ExposeOut:
    return ExposeOut(**summary(e).model_dump(), can_download=can_download(db, e))
