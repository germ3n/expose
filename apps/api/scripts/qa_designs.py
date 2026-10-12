"""Stress test of the design generator: render thousands of generated designs as whole brochures and measure every
page in a real browser (content outside the page, overlapping or clipped text, low contrast, tiny text, broken
images, nearly empty pages).

    cd apps/web && QA_HARNESS=1 npx next dev --port 3100          # or: next build && QA_HARNESS=1 next start -p 3100
    cd apps/api && uv run --extra render python scripts/qa_designs.py --count 3000 --out /tmp/qa.json

Every design is rendered with one of the content fixtures of apps/web/app/qa/Harness.tsx (they rotate), so
`--count` is the number of brochures. The report lists each kind of defect with how often it occurs and examples
(seed + fixture) to reproduce it with `--seed`.
"""
import argparse
import asyncio
import collections
import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))  # run from anywhere: `python scripts/qa_designs.py`

from playwright.async_api import async_playwright  # noqa: E402

from app.services import design  # noqa: E402
from app.services import design_color as dc  # noqa: E402

BRIEFS = [
    {},
    {"property_type": "house", "marketing_type": "sale", "price": 1_290_000, "photo_count": 12, "has_floorplan": True},
    {"property_type": "apartment", "marketing_type": "rent", "price": 2450, "photo_count": 1},
    {"property_type": "office", "marketing_type": "rent", "price": 100_000, "photo_count": 6},
    {"property_type": "villa", "marketing_type": "sale", "price": 12_500_000, "photo_count": 20, "brand_color": "#B4553A"},
    {"property_type": "apartment", "marketing_type": "sale", "photo_count": 0, "brand_color": "#1F3550"},
]


def make_designs(count: int, seed: str) -> list[dict]:
    """Half plain generator output, half the layout sets of the picker in every palette of the bank (and odd ones)."""
    rng = random.Random(seed)
    out: list[dict] = []
    bank = [{k: getattr(p, k) for k in ("ink", "paper", "panel", "accent", "dark")} for p in dc.BANK.values()]
    odd = [
        {"ink": "#000000", "paper": "#FFFFFF", "panel": "#FFFFFF", "accent": "#FFFF00", "dark": "#FFFFFF"},
        {"ink": "#777777", "paper": "#888888", "panel": "#808080", "accent": "#7F7F7F", "dark": "#858585"},
        {"ink": "#FFFFFF", "paper": "#000000", "panel": "#000000", "accent": "#000000", "dark": "#000000"},
        {"ink": "#1A1A1A", "paper": "#FF2D55", "panel": "#FFD60A", "accent": "#34C759", "dark": "#5856D6"},
    ]
    i = 0
    while len(out) < count:
        if i % 2 == 0:
            out.append(design.generate_procedural(f"{seed}-p{i}", BRIEFS[i % len(BRIEFS)]).model_dump(mode="json"))
        else:
            palette = rng.choice(bank + odd) if rng.random() < 0.9 else rng.choice(odd)
            for spec in design.generate_layouts(BRIEFS[i % len(BRIEFS)], palette, seed=f"{seed}-l{i}", n=6):
                out.append(spec.model_dump(mode="json"))
        i += 1
    return out[:count]


async def worker(browser, base: str, jobs: asyncio.Queue, results: list, errors: list) -> None:
    page = await browser.new_page(viewport={"width": 900, "height": 1200})
    page.on("pageerror", lambda e: errors.append(str(e)[:300]))
    await page.goto(f"{base}/qa", wait_until="networkidle")
    await page.wait_for_selector("body[data-ready='1']", state="attached", timeout=60_000)
    while True:
        try:
            n, spec, fixture = jobs.get_nowait()
        except asyncio.QueueEmpty:
            break
        try:
            res = await asyncio.wait_for(page.evaluate("([d, f]) => window.__qa.run(d, f)", [spec, fixture]), 60)
            results.append((n, spec, fixture, res))
        except Exception as exc:  # noqa: BLE001  a crashed render is itself a finding
            results.append((n, spec, fixture, {"pages": 0, "issues": [{"type": "render-failed", "page": "-", "detail": str(exc)[:200]}]}))
            await page.goto(f"{base}/qa", wait_until="networkidle")
            await page.wait_for_selector("body[data-ready='1']", state="attached", timeout=60_000)
    await page.close()


async def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=600)
    ap.add_argument("--base", default="http://localhost:3100")
    ap.add_argument("--seed", default="qa")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--out", default="")
    ap.add_argument("--fixture", type=int, default=-1, help="only this content fixture")
    args = ap.parse_args()

    designs = make_designs(args.count, args.seed)
    jobs: asyncio.Queue = asyncio.Queue()
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--font-render-hinting=none"])
        probe = await browser.new_page()
        await probe.goto(f"{args.base}/qa", wait_until="networkidle")
        await probe.wait_for_selector("body[data-ready='1']", state="attached", timeout=60_000)
        fixtures = await probe.evaluate("window.__qa.fixtures")
        await probe.close()
        for n, spec in enumerate(designs):
            jobs.put_nowait((n, spec, args.fixture if args.fixture >= 0 else n % len(fixtures)))
        results: list = []
        errors: list = []
        t0 = time.time()
        await asyncio.gather(*(worker(browser, args.base, jobs, results, errors) for _ in range(args.workers)))
        await browser.close()

    kinds: dict = collections.defaultdict(lambda: {"count": 0, "brochures": set(), "examples": []})
    pages = 0
    for n, spec, fixture, res in results:
        pages += res["pages"]
        for issue in res["issues"]:
            key = f"{issue['type']} | {issue['page'].split('-')[0]} | {issue.get('block') or '-'}"
            k = kinds[key]
            k["count"] += 1
            k["brochures"].add(n)
            if len(k["examples"]) < 4:
                k["examples"].append({"seed": spec["seed"], "fixture": fixtures[fixture], "detail": issue["detail"],
                                      "compose": spec["pages"]["compose"], "cover": spec["cover"]["variant"],
                                      "heading": spec["type"]["heading"], "facts": spec["pages"]["facts"],
                                      "features": spec["pages"]["features"], "density": spec["frame"]["density"]})
    bad = {n for k in kinds.values() for n in k["brochures"]}
    report = {
        "brochures": len(results), "pages": pages, "seconds": round(time.time() - t0),
        "brochures_with_issues": len(bad), "page_errors": errors[:10],
        "issues": {k: {"count": v["count"], "brochures": len(v["brochures"]), "examples": v["examples"]}
                   for k, v in sorted(kinds.items(), key=lambda kv: -len(kv[1]["brochures"]))},
    }
    if args.out:
        with open(args.out, "w") as fh:
            json.dump(report, fh, indent=1, ensure_ascii=False)
        with open(args.out.replace(".json", "-designs.json"), "w") as fh:
            json.dump({d["seed"]: d for d in designs}, fh)
    print(f"{report['brochures']} brochures, {pages} pages, {report['seconds']}s, "
          f"{len(bad)} brochures with issues, {len(errors)} page errors")
    for key, v in list(report["issues"].items())[:40]:
        print(f"  {v['brochures']:5d} brochures  {v['count']:6d}x  {key}   e.g. {v['examples'][0]['detail'][:70]}")


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
