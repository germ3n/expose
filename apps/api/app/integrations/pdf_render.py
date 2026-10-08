"""PDF rendering. Real: headless Chromium opens the frontend route /render/{id}?token=...; fake: reportlab."""
import io
from abc import ABC, abstractmethod
from xml.sax.saxutils import escape

from app.config import Settings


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


class FakePdfRenderer(PdfRenderer):
    """Simple A4 document so the download flow works locally without Chromium."""

    def render(self, *, expose_id: str, token: str, payload: dict) -> bytes:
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
