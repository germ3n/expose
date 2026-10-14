"""Text of an uploaded PDF (an old CV), for the AI to read."""
import io

import pdfplumber

from app.config import get_settings
from app.errors import ApiError


def pdf_text(data: bytes) -> str:
    if len(data) > get_settings().max_upload_mb * 1024 * 1024:
        raise ApiError(413, "file_too_large")
    if not data.startswith(b"%PDF-"):
        raise ApiError(422, "unsupported_file_type")
    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            text = "\n\n".join((p.extract_text() or "") for p in pdf.pages[:30])
    except Exception as exc:  # noqa: BLE001
        raise ApiError(422, "pdf_unreadable") from exc
    text = text.strip()
    if not text:  # a scan without a text layer: nothing to read
        raise ApiError(422, "pdf_unreadable")
    return text
