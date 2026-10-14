"""Download: entitlement check (paid, plan allowance or free document), lock, PDF generation. The PDF never leaves
this module without one of them. A document is a CV or an application kit (app/kit.py)."""
import uuid

from sqlalchemy.orm import Session

from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.kit import is_kit
from app.models import Expose, ExposeFile, User
from app.repositories import exposes as repo
from app.security import make_render_token
from app.services import billing, cv_svc, kit_svc


def render_payload(e: Expose, token: str) -> dict:
    """What the render route draws: a CV, or a kit (cover letter, plan, messages)."""
    return kit_svc.render_data(e) if is_kit(e.data) else cv_svc.render_data(e, token=token, watermark=False)


def missing_required(e: Expose) -> list[str]:
    return kit_svc.missing_required(kit_svc.get_kit(e)) if is_kit(e.data) else cv_svc.missing_required(cv_svc.get_cv(e))


def _render_pdf(db: Session, e: Expose) -> bytes:
    token = make_render_token(e.id)
    payload = render_payload(e, token)
    pdf = get_integrations().pdf.render(expose_id=e.id, token=token, payload=payload)
    if not pdf.startswith(b"%PDF"):
        raise ApiError(500, "render_failed")
    return pdf


def _stored_pdf(db: Session, e: Expose) -> ExposeFile | None:
    return next(iter(repo.list_files(db, e.id, ("render",))), None)


def download(db: Session, user: User, e: Expose) -> tuple[bytes, str]:
    storage = get_integrations().storage
    filename = f"{'application' if is_kit(e.data) else 'cv'}-{e.id[:8]}.pdf"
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
    missing = missing_required(e)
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
                      original_name="application.pdf" if is_kit(e.data) else "cv.pdf", size=len(pdf)))


def redownload(db: Session, user: User, e: Expose) -> tuple[bytes, str]:
    if e.status != "downloaded":
        raise ApiError(409, "expose_not_downloaded")
    return download(db, user, e)
