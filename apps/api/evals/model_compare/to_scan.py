#!/usr/bin/env python
"""Make a 'scan' — an image-only PDF with no text layer — so extraction falls into the vision/OCR path.

Production decides text-vs-vision in extraction.run(): pdf_text() first, and if it yields under 50 chars
(a scan) it renders pages with pdf_page_images() and sends them to the model as images. These converters
produce exactly that kind of PDF.

  # rasterize a REAL exposé into a scan (flatten every page to an image):
  .venv/bin/python evals/model_compare/to_scan.py pdf "../../examples/Leipzig, Schwägrichenstr.pdf" \
      evals/model_compare/pdfs/scan_leipzig.pdf

  # render a synthetic fact-sheet sample (its "text") to a one-page scan — golden still applies:
  .venv/bin/python evals/model_compare/to_scan.py factsheet \
      evals/model_compare/samples/extract_01_haus_freiburg.json \
      evals/model_compare/pdfs/scan_fact_freiburg.pdf

Options: --dpi N (default 150), --clean (skip the mild grayscale+noise that mimics a real scan).
"""
import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
A4 = (1240, 1754)  # px at ~150 dpi


def _degrade(img: Image.Image, clean: bool) -> Image.Image:
    """Mimic a real scan so OCR is actually tested, not a crisp digital render."""
    if clean:
        return img.convert("RGB")
    import random
    g = img.convert("L").filter(ImageFilter.GaussianBlur(0.4))
    px = g.load()
    random.seed(1)
    for _ in range((g.width * g.height) // 40):  # sparse speckle
        x, y = random.randrange(g.width), random.randrange(g.height)
        px[x, y] = max(0, px[x, y] - random.randint(20, 70))
    return g.convert("RGB")


def _save_pdf(images: list[Image.Image], out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    images[0].save(out, "PDF", resolution=150.0, save_all=True, append_images=images[1:])


def from_pdf(src: Path, out: Path, dpi: int, clean: bool) -> None:
    import pymupdf
    zoom = dpi / 72
    imgs = []
    with pymupdf.open(src) as doc:
        for page in doc:
            pm = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
            img = Image.open(io.BytesIO(pm.tobytes("png")))
            imgs.append(_degrade(img, clean))
    _save_pdf(imgs, out)
    print(f"wrote {out}  ({len(imgs)} image-only pages, no text layer)")


def from_factsheet(sample: Path, out: Path, clean: bool) -> None:
    text = json.loads(sample.read_text(encoding="utf-8")).get("text", "")
    font = ImageFont.truetype(FONT, 30)
    title = ImageFont.truetype(FONT, 38)
    img = Image.new("RGB", A4, "white")
    d = ImageDraw.Draw(img)
    x, y = 80, 70
    for i, line in enumerate(text.split("\n")):
        f = title if i == 0 else font
        d.text((x, y), line, fill=(15, 15, 15), font=f)
        y += 58 if i == 0 else 44
        if y > A4[1] - 80:
            break
    _save_pdf([_degrade(img, clean)], out)
    print(f"wrote {out}  (1 image-only page from {sample.name}, no text layer)")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    clean = "--clean" in sys.argv
    dpi = next((int(a.split("=")[1]) for a in sys.argv if a.startswith("--dpi=")), 150)
    if len(args) != 3:
        sys.exit(__doc__)
    mode, src, out = args
    if mode == "pdf":
        from_pdf(Path(src), Path(out), dpi, clean)
    elif mode == "factsheet":
        from_factsheet(Path(src), Path(out), clean)
    else:
        sys.exit(f"mode must be 'pdf' or 'factsheet', got {mode!r}")
