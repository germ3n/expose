"""Uploads: image validation/normalisation, expose files (photos/floorplans), profile logo/photo, ordering."""
import io
import uuid

from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.errors import ApiError
from app.integrations.registry import get_integrations
from app.models import Expose, ExposeFile, User
from app.repositories import exposes as repo
from app.repositories import users as users_repo
from app.schemas import FileOrderIn, FileOut
from app.services import exposes as expose_service

Image.MAX_IMAGE_PIXELS = 80_000_000
_FORMATS = {"JPEG": ("image/jpeg", "jpg"), "PNG": ("image/png", "png"), "WEBP": ("image/webp", "webp")}
MAX_SIDE = 2560


def normalize_image(data: bytes) -> tuple[bytes, str, str]:
    """Validates the upload is a real JPEG/PNG/WEBP, strips metadata, downsizes. Returns (bytes, mime, ext)."""
    if len(data) > get_settings().max_image_mb * 1024 * 1024:
        raise ApiError(413, "file_too_large")
    try:
        img = Image.open(io.BytesIO(data))
        fmt = img.format or ""
        if fmt not in _FORMATS:
            raise ApiError(422, "unsupported_file_type")
        img = ImageOps.exif_transpose(img)
        img.thumbnail((MAX_SIDE, MAX_SIDE))
        out = io.BytesIO()
        save_kwargs = {"quality": 88} if fmt in ("JPEG", "WEBP") else {}
        if fmt == "JPEG" and img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
        img.save(out, format=fmt, **save_kwargs)
    except ApiError:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, ValueError) as exc:
        raise ApiError(422, "invalid_image") from exc
    mime, ext = _FORMATS[fmt]
    return out.getvalue(), mime, ext


def check_pdf(data: bytes) -> None:
    if len(data) > get_settings().max_upload_mb * 1024 * 1024:
        raise ApiError(413, "file_too_large")
    if not data.startswith(b"%PDF-"):
        raise ApiError(422, "unsupported_file_type")


def _out(f: ExposeFile) -> FileOut:
    return FileOut(id=f.id, kind=f.kind, url=expose_service.file_url(f.id), position=f.position,  # type: ignore[arg-type]
                   is_cover=f.is_cover)


def add_expose_image(db: Session, user: User, e: Expose, kind: str, data: bytes, name: str | None) -> FileOut:
    expose_service.ensure_editable(e)
    if kind not in ("photo", "floorplan"):
        raise ApiError(422, "validation_error", fields={"kind": "invalid_choice"})
    existing = repo.list_files(db, e.id, ("photo", "floorplan"))
    if len(existing) >= get_settings().max_photos_per_expose:
        raise ApiError(422, "too_many_files")
    blob, mime, ext = normalize_image(data)
    key = f"users/{user.id}/exposes/{e.id}/{uuid.uuid4()}.{ext}"
    get_integrations().storage.put(key, blob, mime)
    has_cover = any(f.is_cover for f in existing if f.kind == "photo")
    f = ExposeFile(expose_id=e.id, kind=kind, storage_key=key, content_type=mime, original_name=(name or "")[:255],
                   size=len(blob), position=len(existing), is_cover=(kind == "photo" and not has_cover))
    db.add(f)
    e.updated_at = utcnow()
    db.commit()
    return _out(f)


def _first_photo_is_cover(files: list[ExposeFile]) -> None:
    """The cover is always the first photo of the list."""
    photos = sorted((f for f in files if f.kind == "photo"), key=lambda f: f.position)
    for i, f in enumerate(photos):
        f.is_cover = i == 0


def reorder(db: Session, e: Expose, body: FileOrderIn) -> list[FileOut]:
    expose_service.ensure_editable(e)
    files = {f.id: f for f in repo.list_files(db, e.id, ("photo", "floorplan"))}
    if any(i not in files for i in body.order) or len(set(body.order)) != len(body.order):
        raise ApiError(422, "unknown_file", fields={"order": "invalid"})
    order = body.order + [i for i in files if i not in body.order]
    if body.cover_id is not None:  # "make cover" moves the photo to the front
        cover = files.get(body.cover_id)
        if cover is None or cover.kind != "photo":
            raise ApiError(422, "unknown_file", fields={"cover_id": "invalid"})
        order = [body.cover_id] + [i for i in order if i != body.cover_id]
    for pos, fid in enumerate(order):
        files[fid].position = pos
    _first_photo_is_cover(list(files.values()))
    e.updated_at = utcnow()
    db.commit()
    return [_out(f) for f in sorted(files.values(), key=lambda f: f.position)]


def delete_file(db: Session, e: Expose, file_id: str) -> None:
    expose_service.ensure_editable(e)
    f = repo.get_file(db, file_id)
    if f is None or f.expose_id != e.id or f.kind not in ("photo", "floorplan"):
        raise ApiError(404, "file_not_found")
    get_integrations().storage.delete(f.storage_key)
    db.delete(f)
    db.flush()
    rest = repo.list_files(db, e.id, ("photo", "floorplan"))
    for pos, r in enumerate(rest):
        r.position = pos
    _first_photo_is_cover(rest)
    e.updated_at = utcnow()
    db.commit()


def set_footer_logo(db: Session, user: User, e: Expose, data: bytes | None, name: str | None = None) -> None:
    """This exposé's logo for the page footers (replaces an earlier one). `data=None` removes it: the footers then
    show the profile logo again."""
    expose_service.ensure_editable(e)
    storage = get_integrations().storage
    blob = None
    if data is not None:
        blob, mime, ext = normalize_image(data)  # validate before the old logo is touched
    for old in repo.list_files(db, e.id, ("footer_logo",)):
        storage.delete(old.storage_key)
        db.delete(old)
    if blob is not None:
        key = f"users/{user.id}/exposes/{e.id}/footer-logo-{uuid.uuid4().hex[:8]}.{ext}"
        storage.put(key, blob, mime)
        db.add(ExposeFile(expose_id=e.id, kind="footer_logo", storage_key=key, content_type=mime,
                          original_name=(name or "")[:255], size=len(blob)))
    e.updated_at = utcnow()
    db.commit()


def set_profile_image(db: Session, user: User, which: str, data: bytes) -> None:
    blob, mime, ext = normalize_image(data)
    p = users_repo.get_profile(db, user.id)
    storage = get_integrations().storage
    old = p.logo_key if which == "logo" else p.photo_key
    key = f"users/{user.id}/profile/{which}-{uuid.uuid4().hex[:8]}.{ext}"
    storage.put(key, blob, mime)
    if which == "logo":
        p.logo_key = key
    else:
        p.photo_key = key
    db.commit()
    if old:
        storage.delete(old)
