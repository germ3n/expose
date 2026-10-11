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

## How it was checked

A throw-away harness rendered 1000 generated designs against six content fixtures (minimal, very long, house,
no photos, long compound words, default) in Chrome and measured every page: clipped content, text wider than its
box, blocks outside the page, overlapping blocks, device-to-text gap, text under 6.6 pt, contrast against the real
background, title size and position per document. Final run (1000 designs x ~12 pages): no overflow, overlap,
contrast, device-gap, tiny-text or title inconsistencies; 4 pages clipped by <= 6 mm, tuned afterwards.
Re-run it when changing `d2.css` or `budget.ts` (a page that renders each design with `buildExposeModel` and
`renderPage`, then measures `.x2-page` elements, is enough).
