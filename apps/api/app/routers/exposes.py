from fastapi import APIRouter, Depends, Form, Query, Response, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import FileUpload, optional_user, read_upload, verified_user
from app.errors import ApiError
from app.models import User
from app.repositories import exposes as repo
from app.repositories import users as users_repo
from app.routers.profile import image_response
from app.schemas import (
    CheckoutIn,
    CheckoutOut,
    DesignGenerateIn,
    DesignOptionsIn,
    DesignPalettesOut,
    DesignSpec,
    ErrorResponse,
    ExposeCreate,
    ExposeOut,
    ExposePatch,
    ExposeSummary,
    FileOrderIn,
    FileOut,
    HtmlExportOut,
    ImportUrlIn,
    JobRef,
    LocationItem,
    LocationItemIn,
    PreviewOut,
    RenderOut,
    StyleModel,
    TextGenerateIn,
)
from app.security import check_render_token
from app.services import billing, downloads, extraction, files, listing_import, location, texts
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
    return [svc.summary(db, e) for e in repo.list_for_user(db, user.id)]


@router.post("/exposes", status_code=201, response_model=ExposeOut)
def create_expose(body: ExposeCreate | None = None, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.create(db, user, body.language if body else None)
    return svc.to_out(db, e)


@router.get("/exposes/{expose_id}", response_model=ExposeOut, responses=ERR)
def get_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return svc.to_out(db, svc.get_owned(db, user, expose_id))


@router.patch("/exposes/{expose_id}", response_model=ExposeOut, responses=ERR)
def patch_expose(expose_id: str, body: ExposePatch, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    svc.patch(db, user, e, body)
    return svc.to_out(db, e)


@router.delete("/exposes/{expose_id}", status_code=204, responses=ERR)
def delete_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    svc.delete(db, svc.get_owned(db, user, expose_id))
    return Response(status_code=204)


@router.post("/exposes/{expose_id}/duplicate", status_code=201, response_model=ExposeOut, responses=ERR)
def duplicate_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return svc.to_out(db, svc.duplicate(db, user, svc.get_owned(db, user, expose_id)))


# ---- async jobs -------------------------------------------------------------------------------------
@router.post("/exposes/{expose_id}/source-pdf", response_model=JobRef, responses=ERR)
def upload_source_pdf(expose_id: str, file: UploadFile = FileUpload, user: User = Depends(verified_user),
                      db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    svc.ensure_editable(e)
    data = read_upload(file, get_settings().max_upload_mb * 1024 * 1024)
    return JobRef(job_id=extraction.upload_source_pdf(db, user, e, data, file.filename))


@router.post("/exposes/{expose_id}/import-url", response_model=JobRef,
             responses={**ERR, 422: {"model": ErrorResponse}, 429: {"model": ErrorResponse}})
def import_listing_url(expose_id: str, body: ImportUrlIn, user: User = Depends(verified_user),
                       db: Session = Depends(get_db)):
    """Read the facts (and photos) of the user's own listing from its public web page."""
    e = svc.get_owned(db, user, expose_id)
    return JobRef(job_id=listing_import.request_import(db, user, e, body.url, body.images))


@router.post("/exposes/{expose_id}/location/items", status_code=201, response_model=LocationItem, responses=ERR)
def add_location_item(expose_id: str, body: LocationItemIn, user: User = Depends(verified_user),
                      db: Session = Depends(get_db)):
    row = location.add_item(db, svc.get_owned(db, user, expose_id), body.category, body.name, body.distance_m)
    return LocationItem(id=row.id, name=row.name, distance_m=row.distance_m, lat=None, lng=None, custom=True)


@router.delete("/exposes/{expose_id}/location/items/{item_id}", status_code=204, responses=ERR)
def remove_location_item(expose_id: str, item_id: str, user: User = Depends(verified_user),
                         db: Session = Depends(get_db)) -> Response:
    location.remove_item(db, svc.get_owned(db, user, expose_id), item_id)
    return Response(status_code=204)


@router.post("/exposes/{expose_id}/location/analyze", response_model=JobRef,
             responses={**ERR, 429: {"model": ErrorResponse}})
def analyze_location(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return JobRef(job_id=location.request_analysis(db, user, svc.get_owned(db, user, expose_id)))


@router.post("/exposes/{expose_id}/texts/generate", response_model=JobRef, responses=ERR)
def generate_texts(expose_id: str, body: TextGenerateIn, user: User = Depends(verified_user),
                   db: Session = Depends(get_db)):
    return JobRef(job_id=texts.request_generation(db, user, svc.get_owned(db, user, expose_id), body))


@router.post("/exposes/{expose_id}/design", response_model=StyleModel, responses=ERR)
def generate_design(expose_id: str, body: DesignGenerateIn | None = None, user: User = Depends(verified_user),
                    db: Session = Depends(get_db)):
    """Generate a new, unique design for this exposé (AI when configured, procedural otherwise)."""
    e = svc.get_owned(db, user, expose_id)
    return StyleModel.model_validate(svc.regenerate_design(db, user, e, seed=body.seed if body else None))


@router.post("/exposes/{expose_id}/design/options", response_model=list[DesignSpec], responses=ERR)
def design_options(expose_id: str, body: DesignOptionsIn | None = None, user: User = Depends(verified_user),
                   db: Session = Depends(get_db)):
    """A handful of distinct procedural designs to choose from. Nothing is stored until one is selected."""
    e = svc.get_owned(db, user, expose_id)
    return svc.design_options(db, user, e, count=body.count if body else 6,
                              palette=body.palette.model_dump() if body and body.palette else None,
                              round_=body.round if body else 0)


@router.get("/design/palettes", response_model=DesignPalettesOut)
def design_palettes(user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Ready-made colour palettes and the broker's own colours, for the first step of a new exposé."""
    return svc.design_palettes(db, user)


@router.post("/exposes/{expose_id}/design/select", response_model=StyleModel, responses=ERR)
def select_design(expose_id: str, body: DesignSpec, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    return StyleModel.model_validate(svc.select_design(db, user, e, body))


# ---- files -------------------------------------------------------------------------------------------
@router.post("/exposes/{expose_id}/files", response_model=FileOut, status_code=200, responses=ERR)
def upload_expose_file(expose_id: str, file: UploadFile = FileUpload, kind: str = Form(...),
                       user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    svc.ensure_editable(e)
    data = read_upload(file, get_settings().max_image_mb * 1024 * 1024)
    return files.add_expose_image(db, user, e, kind, data, file.filename)


@router.patch("/exposes/{expose_id}/files", response_model=list[FileOut], responses=ERR)
def reorder_expose_files(expose_id: str, body: FileOrderIn, user: User = Depends(verified_user),
                         db: Session = Depends(get_db)):
    return files.reorder(db, svc.get_owned(db, user, expose_id), body)


@router.put("/exposes/{expose_id}/footer-logo", response_model=ExposeOut, responses=ERR)
def set_footer_logo(expose_id: str, file: UploadFile = FileUpload, user: User = Depends(verified_user),
                    db: Session = Depends(get_db)):
    """A logo of this exposé for the page footers (the cover keeps the profile logo)."""
    e = svc.get_owned(db, user, expose_id)
    files.set_footer_logo(db, user, e, read_upload(file, get_settings().max_image_mb * 1024 * 1024), file.filename)
    return svc.to_out(db, e)


@router.delete("/exposes/{expose_id}/footer-logo", response_model=ExposeOut, responses=ERR)
def remove_footer_logo(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    e = svc.get_owned(db, user, expose_id)
    files.set_footer_logo(db, user, e, None)
    return svc.to_out(db, e)


@router.delete("/exposes/{expose_id}/files/{file_id}", status_code=204, responses=ERR)
def delete_expose_file(expose_id: str, file_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    files.delete_file(db, svc.get_owned(db, user, expose_id), file_id)
    return Response(status_code=204)


@router.get("/files/{file_id}", responses={200: {"content": {"image/*": {}}}, 404: {"model": ErrorResponse}})
def get_file(file_id: str, token: str | None = Query(None), user: User | None = Depends(optional_user),
             db: Session = Depends(get_db)):
    """Authenticated file delivery (owner session, or the short-lived render token for the PDF worker)."""
    f = repo.get_file(db, file_id)
    if f is None or f.kind not in ("photo", "floorplan", "footer_logo"):
        raise ApiError(404, "file_not_found")
    e = repo.get(db, f.expose_id)
    allowed = e is not None and ((user is not None and e.user_id == user.id) or check_render_token(e.id, token))
    if not allowed:
        raise ApiError(404, "file_not_found")
    return image_response(f.storage_key)


@router.get("/exposes/{expose_id}/brand/{which}", responses={200: {"content": {"image/*": {}}}})
def get_brand_image(expose_id: str, which: str, token: str | None = Query(None),
                    user: User | None = Depends(optional_user), db: Session = Depends(get_db)):
    e = repo.get(db, expose_id)
    if e is None or which not in ("logo", "photo") or not (
        (user is not None and e.user_id == user.id) or check_render_token(e.id, token)
    ):
        raise ApiError(404, "file_not_found")
    p = users_repo.get_profile(db, e.user_id)
    key = p.logo_key if which == "logo" else p.photo_key
    if not key:
        raise ApiError(404, "file_not_found")
    return image_response(key)


# ---- preview / checkout / download ---------------------------------------------------------------------
@router.get("/exposes/{expose_id}/preview", response_model=PreviewOut, responses=ERR)
def preview_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    return downloads.preview(db, user, svc.get_owned(db, user, expose_id))


@router.get("/exposes/{expose_id}/render-data", response_model=RenderOut, responses=ERR, include_in_schema=True)
def render_data(expose_id: str, token: str = Query(...), db: Session = Depends(get_db)):
    """Internal: used by the Chromium worker via the frontend route /render/{id}?token=..."""
    e = repo.get(db, expose_id)
    if e is None or not check_render_token(expose_id, token):
        raise ApiError(404, "expose_not_found")
    return downloads.render_data(db, e, token)


@router.post("/exposes/{expose_id}/checkout", response_model=CheckoutOut, responses={**ERR, 422: {"model": ErrorResponse}})
def checkout(expose_id: str, body: CheckoutIn | None = None, user: User = Depends(verified_user),
             db: Session = Depends(get_db)):
    from app.services import regions

    e = svc.get_owned(db, user, expose_id)
    waiver = bool(body and body.withdrawal_waiver)
    return billing.checkout_expose(db, user, e, regions.missing_required(e.data or {}, e.region), waiver)


@router.post("/exposes/{expose_id}/download", responses=PDF)
def download_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    content, name = downloads.download(db, user, svc.get_owned(db, user, expose_id))
    return _pdf(content, name)


@router.post("/exposes/{expose_id}/html-export", response_model=HtmlExportOut, responses=ERR)
def html_export(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    """Token for /render/{id}?token=...; the web app turns that page into a self-contained .html file."""
    return downloads.html_export(svc.get_owned(db, user, expose_id))


@router.get("/exposes/{expose_id}/download", responses=PDF)
def redownload_expose(expose_id: str, user: User = Depends(verified_user), db: Session = Depends(get_db)):
    content, name = downloads.redownload(db, user, svc.get_owned(db, user, expose_id))
    return _pdf(content, name)

