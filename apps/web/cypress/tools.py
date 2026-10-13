"""Helpers for the Cypress tasks (cypress.config.ts). Run with the API's virtualenv; prints one JSON value."""
import json
import sqlite3
import sys
from pathlib import Path


def sql(db: str, query: str, params: str):
    con = sqlite3.connect(db, timeout=10)
    try:
        cur = con.execute(query, json.loads(params))
        rows = cur.fetchall() if cur.description else []
        con.commit()
        return {"rows": rows, "changed": cur.rowcount}
    finally:
        con.close()


def pdf_info(file: str):
    import pymupdf

    with pymupdf.open(file) as doc:
        page = doc[0].rect
        return {"pages": len(doc), "width": round(page.width), "height": round(page.height),
                "text": "\n".join(p.get_text() for p in doc)}


def pdf_images(file: str, out_dir: str, pages: str, width: str):
    import pymupdf
    from PIL import Image

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    names = []
    with pymupdf.open(file) as doc:
        for i in range(min(int(pages), len(doc))):
            pix = doc[i].get_pixmap(matrix=pymupdf.Matrix(int(width) / doc[i].rect.width, int(width) / doc[i].rect.width))
            name = f"page-{i + 1}.webp"
            Image.frombytes("RGB", (pix.width, pix.height), pix.samples).save(out / name, "WEBP", quality=82)
            names.append(name)
        return {"images": names, "pages": len(doc)}


if __name__ == "__main__":
    fn = {"sql": sql, "pdf-info": pdf_info, "pdf-images": pdf_images}[sys.argv[1]]
    print(json.dumps(fn(*sys.argv[2:])))
