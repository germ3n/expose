"""PDF source upload -> text extraction -> OpenAI structured output -> merge with field sources."""
import hashlib
import io
import logging
import uuid

import pdfplumber
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.errors import ApiError
from app.extraction_schema import ExtractedData
from app.integrations.registry import get_integrations
from app.models import Expose, ExposeFile, Job, User
from app.repositories import exposes as repo
from app.repositories import users as users_repo
from app.schemas import ExposeData
from app.services import exposes as expose_service
from app.services import files as files_service
from app.services import jobs, prompts, regions
from app.services.redact import redact

log = logging.getLogger("extraction")
MIN_TEXT_CHARS = 50
MAX_TEXT_CHARS = 60_000
MIN_IMAGE_SIDE = 400  # px; smaller pictures are icons and logos
MAX_IMAGE_RATIO = 4  # longer side / shorter side; beyond that it is a banner or a rule, not a photo
# Vision fallback for scans: the fact box in a brochure often sits well past page 4 (measured on real exposés:
# pages 6-11), so send more pages; but cap pages AND total bytes so a long scan can't exceed the model request
# size limit of 32 MB (HTTP 413 request_too_large). Pages are rendered as JPEG (5-10x smaller than PNG, fine for
# OCR), so all 12 fit even for photo-heavy scans; 18 MB of JPEG is ~24 MB after base64 (+~33%), well under 32 MB.
MAX_VISION_PAGES = 12
MAX_VISION_BYTES = 18 * 1024 * 1024
VISION_JPEG_QUALITY = 80


def upload_source_pdf(db: Session, user: User, e: Expose, data: bytes, name: str | None) -> str:
    expose_service.ensure_editable(e)
    files_service.check_pdf(data)
    jobs.check_ai_budget(db, user.id)
    storage = get_integrations().storage
    for old in repo.list_files(db, e.id, ("source_pdf",)):
        storage.delete(old.storage_key)
        db.delete(old)
    key = f"users/{user.id}/exposes/{e.id}/source-{uuid.uuid4().hex[:8]}.pdf"
    storage.put(key, data, "application/pdf")
    db.add(ExposeFile(expose_id=e.id, kind="source_pdf", storage_key=key, content_type="application/pdf",
                      original_name=(name or "")[:255], size=len(data)))
    db.commit()
    job = jobs.create_and_enqueue(db, user_id=user.id, expose_id=e.id, kind="extract_pdf")
    return job.id


def pdf_text(data: bytes) -> str:
    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            text = "\n\n".join((p.extract_text() or "") for p in pdf.pages[:30])
    except Exception as exc:  # noqa: BLE001
        raise ApiError(422, "pdf_unreadable") from exc
    return text.strip()


def pdf_page_images(data: bytes, max_pages: int = MAX_VISION_PAGES) -> list[bytes]:
    """Scanned PDFs: render the first pages to JPEG for the vision fallback. Capped at max_pages and a total
    byte budget (MAX_VISION_BYTES) so a long scan cannot blow past the model request size limit (HTTP 413)."""
    import fitz  # PyMuPDF

    out: list[bytes] = []
    total = 0
    with fitz.open(stream=data, filetype="pdf") as doc:
        for page in list(doc)[:max_pages]:
            jpg = page.get_pixmap(dpi=110).tobytes("jpeg", jpg_quality=VISION_JPEG_QUALITY)
            if out and total + len(jpg) > MAX_VISION_BYTES:  # always keep at least the first page
                log.info("vision fallback capped at %d of up to %d pages (%d bytes) to stay under the request limit",
                         len(out), max_pages, total)
                break
            out.append(jpg)
            total += len(jpg)
    return out


def pdf_pictures(data: bytes, limit: int, max_pages: int = 30) -> list[bytes]:
    """The pictures embedded in the PDF, in page order, as JPEG (PNG when transparent). Each picture once,
    without icons, logos and banners."""
    import fitz  # PyMuPDF

    out: list[bytes] = []
    seen: set = set()
    try:
        doc = fitz.open(stream=data, filetype="pdf")
    except Exception:  # noqa: BLE001  the text was readable, so only the pictures are skipped
        return out
    with doc:
        for page in list(doc)[:max_pages]:
            for info in page.get_images(full=True):
                if len(out) >= limit:
                    return out
                xref = info[0]
                if xref in seen:
                    continue
                seen.add(xref)
                try:
                    pix = fitz.Pixmap(doc, xref)
                    short, long = sorted((pix.width, pix.height))
                    if pix.colorspace is None or short < MIN_IMAGE_SIDE or long > short * MAX_IMAGE_RATIO:
                        continue
                    if pix.colorspace.n > 3:  # CMYK
                        pix = fitz.Pixmap(fitz.csRGB, pix)
                    blob = pix.tobytes("png" if pix.alpha else "jpeg")
                except Exception:  # noqa: BLE001  one unreadable picture: skip it
                    continue
                digest = hashlib.sha256(blob).digest()
                if digest not in seen:
                    seen.add(digest)
                    out.append(blob)
    return out


def import_pictures(db: Session, user: User, e: Expose, data: bytes) -> int:
    """Adds the PDF's pictures as photos. Only for an exposé without images, so that uploading the PDF again (or
    after choosing own photos) never duplicates or mixes them."""
    limit = get_settings().pdf_import_max_images
    if limit <= 0 or repo.list_files(db, e.id, ("photo", "floorplan")):
        return 0
    added = 0
    for i, blob in enumerate(pdf_pictures(data, limit), 1):
        try:
            files_service.add_expose_image(db, user, e, "photo", blob, f"pdf-{i}")
            added += 1
        except ApiError as exc:
            if exc.code == "too_many_files":
                break
    return added


def _drop(raw: dict, loc: tuple) -> bool:
    """Removes the value a validation error points at. The location can go deeper than the data (a too long key
    of `extra` is reported as ("extra", key, "[key]")): then the innermost existing value is removed."""
    node: dict | list = raw
    for i, part in enumerate(loc):
        if isinstance(node, dict):
            exists = part in node
        else:
            exists = isinstance(part, int) and 0 <= part < len(node)
        if not exists:
            return False
        if i == len(loc) - 1 or not isinstance(node[part], dict | list):
            del node[part]
            return True
        node = node[part]
    return False


def extracted_to_flat(x: ExtractedData, region: str) -> tuple[dict, set[str]]:
    """Converts the model output to validated flat dotted values. Invalid fields are dropped, not stored."""
    raw = x.model_dump(exclude={"inferred_fields", "extra"}, exclude_none=True)
    if "energy" in raw and "energy_class" in raw["energy"]:
        raw["energy"]["class"] = raw["energy"].pop("energy_class")
    if x.extra:
        raw["extra"] = {i.label: i.value for i in x.extra if i.label}
    if isinstance(raw.get("marketing_type"), str):
        raw["marketing_type"] = raw["marketing_type"].strip().lower()
    cfg = regions.get_region(region)
    cls = (raw.get("energy") or {}).get("class")
    if cls and cfg.energy_classes and cls not in cfg.energy_classes:
        raw["energy"].pop("class")
    for _ in range(40):  # drop offending fields one by one
        try:
            ExposeData.model_validate(raw)
            break
        except ValidationError as exc:
            # last error first: removing a list item must not shift the items earlier errors point at
            if not all([_drop(raw, err["loc"]) for err in reversed(exc.errors())]):
                raw = {}
    model = ExposeData.model_validate(raw)
    flat = expose_service.flatten_patch(model.model_dump(by_alias=True, exclude_none=True))
    inferred = {f.replace("energy_class", "class") for f in x.inferred_fields}
    return flat, inferred


def run(db: Session, job: Job) -> None:
    e = repo.get(db, job.expose_id or "")
    if e is None:
        raise ApiError(404, "expose_not_found")
    if expose_service.is_locked(e):
        raise ApiError(409, "expose_locked")
    src = next(iter(repo.list_files(db, e.id, ("source_pdf",))), None)
    if src is None:
        raise ApiError(404, "source_pdf_missing")
    data = get_integrations().storage.get(src.storage_key)
    text = pdf_text(data)
    images = None
    if len(text) < MIN_TEXT_CHARS:  # scan: vision fallback
        images = pdf_page_images(data)
    cfg = regions.get_region(e.region)
    system = prompts.render("extract", currency=cfg.currency, area_unit=cfg.area_unit)
    result = get_integrations().ai.extract(system=system, text=redact(text[:MAX_TEXT_CHARS]), images=images)
    flat, inferred = extracted_to_flat(result, e.region)
    # field by field so the source can differ (pdf vs ai); manual values are never overwritten
    for key, val in flat.items():
        expose_service.apply_values(e, {key: val}, "ai" if key in inferred else "pdf", respect_manual=True)
    db.commit()
    added = 0
    user = users_repo.get(db, job.user_id)
    if user is not None:
        try:
            added = import_pictures(db, user, e, data)
        except Exception:  # noqa: BLE001  the facts are saved; pictures are a bonus
            db.rollback()
            log.exception("could not take the pictures out of the pdf of expose %s", e.id)
    log.info("extracted %d fields and %d pictures for expose %s", len(flat), added, e.id)

