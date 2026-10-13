"""PDF rendering. Real: headless Chromium opens the frontend route /render/{id}?token=...; fake: reportlab."""
import io
import time
from abc import ABC, abstractmethod
from xml.sax.saxutils import escape

import httpx

from app.config import Settings
from app.errors import ApiError


class PdfRenderer(ABC):
    @abstractmethod
    def render(self, *, expose_id: str, token: str, payload: dict) -> bytes:
        """`payload` is the unwatermarked render data (used by the fake). Never adds a watermark."""


class PlaywrightPdfRenderer(PdfRenderer):
    def __init__(self, s: Settings):
        self.web_url = s.web_internal_url.rstrip("/")

    def render(self, *, expose_id: str, token: str, payload: dict) -> bytes:
        from playwright.sync_api import sync_playwright  # requires `uv sync --extra render` + chromium

        url = f"{self.web_url}/render/{expose_id}?token={token}"
        with sync_playwright() as p:
            browser = p.chromium.launch()
            try:
                page = browser.new_page()
                page.goto(url, wait_until="networkidle", timeout=60_000)
                page.emulate_media(media="print")
                return page.pdf(format="A4", print_background=True, prefer_css_page_size=True)
            finally:
                browser.close()


_METADATA_ID_TOKEN = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity"


class RemotePdfRenderer(PdfRenderer):
    """Delegates to the worker service (POST /internal/render), which has Chromium. Authenticates with the
    Cloud Run service account's ID token from the metadata server; the worker requires IAM invocation."""

    def __init__(self, s: Settings):
        self.worker_url = s.worker_url.rstrip("/")
        self._token: tuple[str, float] | None = None

    def _id_token(self) -> str:
        if self._token and self._token[1] > time.monotonic():
            return self._token[0]
        r = httpx.get(_METADATA_ID_TOKEN, params={"audience": self.worker_url, "format": "full"},
                      headers={"Metadata-Flavor": "Google"}, timeout=5)
        r.raise_for_status()
        self._token = (r.text, time.monotonic() + 30 * 60)  # tokens live for 1h
        return r.text

    def render(self, *, expose_id: str, token: str, payload: dict) -> bytes:
        try:
            r = httpx.post(f"{self.worker_url}/internal/render", timeout=120,
                           headers={"Authorization": f"Bearer {self._id_token()}"},
                           json={"expose_id": expose_id, "token": token, "payload": payload})
            r.raise_for_status()
        except httpx.HTTPError as exc:
            raise ApiError(502, "render_failed") from exc
        return r.content


class FakePdfRenderer(PdfRenderer):
    """Simple A4 document so the download flow works locally without Chromium."""

    def render(self, *, expose_id: str, token: str, payload: dict) -> bytes:
        if "deck" in payload:
            return _fake_deck_pdf(payload)
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

        ex = payload.get("expose", {})
        data = ex.get("data", {})
        styles = getSampleStyleSheet()
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=A4, title=ex.get("title") or "Expose")
        story = [Paragraph(escape(ex.get("title") or "Expose"), styles["Title"])]
        brand = payload.get("brand", {})
        if brand.get("company"):
            story.append(Paragraph(escape(brand["company"]), styles["Heading3"]))
        story.append(Spacer(1, 12))

        def flat(prefix: str, d: dict):
            for k, v in d.items():
                if v in (None, "", [], {}):
                    continue
                if isinstance(v, dict):
                    yield from flat(f"{prefix}{k}.", v)
                else:
                    yield f"{prefix}{k}", v if not isinstance(v, list) else ", ".join(map(str, v))

        for k, v in flat("", data):
            story.append(Paragraph(f"<b>{escape(k)}</b>: {escape(str(v))}", styles["Normal"]))
        for kind in ("object", "location"):
            text = (ex.get("texts") or {}).get(kind)
            if text:
                story.append(Spacer(1, 12))
                story.append(Paragraph(escape(text), styles["BodyText"]))
        doc.build(story)
        return buf.getvalue()


def _fake_deck_pdf(payload: dict) -> bytes:
    """A plain one-slide-per-page PDF so the deck download flow works locally without Chromium."""
    from reportlab.lib.pagesizes import landscape
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer

    deck = payload.get("deck", {})
    styles = getSampleStyleSheet()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape((297 * mm, 167 * mm)), title=deck.get("company") or "Deck")
    story: list = []
    for i, slide in enumerate(deck.get("slides", [])):
        if i:
            story.append(PageBreak())
        story.append(Paragraph(escape(slide.get("headline") or slide.get("type", "")), styles["Title"]))
        if slide.get("subhead"):
            story.append(Paragraph(escape(slide["subhead"]), styles["Heading3"]))
        story.append(Spacer(1, 10))
        for b in slide.get("bullets") or []:
            story.append(Paragraph("• " + escape(b), styles["Normal"]))
        for m in slide.get("metrics") or []:
            story.append(Paragraph(f"<b>{escape(m.get('value',''))}</b> {escape(m.get('label',''))}", styles["Normal"]))
    doc.build(story or [Paragraph("Empty deck", styles["Title"])])
    return buf.getvalue()
