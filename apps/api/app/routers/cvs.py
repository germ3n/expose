"""CV content endpoints. The CV lives in the exposé's `data` column (app/services/cv_svc.py); drafting runs through
the AI client (app/services/cv_gen.py), which falls back to a deterministic fake without a key."""
from fastapi import APIRouter, Depends, Query, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.cv import DRAFTABLE, CvData
from app.db import get_db
from app.deps import FileUpload, read_upload, verified_user
from app.errors import ApiError
from app.models import User
from app.repositories import exposes as repo
from app.schemas import CvGenerateIn, CvSectionDraftIn, ErrorResponse
from app.security import check_render_token
from app.services import cv_gen, cv_svc, files
from app.services import exposes as svc
from app.services.pdf_text import pdf_text

router = APIRouter()
ERR = {404: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}
AI_ERR = {**ERR, 429: {"model": ErrorResponse}, 502: {"model": ErrorResponse}}


@router.get("/exposes/{expose_id}/cv", response_model=CvData, responses=ERR)
def get_cv(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return cv_svc.get_cv(svc.get_owned(db, user, expose_id))


@router.put("/exposes/{expose_id}/cv", response_model=CvData, responses=ERR)
def put_cv(expose_id: str, body: CvData, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Full replace: the wizard saves the CV the person edited by hand (rows may still be half-typed, so the
    stored document is not normalised here; empty rows are dropped when the page is rendered)."""
    return cv_svc.save_cv(db, svc.get_owned(db, user, expose_id), body)


@router.post("/exposes/{expose_id}/cv/generate", response_model=CvData, responses=AI_ERR)
def generate_cv(expose_id: str, body: CvGenerateIn, user: User = Depends(verified_user),
                db: Session = Depends(get_db)):
    """A whole CV from the person's notes, or extracted from the text of an existing CV."""
    e = svc.get_owned(db, user, expose_id)
    svc.ensure_editable(e)
    cv_gen.check_ai_budget(user.id)
    cv = (cv_gen.generate_from_brief if body.mode == "brief" else cv_gen.extract_from_document)(body.text, e.language)
    old = cv_svc.get_cv(e)
    cv.theme, cv.accent, cv.font = old.theme, old.accent, old.font  # a rewrite keeps the chosen look
    return cv_svc.save_cv(db, e, cv)


@router.post("/exposes/{expose_id}/cv/section", response_model=CvData, responses=AI_ERR)
def draft_section(expose_id: str, body: CvSectionDraftIn, user: User = Depends(verified_user),
                  db: Session = Depends(get_db)):
    """Draft or redraft one section from the person's notes, keeping the rest of the CV."""
    if body.section not in DRAFTABLE:
        raise ApiError(422, "validation_error")
    e = svc.get_owned(db, user, expose_id)
    svc.ensure_editable(e)
    cv_gen.check_ai_budget(user.id)
    cv = cv_gen.draft_section(cv_svc.get_cv(e), body.section, body.notes, e.language)
    return cv_svc.save_cv(db, e, cv)


@router.put("/exposes/{expose_id}/cv/theme", response_model=CvData, responses=ERR)
def set_theme(expose_id: str, theme: str = Query(max_length=32), user: User = Depends(verified_user),
              db: Session = Depends(get_db)):
    return cv_svc.set_theme(db, svc.get_owned(db, user, expose_id), theme)


@router.get("/exposes/{expose_id}/cv/render-data")
def cv_render_data(expose_id: str, token: str = Query(...), db: Session = Depends(get_db)):
    """Internal: the Chromium render route fetches the CV + theme with a render token (no session)."""
    e = repo.get(db, expose_id)
    if e is None or not check_render_token(expose_id, token):
        raise ApiError(404, "expose_not_found")
    # the render route is only ever opened by the authorised PDF renderer (valid render token), so it is always
    # a clean render; the preview watermark belongs to the live preview, not the PDF.
    return cv_svc.render_data(e, token=token, watermark=False)


@router.post("/exposes/{expose_id}/cv/upload", response_model=CvData, responses=AI_ERR)
def upload_cv(expose_id: str, file: UploadFile = FileUpload, user: User = Depends(verified_user),
              db: Session = Depends(get_db)):
    """Build a CV from an uploaded PDF (an old CV or a profile export): its text -> extract -> CV."""
    e = svc.get_owned(db, user, expose_id)
    svc.ensure_editable(e)
    text = pdf_text(read_upload(file, get_settings().max_upload_mb * 1024 * 1024))
    cv_gen.check_ai_budget(user.id)
    cv = cv_gen.extract_from_document(text, e.language)
    old = cv_svc.get_cv(e)
    cv.theme, cv.accent, cv.font = old.theme, old.accent, old.font  # a rewrite keeps the chosen look
    return cv_svc.save_cv(db, e, cv)


@router.put("/exposes/{expose_id}/cv/photo", response_model=CvData, responses=ERR)
def set_photo(expose_id: str, file: UploadFile = FileUpload, user: User = Depends(verified_user),
              db: Session = Depends(get_db)):
    """The portrait shown on the CV (JPEG, PNG or WEBP). Replaces an earlier one."""
    e = svc.get_owned(db, user, expose_id)
    files.set_cv_photo(db, user, e, read_upload(file, get_settings().max_image_mb * 1024 * 1024), file.filename)
    return cv_svc.get_cv(e)


@router.delete("/exposes/{expose_id}/cv/photo", response_model=CvData, responses=ERR)
def remove_photo(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    files.set_cv_photo(db, user, e, None)
    return cv_svc.get_cv(e)
