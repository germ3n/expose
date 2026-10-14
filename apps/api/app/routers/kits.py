"""Application kit endpoints (app/kit.py): create one from a CV or an uploaded resume, edit the job and the texts,
and have the AI write them. Payment, download, duplicate and delete are the document endpoints (routers/exposes.py)."""
from fastapi import APIRouter, Depends, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import FileUpload, read_upload, verified_user
from app.errors import ApiError
from app.kit import KitData, KitIn, is_kit
from app.models import Expose, User
from app.schemas import ErrorResponse, ExposeOut, KitCreateIn, KitSourceIn
from app.services import cv_gen, kit_svc
from app.services import exposes as svc
from app.services.pdf_text import pdf_text

router = APIRouter(tags=["kits"])
ERR = {404: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}
AI_ERR = {**ERR, 422: {"model": ErrorResponse}, 429: {"model": ErrorResponse}, 502: {"model": ErrorResponse}}


def _kit(db: Session, user: User, kit_id: str) -> Expose:
    e = svc.get_owned(db, user, kit_id)
    if not is_kit(e.data):
        raise ApiError(404, "expose_not_found")
    return e


def _cv(db: Session, user: User, cv_id: str) -> Expose:
    """A CV of this account (a kit is not a valid source)."""
    e = svc.get_owned(db, user, cv_id)
    if is_kit(e.data):
        raise ApiError(404, "expose_not_found")
    return e


@router.post("/kits", status_code=201, response_model=ExposeOut, responses=ERR)
def create_kit(body: KitCreateIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """A new application kit, made from one of the account's CVs (or empty, for an uploaded resume)."""
    source = _cv(db, user, body.cv_id) if body.cv_id else None
    e = svc.create(db, user, body.language or (source.language if source else None))
    kit_svc.start(db, e, source)
    return svc.to_out(db, e)


@router.get("/exposes/{kit_id}/kit", response_model=KitData, responses=ERR)
def get_kit(kit_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return kit_svc.get_kit(_kit(db, user, kit_id))


@router.put("/exposes/{kit_id}/kit", response_model=KitData, responses=ERR)
def put_kit(kit_id: str, body: KitIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Saves the job and the texts as edited. The CV snapshot is only changed by the source endpoints."""
    return kit_svc.save(db, _kit(db, user, kit_id), body)


@router.put("/exposes/{kit_id}/kit/source", response_model=KitData, responses=ERR)
def set_source(kit_id: str, body: KitSourceIn, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Takes a fresh copy of one of the account's CVs as the kit's CV."""
    e = _kit(db, user, kit_id)
    svc.ensure_editable(e)
    return kit_svc.set_source(db, e, _cv(db, user, body.cv_id))


@router.post("/exposes/{kit_id}/kit/resume", response_model=KitData, responses=AI_ERR)
def upload_resume(kit_id: str, file: UploadFile = FileUpload, user: User = Depends(verified_user),
                  db: Session = Depends(get_db)):
    """An existing resume as PDF: read into the kit's CV (it does not become a CV document of its own)."""
    e = _kit(db, user, kit_id)
    svc.ensure_editable(e)
    text = pdf_text(read_upload(file, get_settings().max_upload_mb * 1024 * 1024))
    cv_gen.check_ai_budget(user.id)
    return kit_svc.set_cv(db, e, cv_gen.extract_from_document(text, e.language))


@router.post("/exposes/{kit_id}/kit/generate", response_model=KitData, responses=AI_ERR)
def generate(kit_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Writes cover letter, 30-60-90 day plan and LinkedIn messages (replacing earlier texts of this kit)."""
    e = _kit(db, user, kit_id)
    svc.ensure_editable(e)
    cv_gen.check_ai_budget(user.id)
    return kit_svc.generate(db, e)
