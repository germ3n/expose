"""Documents (CVs and application kits): list, create, duplicate, delete, pay, download. The content endpoints are in
routers/cvs.py and routers/kits.py."""
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import optional_user, verified_user
from app.errors import ApiError
from app.models import User
from app.repositories import exposes as repo
from app.routers.profile import image_response
from app.schemas import CheckoutOut, ErrorResponse, ExposeCreate, ExposeOut, ExposeSummary
from app.security import check_render_token
from app.services import billing, downloads
from app.services import exposes as svc

router = APIRouter(tags=["exposes"])
ERR = {404: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}
PDF = {200: {"content": {"application/pdf": {}}}, 402: {"model": ErrorResponse}, 409: {"model": ErrorResponse}}


def _pdf(content: bytes, filename: str) -> Response:
    return Response(content, media_type="application/pdf", headers={
        "Content-Disposition": f'attachment; filename="{filename}"', "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"})


@router.get("/exposes", response_model=list[ExposeSummary])
def list_exposes(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return [svc.summary(e) for e in repo.list_for_user(db, user.id)]


@router.post("/exposes", status_code=201, response_model=ExposeOut)
def create_expose(body: ExposeCreate | None = None, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.create(db, user, body.language if body else None)
    return svc.to_out(db, e)


@router.get("/exposes/{expose_id}", response_model=ExposeOut, responses=ERR)
def get_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return svc.to_out(db, svc.get_owned(db, user, expose_id))


@router.delete("/exposes/{expose_id}", status_code=204, responses=ERR)
def delete_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    svc.delete(db, svc.get_owned(db, user, expose_id))
    return Response(status_code=204)


@router.post("/exposes/{expose_id}/duplicate", status_code=201, response_model=ExposeOut, responses=ERR)
def duplicate_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return svc.to_out(db, svc.duplicate(db, user, svc.get_owned(db, user, expose_id)))


@router.get("/files/{file_id}", responses={200: {"content": {"image/*": {}}}, 404: {"model": ErrorResponse}})
def get_file(file_id: str, token: str | None = Query(None), user: User | None = Depends(optional_user),
             db: Session = Depends(get_db)):
    """The photo on a CV: for its owner (session), or for the PDF renderer (short-lived render token)."""
    f = repo.get_file(db, file_id)
    if f is None or f.kind != "cv_photo":
        raise ApiError(404, "file_not_found")
    e = repo.get(db, f.expose_id)
    allowed = e is not None and ((user is not None and e.user_id == user.id) or check_render_token(e.id, token))
    if not allowed:
        raise ApiError(404, "file_not_found")
    return image_response(f.storage_key)


@router.get("/exposes/{expose_id}/render-data")
def render_data(expose_id: str, token: str = Query(...), db: Session = Depends(get_db)):
    """Internal: the Chromium render route fetches what to draw (a CV, or an application kit) with a render token
    (no session). The route is only ever opened by the authorised PDF renderer, so it is always a clean render; the
    preview watermark belongs to the live preview, not the PDF."""
    e = repo.get(db, expose_id)
    if e is None or not check_render_token(expose_id, token):
        raise ApiError(404, "expose_not_found")
    return downloads.render_payload(e, token)


@router.post("/exposes/{expose_id}/checkout", response_model=CheckoutOut, responses={**ERR, 422: {"model": ErrorResponse}})
def checkout(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    return billing.checkout_expose(db, user, e, downloads.missing_required(e))


@router.post("/exposes/{expose_id}/download", responses=PDF)
def download_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    content, name = downloads.download(db, user, svc.get_owned(db, user, expose_id))
    return _pdf(content, name)


@router.get("/exposes/{expose_id}/download", responses=PDF)
def redownload_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    content, name = downloads.redownload(db, user, svc.get_owned(db, user, expose_id))
    return _pdf(content, name)
