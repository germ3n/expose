# Model comparison eval — Haiku 5.5 vs Sonnet 5.5

Decides, with numbers, whether a cheaper model is good enough for the exposé **extraction** and
**text-generation** paths before you change `deploy/terraform/config.auto.tfvars`
(`ANTHROPIC_MODEL_EXTRACT`, `ANTHROPIC_MODEL_TEXT`, `SHORT_TEXT_MODEL`).

It runs the **real production prompts** (`apps/api/prompts/*`) through the **real client**
(`app.integrations.anthropic_client.AnthropicAiClient`) — only the model id differs — so the result
reflects what production would actually do.

## Run

```bash
cd apps/api
export ANTHROPIC_API_KEY=$(gcloud secrets versions access latest \
  --secret=expose-anthropic-api-key --project expose-ai-project)   # or your own key

.venv/bin/python evals/model_compare/run.py extract     # extraction field accuracy (deterministic)
.venv/bin/python evals/model_compare/run.py generate    # text quality (judged by Opus 5.5)
.venv/bin/python evals/model_compare/run.py all
```

Every run calls the API and costs real money. The bundled seed set (3 + 2 samples) is a few cents,
most of it the Opus judge.

## How it scores

- **Extraction** is graded deterministically against the golden values in each sample. Per model you
  get accuracy % and counts of **wrong / missing / hallucinated** fields. A golden value of `null`
  means "the document does not state this" — the model filling it counts as a **hallucination** (the
  key failure mode: inventing a plot size for an apartment, rooms for a bare plot, Warmmiete for the
  price). Numbers match within 1 %; strings match loosely (case/whitespace/substring).
- **Generation** is scored by an **Opus 5.5 judge** on faithful / fluency / tone / structure (1–5),
  and it lists every invented fact. Faithfulness is the one that matters — a fluent text that invents
  "ruhige Lage" or a room size is worse than a plain one. The generated texts are printed so you can
  read them yourself; the judge is an aid, not the verdict.

Cost is reported per doc/text and projected per 1,000 — that's the lever you're weighing against quality.

## Testing the vision / scan path (where Haiku is most at risk)

A "scan" is a PDF with no text layer. Production detects it (`pdf_text()` < 50 chars) and sends the
first `max_pages=4` rendered pages to the model as images (`pdf_page_images`). `to_scan.py` makes such
PDFs by flattening pages to images (with a mild grayscale+speckle so OCR is actually exercised):

```bash
# flatten a real exposé into a scan:
.venv/bin/python evals/model_compare/to_scan.py pdf "../../examples/expose.pdf" \
    evals/model_compare/pdfs/scan_expose.pdf
# render a synthetic fact-sheet sample's text to a 1-page scan (golden still applies):
.venv/bin/python evals/model_compare/to_scan.py factsheet \
    evals/model_compare/samples/extract_01_haus_freiburg.json \
    evals/model_compare/pdfs/scan_fact_freiburg.pdf
```

The bundled seed already includes scans: 3 single-page fact-sheet scans (`extract_21..23`, full golden —
the clean text-vs-vision A/B) and 3 real brochure scans (`extract_30..32`).

**The page cap, measured.** On the real brochures the fact boxes sit on pages 9 / 11 / 6, past the 4-page
cap — so at the default a scanned brochure can't see them and accuracy is low *by design*. To measure
whether raising the cap is worth it, sweep the page count (the samples carry the full golden, so recovered
facts show up as accuracy gains):

```bash
.venv/bin/python evals/model_compare/run.py extract --pages 4      # production today
.venv/bin/python evals/model_compare/run.py extract --pages 10
.venv/bin/python evals/model_compare/run.py extract --pages all    # every page — WATCH THE COST
```

`--pages all` sends ~70+ page-images per model across the three real scans — far more input tokens than
the default. Read accuracy against `$/doc`: the point where accuracy stops climbing is the cap to set in
`extraction.pdf_page_images`. (Text PDFs are unaffected — `pdf_text()` already reads up to 30 pages.)

## Add your own exposés (do this before trusting the result)

The seed samples are synthetic. Real decisions need real inputs — especially **scanned** PDFs, which
hit the vision/OCR path where Haiku is weakest. Drop JSON files in `samples/`:

**Extraction — point it at a real PDF (preferred):**
```json
{
  "kind": "extract",
  "name": "short label",
  "currency": "EUR", "area_unit": "m²",
  "pdf_path": "pdfs/expose-xyz.pdf",
  "expected": { "price": 450000, "area_plot": null, "address.city": "Berlin" }
}
```
With `pdf_path` the eval runs the **same branch as `extraction.run()`**: `pdf_text()` first, and if the
PDF yields under 50 characters (a scan) it falls back to `pdf_page_images()` and the **vision/OCR path** —
the one where Haiku is most at risk. Each sample's line shows which path ran (`text-pdf` or `scan→vision`),
so you can confirm your scanned exposés actually exercised vision. Paths are relative to `apps/api`, or to
this eval dir; drop PDFs in `pdfs/`. Grab a few real **text** exposés and a few **scanned** ones.

**Extraction — inline text or images** (when you don't have the PDF handy):
```json
{
  "kind": "extract", "name": "short label", "currency": "EUR", "area_unit": "m²",
  "text": "the plain text of the fact sheet",
  "image_paths": ["pdfs/scan-page1.png"],
  "expected": { "price": 450000, "area_plot": null }
}
```

Either way the text is run through production's `redact()` + truncation before the model sees it, exactly
as in `extraction.run()`. List only the fields you want to assert in `expected`; use `null` for fields the
document does **not** state (hallucination check). Dotted keys for nested fields: `address.street`,
`energy.energy_class`.

**Generation** (`samples/generate_*.json`): `facts` must match what `texts.build_facts(..., kind="object")`
produces — the quickest way is to copy a real exposé's `data` JSON into `facts.data`. `tone_layout` is
the style layout key (`minimal`/`elegant`/`luxury`/`modern`).

## Not committed by default

This directory is a dev tool. It is not wired into CI and is safe to delete. If you want it in the repo,
commit it deliberately (and keep real exposé samples out of version control if they contain personal data
— the whole point of the redaction in production).
