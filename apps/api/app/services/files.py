"""Uploads: image validation/normalisation and the photo on a CV."""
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


CV_PHOTO_SIDE = 900  # a portrait is printed a few centimetres wide


def set_cv_photo(db: Session, user: User, e: Expose, data: bytes | None, name: str | None = None) -> None:
    """The portrait on this CV (replaces an earlier one). `data=None` removes it."""
    expose_service.ensure_editable(e)
    storage = get_integrations().storage
    blob = None
    if data is not None:
        blob, mime, ext = normalize_image(data)  # validate before the old photo is touched
        img = Image.open(io.BytesIO(blob))
        if max(img.size) > CV_PHOTO_SIDE:
            fmt = img.format
            img.thumbnail((CV_PHOTO_SIDE, CV_PHOTO_SIDE))
            out = io.BytesIO()
            img.save(out, format=fmt, **({"quality": 88} if fmt in ("JPEG", "WEBP") else {}))
            blob = out.getvalue()
    for old in repo.list_files(db, e.id, ("cv_photo",)):
        storage.delete(old.storage_key)
        db.delete(old)
    if blob is not None:
        key = f"users/{user.id}/exposes/{e.id}/cv-photo-{uuid.uuid4().hex[:8]}.{ext}"
        storage.put(key, blob, mime)
        db.add(ExposeFile(expose_id=e.id, kind="cv_photo", storage_key=key, content_type=mime,
                          original_name=(name or "")[:255], size=len(blob)))
    e.updated_at = utcnow()
    db.commit()
