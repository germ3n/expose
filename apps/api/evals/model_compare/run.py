#!/usr/bin/env python
"""Haiku-vs-Sonnet comparison for the exposé extraction and text-generation paths.

Runs the SAME production prompts (apps/api/prompts/*) and the SAME client code
(app.integrations.anthropic_client.AnthropicAiClient) against two models side by side,
scores the results, and prints a table with per-model cost. Use this to decide model
downgrades from measured quality, not from vibes.

  cd apps/api && .venv/bin/python evals/model_compare/run.py extract    # extraction field accuracy (deterministic)
  cd apps/api && .venv/bin/python evals/model_compare/run.py generate   # text quality (Opus 5.5 judge)
  cd apps/api && .venv/bin/python evals/model_compare/run.py all

Needs ANTHROPIC_API_KEY in the environment (or in terraform.tfvars, read via app settings).
Every run calls the API and costs real money — the bundled seed set is a few cents.
Add your own real exposés under samples/ (see README.md); scanned PDFs exercise the vision
path, which is where Haiku is most at risk.
"""
import json
import logging
import os
import re
import sys
import time
from pathlib import Path

# make `app` importable when run from apps/api
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pydantic import BaseModel  # noqa: E402

HERE = Path(__file__).resolve().parent
SAMPLES = HERE / "samples"
OUT = HERE / "out"

# $ per 1M tokens (input, output), current generation, prompts <=100K tokens (claude-api skill, 2026-10).
PRICES = {
    "claude-haiku-5-5": (0.10, 0.50),
    "claude-sonnet-5-5": (2.00, 10.00),
    "claude-opus-5-5": (4.00, 20.00),
}
EXTRACT_MODELS = ["claude-haiku-5-5", "claude-sonnet-5-5"]
TEXT_MODELS = ["claude-haiku-5-5", "claude-sonnet-5-5"]
JUDGE_MODEL = "claude-opus-5-5"
SCAN_PAGES = 4  # pages a scan sends to vision; production default (pdf_page_images). Override with --pages N|all.
ONLY = ""       # substring filter on sample file/name (--only)
SHORT = {"haiku": "claude-haiku-5-5", "sonnet": "claude-sonnet-5-5", "opus": "claude-opus-5-5",
         "fable": "claude-fable-5-1"}


def api_key() -> str:
    k = os.environ.get("ANTHROPIC_API_KEY")
    if k:
        return k
    try:
        from app.config import get_settings
        k = get_settings().anthropic_api_key
    except Exception:  # noqa: BLE001
        k = ""
    if k:
        return k
    sys.exit(
        "No ANTHROPIC_API_KEY found. Export it, e.g.:\n"
        "  export ANTHROPIC_API_KEY=$(gcloud secrets versions access latest "
        "--secret=expose-anthropic-api-key --project expose-ai-project)"
    )


# ---- capture token usage from the client's own log line, without touching production code ----
class _UsageCapture(logging.Handler):
    def __init__(self):
        super().__init__()
        self.last = (0, 0)

    def emit(self, record):
        m = re.search(r"tokens in=(\d+) out=(\d+)", record.getMessage())
        if m:
            self.last = (int(m.group(1)), int(m.group(2)))


_USAGE = _UsageCapture()
_alog = logging.getLogger("anthropic")
_alog.setLevel(logging.INFO)
_alog.addHandler(_USAGE)


def cost(model: str, tin: int, tout: int) -> float:
    pin, pout = PRICES[model]
    return tin / 1e6 * pin + tout / 1e6 * pout


def client_for(model: str):
    from app.integrations.anthropic_client import AnthropicAiClient
    return AnthropicAiClient(api_key=KEY, model_extract=model, model_text=model,
                             model_design=model, model_short=model)


def load_samples(kind: str) -> list[dict]:
    out = []
    for p in sorted(SAMPLES.glob("*.json")):
        s = json.loads(p.read_text(encoding="utf-8"))
        if s.get("kind") == kind and (not ONLY or ONLY in p.name or ONLY in s.get("name", "")):
            s["_file"] = p.name
            out.append(s)
    return out


# ============================ extraction ============================

def _norm(v) -> str:
    return re.sub(r"\s+", " ", str(v).strip().casefold())


def flatten(model: BaseModel | None, prefix: str = "") -> dict:
    """ExtractedData -> dotted dict. Nested models recurse; list[str] stays a list;
    list[model] becomes a list of 'label: value' strings."""
    out: dict = {}
    if model is None:
        return out
    for name, info in type(model).model_fields.items():
        val = getattr(model, name)
        key = f"{prefix}{name}"
        if isinstance(val, BaseModel):
            out.update(flatten(val, key + "."))
        elif isinstance(val, list):
            items = []
            for it in val:
                if isinstance(it, BaseModel):
                    d = it.model_dump()
                    items.append(f"{d.get('label', '')}: {d.get('value', '')}")
                else:
                    items.append(it)
            out[key] = items
        else:
            out[key] = val
    return out


def grade_extract(expected: dict, got: dict) -> dict:
    """expected is a flat dotted dict. A value = assert match; null = assert the model did NOT fill it
    (hallucination check). Keys absent from `expected` are ignored."""
    res = {"correct": 0, "wrong": 0, "missing": 0, "hallucinated": 0, "detail": []}
    for key, exp in expected.items():
        g = got.get(key)
        g_empty = g is None or g == "" or g == []
        if exp is None:
            if g_empty:
                res["correct"] += 1
                verdict = "ok (null)"
            else:
                res["hallucinated"] += 1
                verdict = f"HALLUCINATED {g!r} (should be empty)"
        elif g_empty:
            res["missing"] += 1
            verdict = f"MISSING (expected {exp!r})"
        elif _match(exp, g):
            res["correct"] += 1
            verdict = "ok"
        else:
            res["wrong"] += 1
            verdict = f"WRONG got {g!r}, expected {exp!r}"
        if not verdict.startswith("ok"):
            res["detail"].append(f"      {key}: {verdict}")
    res["total"] = len(expected)
    return res


def _resolve(p: str) -> Path:
    """A sample path as given (relative to apps/api cwd), else relative to this eval dir."""
    cand = Path(p)
    return cand if cand.exists() else (HERE / p)


def prepare_extract_input(s: dict):
    """Reproduce extraction.run()'s input exactly: a PDF goes through pdf_text(), and only a scan
    (text under MIN_TEXT_CHARS) falls back to rendered page images. Returns (text, images, path_label)."""
    from app.services.extraction import MIN_TEXT_CHARS, pdf_page_images, pdf_text
    if s.get("pdf_path"):
        data = _resolve(s["pdf_path"]).read_bytes()
        text = pdf_text(data)
        if len(text) < MIN_TEXT_CHARS:  # scan: same vision fallback as production (SCAN_PAGES = prod cap of 4)
            imgs = pdf_page_images(data, max_pages=SCAN_PAGES)
            return text, imgs, f"scan→vision/{len(imgs)}p"
        return text, None, "text-pdf"
    images = [_resolve(p).read_bytes() for p in s.get("image_paths", [])]
    return s.get("text", ""), (images or None), ("inline-text+images" if images else "inline-text")


def _match(exp, got) -> bool:
    if isinstance(exp, (int, float)) and not isinstance(exp, bool):
        try:
            g = float(got)
        except (TypeError, ValueError):
            return False
        return abs(g - float(exp)) <= max(0.5, 0.01 * abs(float(exp)))
    if isinstance(exp, list):
        hay = _norm(" | ".join(str(x) for x in (got if isinstance(got, list) else [got])))
        return all(_norm(item) in hay for item in exp)
    ne, ng = _norm(exp), _norm(got)
    return ne == ng or ne in ng or ng in ne


def run_extract() -> None:
    samples = load_samples("extract")
    if not samples:
        print("no extraction samples in samples/ (need kind=extract)")
        return
    from app.services import prompts
    from app.services.extraction import MAX_TEXT_CHARS
    from app.services.redact import redact
    print(f"\n{'='*78}\nEXTRACTION — field accuracy ({len(samples)} samples)\n{'='*78}")
    totals = {m: {"correct": 0, "wrong": 0, "missing": 0, "hallucinated": 0, "total": 0,
                  "cost": 0.0, "secs": 0.0} for m in EXTRACT_MODELS}
    for s in samples:
        system = prompts.render("extract", currency=s.get("currency", "EUR"),
                                area_unit=s.get("area_unit", "m²"))
        try:
            raw_text, images, path_label = prepare_extract_input(s)
        except Exception as exc:  # noqa: BLE001
            print(f"\n— {s['name']}  ({s['_file']})\n    input ERROR: {type(exc).__name__}: {exc}")
            continue
        text = redact(raw_text[:MAX_TEXT_CHARS])  # exactly what extraction.run() passes to the model
        print(f"\n— {s['name']}  ({s['_file']})  [{path_label}, {len(text)} chars"
              f"{', ' + str(len(images)) + ' img' if images else ''}]")
        for m in EXTRACT_MODELS:
            cl = client_for(m)
            t0 = time.perf_counter()
            try:
                data = cl.extract(system=system, text=text, images=images)
            except Exception as exc:  # noqa: BLE001
                print(f"    {m:<20} ERROR: {type(exc).__name__}: {exc}")
                continue
            secs = time.perf_counter() - t0
            tin, tout = _USAGE.last
            c = cost(m, tin, tout)
            g = grade_extract(s["expected"], flatten(data))
            acc = 100 * g["correct"] / g["total"] if g["total"] else 0
            print(f"    {m:<20} acc {acc:5.1f}%  "
                  f"(ok {g['correct']}/{g['total']}, wrong {g['wrong']}, miss {g['missing']}, "
                  f"halluc {g['hallucinated']})  {secs:4.1f}s  ${c:.4f}")
            for line in g["detail"]:
                print(line)
            t = totals[m]
            for k in ("correct", "wrong", "missing", "hallucinated", "total"):
                t[k] += g[k]
            t["cost"] += c
            t["secs"] += secs
    print(f"\n{'-'*78}\nEXTRACTION TOTALS")
    for m in EXTRACT_MODELS:
        t = totals[m]
        acc = 100 * t["correct"] / t["total"] if t["total"] else 0
        per1k = t["cost"] / len(samples) * 1000 if samples else 0
        print(f"  {m:<20} accuracy {acc:5.1f}%  | wrong {t['wrong']}  missing {t['missing']}  "
              f"hallucinated {t['hallucinated']}  | {t['secs']/len(samples):.1f}s/doc  "
              f"${t['cost']/len(samples):.4f}/doc  (~${per1k:.2f} / 1000 docs)")
    _verdict(totals, EXTRACT_MODELS, key="hallucinated")


# ============================ text generation ============================

class Judgment(BaseModel):
    faithful: int        # 1-5: 5 = every statement supported by the facts, nothing invented
    hallucinated_facts: list[str]  # specific invented claims; [] if none
    fluency: int         # 1-5: native-quality prose in the target language
    tone: int            # 1-5: premium brochure voice (concrete, no superlative stacking, no clichés)
    structure: int       # 1-5: one short claim line, then short paragraphs, ~100-150 words
    notes: str


JUDGE_SYSTEM = (
    "You are a strict German-speaking editor at a premium real-estate agency, grading marketing copy "
    "written by a junior copywriter. The <facts> JSON block is the ONLY ground truth. Judge on four axes, "
    "each 1-5 (5 best):\n"
    "- faithful: does every concrete claim trace to a fact? List EVERY invented detail (room sizes, views, "
    "'ruhige Lage', renovations, distances, amenities not in the facts) in hallucinated_facts. This is the "
    "most important axis — invented facts are a serious defect.\n"
    "- fluency: natural, native-quality writing in the target language.\n"
    "- tone: calm, concrete premium-brochure voice; penalise stacked superlatives (traumhaft/einzigartig/"
    "exklusiv) and clichés (once in a lifetime, must-see) and exclamation marks.\n"
    "- structure: opens with one short claim sentence (<=12 words), then short paragraphs, ~100-150 words, "
    "plain text (no headings/markdown/emoji).\n"
    "Be exacting; reserve 5 for genuinely excellent work."
)


def run_generate() -> None:
    samples = load_samples("generate")
    if not samples:
        print("no generation samples in samples/ (need kind=generate)")
        return
    import anthropic
    from app.services import prompts
    from app.services.units import english_variant
    judge = anthropic.Anthropic(api_key=KEY, max_retries=3, timeout=180)
    print(f"\n{'='*78}\nTEXT GENERATION — Opus judge ({len(samples)} samples)\n{'='*78}")
    totals = {m: {"faithful": 0, "fluency": 0, "tone": 0, "structure": 0, "halluc": 0,
                  "n": 0, "cost": 0.0, "secs": 0.0} for m in TEXT_MODELS}
    judge_cost = 0.0
    for s in samples:
        facts = s["facts"]
        variant = english_variant(facts.get("data", {}), s.get("region", "DE"))
        values = dict(
            language_name=prompts.language_name(s.get("language", "de"), variant),
            language_code=s.get("language", "de"),
            tone=prompts.TONES.get(s.get("tone_layout", "elegant"), "refined"),
            currency=facts.get("currency", "EUR"), area_unit=facts.get("area_unit", "m²"),
        )
        system = prompts.render("system", **values)
        text_kind = s.get("text_kind", "object")
        user = prompts.render(text_kind, facts_json=json.dumps(facts, ensure_ascii=False, indent=2),
                              photo_note="", **values)
        print(f"\n— {s['name']}  ({s['_file']})")
        for m in TEXT_MODELS:
            cl = client_for(m)
            t0 = time.perf_counter()
            try:
                out = cl.generate_text(system=system, user=user, facts=facts, kind=text_kind,
                                       language=s.get("language", "de"), images=None)
            except Exception as exc:  # noqa: BLE001
                print(f"    {m:<20} ERROR: {type(exc).__name__}: {exc}")
                continue
            secs = time.perf_counter() - t0
            tin, tout = _USAGE.last
            c = cost(m, tin, tout)
            jr = judge.messages.parse(
                model=JUDGE_MODEL, max_tokens=2000, system=JUDGE_SYSTEM,
                messages=[{"role": "user", "content":
                           f"<facts>\n{json.dumps(facts, ensure_ascii=False, indent=2)}\n</facts>\n\n"
                           f"<copy>\n{out}\n</copy>"}],
                output_format=Judgment,
            )
            judge_cost += cost(JUDGE_MODEL, jr.usage.input_tokens, jr.usage.output_tokens)
            j = jr.parsed_output
            print(f"    {m:<20} faith {j.faithful} fluency {j.fluency} tone {j.tone} struct {j.structure}"
                  f"  halluc {len(j.hallucinated_facts)}  {secs:4.1f}s  ${c:.4f}")
            for h in j.hallucinated_facts:
                print(f"        ! invented: {h}")
            print(f"        | {out.replace(chr(10), ' ⏎ ')[:300]}")
            t = totals[m]
            for k in ("faithful", "fluency", "tone", "structure"):
                t[k] += getattr(j, k)
            t["halluc"] += len(j.hallucinated_facts)
            t["n"] += 1
            t["cost"] += c
            t["secs"] += secs
    print(f"\n{'-'*78}\nGENERATION TOTALS  (judge cost this run: ${judge_cost:.3f})")
    for m in TEXT_MODELS:
        t = totals[m]
        n = t["n"] or 1
        per1k = t["cost"] / n * 1000
        print(f"  {m:<20} faith {t['faithful']/n:.2f}  fluency {t['fluency']/n:.2f}  "
              f"tone {t['tone']/n:.2f}  struct {t['structure']/n:.2f}  | hallucinations {t['halluc']}  "
              f"| {t['secs']/n:.1f}s/text  ${t['cost']/n:.4f}/text  (~${per1k:.2f} / 1000 texts)")
    _verdict(totals, TEXT_MODELS, key="halluc")


def _verdict(totals: dict, models: list[str], key: str) -> None:
    cheap, dear = models[0], models[-1]
    print(f"\n  reading it: if {cheap} shows more '{key}' than {dear}, or its quality numbers trail, keep "
          f"{dear} for this task. If they tie, {cheap} is ~20x cheaper — downgrade and re-check on more samples.")


if __name__ == "__main__":
    argv = sys.argv[1:]
    if "--pages" in argv:
        i = argv.index("--pages")
        SCAN_PAGES = 999 if argv[i + 1] == "all" else int(argv[i + 1])
        del argv[i:i + 2]
    if "--only" in argv:
        i = argv.index("--only")
        ONLY = argv[i + 1]
        del argv[i:i + 2]
    if "--models" in argv:
        i = argv.index("--models")
        EXTRACT_MODELS = TEXT_MODELS = [SHORT.get(m, m) for m in argv[i + 1].split(",")]
        del argv[i:i + 2]
    cmd = argv[0] if argv else "all"
    KEY = api_key()
    OUT.mkdir(exist_ok=True)
    if cmd in ("extract", "all"):
        print(f"(scans send up to {SCAN_PAGES} pages to vision; production default is 4 — change with --pages N|all)")
    if cmd in ("extract", "all"):
        run_extract()
    if cmd in ("generate", "all"):
        run_generate()
    if cmd not in ("extract", "generate", "all"):
        sys.exit(f"usage: run.py [extract|generate|all]  (got {cmd!r})")
