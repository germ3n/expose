# Brochure design system (v2)

Generated designs are parametric (`DesignSpec`, version 2). Nothing is a preset; everything is adjustable.

| Piece | Where |
|---|---|
| Spec (schema) | `apps/api/app/schemas.py` (`DesignSpec`), `apps/web/lib/types.ts` |
| Generator | `apps/api/app/services/design.py` (+ `design_styles.py` style families, `design_color.py` palettes, `design_fonts.py` 65 faces) |
| Repair (the single gate) | `design.repair()`: clamps numbers, fixes contrast / font pairing / weights, upgrades v1 designs, cleans hand edits |
| Renderer | `apps/web/components/expose/d2/` (`Frame`, `parts`, `pages`, `Cover`, `d2.css`) |
| Content budgets | `apps/web/lib/expose/budget.ts` (what fits on a page; decides photo vs. no photo and where texts split) |
| Hand edits | `design.arrange` (page order, moved blocks `data-b="..."`), `lib/expose/arrange.ts` |
| Wizard controls | `components/wizard/DesignTweaks.tsx` (colours, type, margins, device, title style, page families, cover), `PageOrder.tsx`, drag in `PreviewPane.tsx` |
| AI path | `prompts/brochure.md` (design language) + `prompts/design.v1.md`; same `repair()` afterwards |

## Why it is valid by construction

- Every inner page is one grid: running head / body / running foot. The body is a flex column, so blocks cannot
  overlap; the last guard is `overflow: clip`.
- All page titles share one size and position; the title style (plain, rule, tag, number, bar) is a design choice.
- Lists and columns use `auto-fill` / `column-width`, so a narrow column simply gets fewer columns.
- The page family (photo band / photo column / type-led) decides where photos go; pages without a photo (or whose
  content would not fit with one) drop it and the content gets the space. Pages with little content set it larger.
- Small accent text uses `--d-accent-text` (accent pushed to >= 4.6:1), dark pages use `--d-hi`.

## How it is checked

`apps/api/scripts/qa_designs.py` renders generated designs as whole brochures in headless Chrome and measures
every page. It drives a harness page of the web app (`apps/web/app/qa`, only served with `QA_HARNESS=1`):

    cd apps/web && QA_HARNESS=1 npx next dev --port 3100
    cd apps/api && uv run --extra render python scripts/qa_designs.py --count 4000 --out /tmp/qa.json

Half of the designs come straight from the generator, half are the picker's layout sets in the palettes of the
bank plus four deliberately hostile palettes (grey on grey, pure black, clashing colours). Each design is
rendered with one of eight content fixtures (default, minimal, very long, house, no photos, long compound words,
English rental with one photo, Spanish commercial); add a fixture in `Harness.tsx` when a new kind of content
breaks something. Measured per page: page size, content outside the page, blocks reaching into the running head
or foot, overlapping text blocks, clipped content, text wider than its box, text under 6.4 pt, contrast against
the real background, broken images and nearly empty pages. 4,000 brochures (about 45,000 pages) take half a
minute.

State on 2026-10-13: the first run found defects in 334 of 640 brochures, nearly all with the extreme fixtures.
After the fixes below, the last 8,000 brochures were clean. What was changed:

- Long feature and detail lists continue on further pages (`splitFeatures`), and a long location text continues
  on text-only pages (`locationCapacity`); both used to be cut off at the page edge.
- The height estimates in `lib/expose/budget.ts` account for wrapping entries and for wide typefaces
  (`WIDE_FACES`, measured in the browser). The lead sentence is sized and budgeted by its length and the face.
- A facts page with neither price nor facts is left out.
- Long words break (`overflow-wrap`, hyphenation with the brochure's language); the price shrinks to its column.
- All text colours are derived with a guaranteed contrast on the surfaces they sit on (`designCssVars`), so a
  client's own palette cannot make text unreadable.
- Logos get a light plate on dark pages and dark covers; the contact page no longer repeats the logo in its footer.

Re-run it when changing `d2.css`, `budget.ts` or the page model.

## Fonts in the PDF

Every typeface of the catalogue must reach the PDF as an embedded font. Chromium cannot embed a variable font
file: it writes such text as "Type 3" (a drawing per letter), and PDF viewers then space those letters unevenly
and swallow word gaps (seen in macOS Preview). 46 of the 65 families exist on Google Fonts only as variable
files, so they are loaded as static files per weight from the `@fontsource/*` packages
(`apps/api/scripts/gen_font_catalog.py` writes `apps/web/lib/fonts-design.ts`; the legacy pairs in
`lib/fonts.ts` do the same). Checked on 2026-10-13 in the deployed worker image: 46 brochures (513 pages)
covering all typefaces contain no Type 3 text. When adding a typeface, check its PDF the same way
(`pymupdf`: a span whose font name starts with `Type3`); a weight or italic that has no file of its own is
synthesised by the browser and becomes Type 3 as well.
