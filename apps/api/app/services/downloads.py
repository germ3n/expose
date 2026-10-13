"""Download: entitlement check (paid or plan quota), lock, PDF generation. The clean PDF never leaves
this module without payment/quota; previews of unpaid exposés are watermarked and never produce a PDF."""
import uuid

from sqlalchemy.orm import Session

from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, ExposeFile, User
from app.repositories import exposes as repo
from app.schemas import HtmlExportOut, PreviewOut, RenderOut
from app.security import make_render_token
from app.services import billing, deck_svc, regions
from app.services import exposes as expose_service


def preview(db: Session, user: User, e: Expose) -> PreviewOut:
    """hide_address applied. Watermarked until the exposé is paid for; no request flag can switch it off."""
    return PreviewOut(
        expose=expose_service.to_out(db, e, public=True),
        watermark=not is_paid(e),
        brand=expose_service.brand_out(db, user.id),
    )


def is_paid(e: Expose) -> bool:
    return e.status in ("purchased", "downloaded")


def render_data(db: Session, e: Expose, token: str) -> RenderOut:
    suffix = f"?token={token}"
    return RenderOut(
        expose=expose_service.to_out(db, e, public=True, url_suffix=suffix),
        brand=expose_service.brand_out(db, e.user_id, expose_id=e.id, url_suffix=suffix),
    )


def _is_deck(e: Expose) -> bool:
    return "slides" in (e.data or {})


def _render_pdf(db: Session, e: Expose) -> bytes:
    token = make_render_token(e.id)
    payload = deck_svc.render_data(e, watermark=False) if _is_deck(e) else render_data(db, e, token).model_dump(mode="json")
    pdf = get_integrations().pdf.render(expose_id=e.id, token=token, payload=payload)
    if not pdf.startswith(b"%PDF"):
        raise ApiError(500, "render_failed")
    return pdf


def _stored_pdf(db: Session, e: Expose) -> ExposeFile | None:
    return next(iter(repo.list_files(db, e.id, ("render",))), None)


def download(db: Session, user: User, e: Expose) -> tuple[bytes, str]:
    storage = get_integrations().storage
    filename = f"expose-{e.id[:8]}.pdf"
    if e.status == "downloaded":
        stored = _stored_pdf(db, e)
        if stored and storage.exists(stored.storage_key):
            return storage.get(stored.storage_key), filename
        pdf = _render_pdf(db, e)  # lost blob: regenerate from the (immutable) data
        _store(db, e, pdf)
        db.commit()
        return pdf, filename

    via_plan = via_free = False
    if e.status != "purchased":
        if billing.quota_available(db, user.id):
            via_plan = True
        elif billing.free_remaining(db, user.id) > 0:
            via_free = True
        else:
            raise ApiError(402, "payment_required")
    missing = deck_svc.missing_required(deck_svc.get_deck(e)) if _is_deck(e) else regions.missing_required(e.data or {}, e.region)
    if missing:
        raise ApiError(422, "missing_required_fields", fields={k: "required" for k in missing})

    pdf = _render_pdf(db, e)
    if via_plan and not billing.consume_quota(db, user.id):
        db.rollback()
        raise ApiError(402, "payment_required")
    if via_free and not billing.consume_free(db, user.id):
        db.rollback()
        raise ApiError(402, "payment_required")
    _store(db, e, pdf)
    now = utcnow()
    if via_plan or via_free:
        e.paid_with_plan = via_plan
        e.purchased_at = now
    e.status = "downloaded"
    e.first_downloaded_at = now
    e.updated_at = now
    db.commit()
    return pdf, filename


def _store(db: Session, e: Expose, pdf: bytes) -> None:
    key = f"users/{e.user_id}/exposes/{e.id}/render-{uuid.uuid4().hex[:8]}.pdf"
    get_integrations().storage.put(key, pdf, "application/pdf")
    for old in repo.list_files(db, e.id, ("render",)):
        get_integrations().storage.delete(old.storage_key)
        db.delete(old)
    db.add(ExposeFile(expose_id=e.id, kind="render", storage_key=key, content_type="application/pdf",
                      original_name="expose.pdf", size=len(pdf)))


def redownload(db: Session, user: User, e: Expose) -> tuple[bytes, str]:
    if e.status != "downloaded":
        raise ApiError(409, "expose_not_downloaded")
    return download(db, user, e)


def html_export(e: Expose) -> HtmlExportOut:
    """Access for the HTML export. Same entitlement as the PDF (paid, or already downloaded), but it neither consumes
    quota nor locks the exposé: the clean document only leaves the API once it has been paid for."""
    if not is_paid(e):
        raise ApiError(402, "payment_required")
    return HtmlExportOut(token=make_render_token(e.id), filename=f"expose-{e.id[:8]}.html")
