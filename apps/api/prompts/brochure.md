# brochure.md: design language for generated exposés

> **This file is read by the app.** `app/services/prompts.py` loads it and `app/services/design.py` sends it to
> the model together with a brief about the property, so editing this file changes what gets generated.
> The code enforces the hard rules in section 8 and the parameter ranges in section 11 after generation.
> Designs are **composed per exposé, never picked from a preset list**. The three style families in section 9
> are inspiration, not templates; the reference designs in section 12 must not be copied.

Derived from the files in `examples/`:

| Ref | File | Pages | Character |
|---|---|---|---|
| **A** | `Herzogenaurach, Wiesengrund.pdf` (Vicus Group, office building) | 20 × A4 portrait | Corporate / investment. Diagonal cuts, slate + white. Bilingual DE/EN |
| **B** | `Leipzig, Schwägrichenstr.pdf` (Vicus Group, historic villa) | 28 × A4 portrait | Same system as A, sage-teal accent. Bilingual DE/EN |
| **C** | `expose.pdf` (INNfinity, Schwaz, residential new-build) | 25 spreads (cover single, rest double-page A4) | Luxury / lifestyle. Editorial, full-bleed renders, overlapping panels |
| **D** | `examples/*.jpg` (7 images) | n/a | Template moodboard, not real exposés: neutral editorial layouts (portfolio / listing decks) |

Numbers (fonts, sizes, colors) were extracted from the PDFs. Layout proportions (angles, panel sizes) were read off rendered pages and are approximate. Treat them as targets, not exact specs.

## 0. What they have in common (the actual "premium" signal)

1. **Photography does the work.** Every page is image-led. Text is small, restrained and sits on quiet areas or on solid panels, never fighting the image.
2. **One narrow palette per brochure.** One dark neutral + white + one muted accent (slate, sage-teal, or deep green-gray). No saturated brand colors. Color comes from the photos.
3. **Light-weight typography.** Light/Regular weights, condensed or geometric sans, small body size, generous leading, very few size steps.
4. **Shape is the only decoration.** A single geometric device (diagonal cuts in A/B, overlapping rectangles in C) repeats on every page. No icons-as-clip-art, borders, shadows or gradients.
5. **Whitespace is intentional.** Large empty areas are normal. Pages hold 1-3 text blocks, rarely more.
6. **Strict, repeating structure.** Cover → highlights → details → key facts → location → plans → contact, with a consistent page header/footer.

## 1. Page formats

- **Portrait A4 (210 × 297 mm)**, one page per sheet (A, B). Best for investment/commercial/single-asset exposés. Safe default for print + PDF.
- **Landscape spread** (2 × A4 portrait = 420 × 297 mm), page numbers `04 | 05` (C). Best for residential/lifestyle with big imagery.
- **Bleed:** images run to the page edge on all sides for hero pages; keep text ≥ 12 mm from trim (observed text minimum ≈ 5% of page width, i.e. ≈ 10 mm).
- **Length:** 20-28 pages (A, B), ~50 pages as 25 spreads (C). Do not go below 12 pages for "premium"; there is not enough room for a photo-led rhythm.

## 2. Design tokens

### 2.1 Typography (measured)

| Ref | Display / headings | Body | Notes |
|---|---|---|---|
| A, B | Univia Pro (Bold, Book, Thin) for logo/numbers; **Fira Sans Condensed** Medium for headings | **Fira Sans Condensed Light**, 10-12 pt; Light *Italic* for the English translation | Light weights dominate (about 70% of characters) |
| C | **Acumin Pro Condensed** Bold (headings), **New Hero** Light/UltraLight (body and large display), DIN 2014 (small labels) | New Hero Light **9 pt** | Large ghost numerals/labels (`#one`, `#two`) at ≈ 51 pt, UltraLight or Bold in a tint of the background |

Observed size scale (pt on A4): **9-12 body**, 14 sub-heading, 16-19 section heading, 22-26 page title, ~51 display ghost label. Roughly 5 steps in total.

Rules
- Max **2 families** per brochure (one condensed/grotesque for headings, one light sans for body). Weights: Light 300 body, Medium/Bold for headings only.
- Body 9-10 pt, leading ≈ 1.45-1.5, ragged right, max ≈ 45-60 characters per line (columns are narrow).
- Headings are short (1-5 words) and sentence-case or small caps. Numbered sections use `1 | Details zum Objekt` (number, pipe, title).
- Uppercase + wide tracking only for tiny labels (address, section tag, page header), never for paragraphs.
- Pull-quotes / claim lines: light weight, larger (14-16 pt), in the accent color, sometimes italic.

Web-safe equivalents for the generator (see `apps/web/lib/expose/font-pairs.ts`): Fira Sans Condensed → *Jost* or *Manrope*; Acumin/New Hero → *Inter* / *DM Sans*; serif accent (optional) → *Cormorant Garamond*.

### 2.2 Color (measured by character count)

| Ref | Text | Dominant surface / panel | Accent |
|---|---|---|---|
| A | `#3b3c43` slate | `#ffffff`; mid grey `#6e7077`, `#706f6f` for secondary text | none; red/blue only inside photos and logo |
| B | `#5f7577` sage-teal (headings), `#4a6f7f` | `#ffffff`, `#edeff0` light grey panels | sage-teal itself |
| C | `#3d433d` deep green-gray | `#ffffff`, `#d7d8d6` light grey panels, `#65776d` green-gray, `#262f24` / `#1d1d1b` near-black | `#65776d` (badges, ghost labels in a lighter tint) |

Palette recipe (per brochure, auto-derived from the logo or hero image):
- **Ink** = a dark desaturated neutral (not `#000`): L ≈ 25%, saturation < 10%.
- **Paper** = `#ffffff`.
- **Panel** = ink at ~8-12% (the light grey blocks), used as image backing and callout fill.
- **Accent** = one muted hue pulled from the hero photo or logo, saturation ≤ 25%. Used for headings, quote text, a badge and ghost labels only.
- **Dark panel** = ink at 100%, white text. Max 1-2 per spread.
- No gradients, drop shadows or more than one accent.

### 2.3 Spacing and grid

- **Grid:** 6 columns (portrait) / 12 columns (spread), gutter ≈ 5 mm, outer margin ≈ 10-12 mm; footer band ≈ 10 mm.
- Text columns are **2 columns of ≈ 40 mm** (A/B) or **1 column ≈ 60-70 mm** (C), never full page width.
- Images either **full-bleed** or snap to grid columns. Overlapping is allowed in C: a smaller image overlaps a grey panel and a larger image by 8-15 mm.
- Vertical rhythm: baseline ≈ 1.45 × body size; section gap ≈ 2 × body.

## 3. Page furniture (repeats on every page)

- **Header (A, B):** left `Exposé <Object name>` (light grey, 9 pt), right `VICUS GROUP AG`. In C there is no header; page numbers at the outer bottom corners, `04 | 05`.
- **Footer:** page number only, outer corner, 8 pt. Nothing else.
- **Section tag:** the ghost numeral or label (`2 | Key Facts`, `#one`) placed at the top-left of a dark panel or large and low-contrast at the page edge.
- **Vertical label (C):** brand/place name rotated 90° along the margin (`SILBERSTADT SCHWAZ`, `MARIACHER REAL ESTATE`), large, light grey. Used once per chapter.
- **Badge:** a circle (`Premiumobjekt > € 1,5 Mio.`) or a dark box with one number (`Vermietungsstand 100%`). Max one per spread.

## 4. Page types (the building blocks)

Each type below is a template with named slots. The generator fills slots; it does not invent layouts.

| # | Type | Used in | Layout | Slots |
|---|---|---|---|---|
| 1 | **Cover** | A, B, C | Hero photo full-bleed. A/B: a dark diagonal panel top-right with object name + address, white diagonal wedge bottom-right with logo. C: textured deep-green cover, centered logo and tagline, no photo | `hero_image`, `title`, `subtitle/address`, `logo` |
| 2 | **Full-bleed image** | A, B, C | Photo to the edges, no text or one small tint box. A/B: one tall photo; C: spread-wide render with a translucent caption box top-right (`Infinite Inspiration` + 1 line) | `image`, `caption_title`, `caption_text` (optional) |
| 3 | **Investment highlights** | A, B | Photo background, left tall white diagonal panel with 3 headlined paragraphs; right dark diagonal panel with the English translation | `highlights[3]` (title ≤ 5 words + 25-45 words) |
| 4 | **Chapter opener / key facts** | A, B | Photo with a dark vertical diagonal panel holding `2 | Key Facts`, then a white lower panel with the fact table | `section_title`, `facts[]` |
| 5 | **Details page** | A, B | Photo top 55-60%, text below in 2 columns, DE/EN pair | `heading`, `body_de`, `body_en` |
| 6 | **Feature trio** | A, B | Photos in a diagonal collage, 3 icon + heading + short text blocks | `features[3]`: icon, title, text ≤ 35 words |
| 7 | **Editorial spread (image + panel)** | C | One large image + 1-2 small images overlapping a light-grey panel; heading with a tiny label (`#one` / `Offener Wohnbereich`), a quote mark, 2 short paragraphs in a narrow column | `images[2-3]`, `label`, `title`, `quote`, `body` |
| 8 | **Section divider** | C | Dark panel with the unit name in large ghost type, short intro, a small box with key figures (area, rooms, terrace) beside a full-bleed render | `unit_name`, `intro`, `figures[]` |
| 9 | **Floor plan** | A/B (per floor, plan fills the page), C (two plans per spread) | Plan centered on white, title above, rotated ghost label on the margin. Plans are the only place with rendering color (muted beige/green) | `plan_image`, `floor_name`, `area_summary` |
| 10 | **Location / macro** | A, B, C | Stylized light-grey map with a highlighted target ring and numbered POI dots; legend list with travel times | `map`, `poi[]` (name, minutes), `region_text` |
| 11 | **Fit-out / specification** | C | 3-4 material close-ups in a staggered collage, each with a one-line caption + 25-40 word text | `items[3-4]`: image, title, text |
| 12 | **About / agent** | C | Portrait photo + 2-3 mood images, one boxed quote in the accent color | `portrait`, `name`, `bio`, `quote` |
| 13 | **Contact (back cover)** | A, B | Light-grey diagonal strip with logo top, contact block bottom, URL in bold | `company`, `address`, `phone`, `email`, `url` |
| 14 | **Table of contents** | C | Dark page, 4 columns of chapter headings with page numbers, with a highlighted block for the main chapters | `chapters[]` |

### Recommended sequence (default)

```
1  Cover
2  Full-bleed image
3  Investment highlights  (or Intro: 1 claim line + 2 short paragraphs)
4  Details page ×1-2      (object story, architecture, history)
5  Full-bleed / editorial ×N (one per room family: living, kitchen, bedroom, outdoor)
6  Key facts
7  Location / macro       (map + POIs + travel times)
8  Fit-out / specification (optional, residential)
9  Floor plans            (one per floor)
10 Contact
```

Rhythm rule: never two text-heavy pages in a row. Alternate image page → text page → image page. Insert a full-bleed image after every 2 text pages.

## 5. Shape language

Pick **one** device per brochure and apply it to everything.

- **Diagonal** (A, B): all cuts share one angle (≈ 30-35° from horizontal). Panels are white (readable text over photo), dark ink (headings/highlights) or accent tint. Photos are clipped into the diagonal wedge. Corner wedges (bottom-right) are white or light grey and carry the page number.
- **Overlap** (C): rectangular light-grey panels sit behind and partly under photos; images overlap each other by 8-15 mm; text sits on the grey panel or on white. No rotation, no rounded corners.

Both devices do the same job: they let text sit on a calm surface *on top of* a photo-led page.

## 6. Content structure and voice

### 6.1 Content blocks

1. **Claim / title**: one line (e.g. `Die Villa ist ein Glanzstück im Leipziger Zentrum-Süd.`, `Von Grund auf mehr als ein Zuhause.`).
2. **Highlights**: 3 items, bold title + 25-45 words. Cover location, quality of life, the property's unique feature (facade, architecture, tenant).
3. **Details**: construction year, history, architect, renovation, structure, technical data in 80-140 words.
4. **Key facts** (table, label bold / value regular): address, property type, year built, renovation, plot number, plot size, total / usable area, parking spaces, rent/occupancy, price if relevant.
5. **Macro/micro location**: city/region facts (population, purchasing power, employers), transport (motorway/airport/station minutes), neighborhood.
6. **Unit / room descriptions**: area, persons, terrace/garden/cellar size, 2 short paragraphs per room type.
7. **Specification**: floors, ceilings, doors, windows, heating/energy, smart-home, PV.
8. **Contact**.

### 6.2 Voice

- Confident and concrete: numbers, materials, minutes, m². No stacked superlatives ("traumhaft, einzigartig, exklusiv") without a fact.
- Short sentences, active voice; ≤ 45 words per paragraph, ≤ 4 lines per paragraph in the final layout.
- Headline = noun phrase or one short statement; lead-ins use a kicker in English for luxury (`Infinite Inspiration`, `Limitless Luxury`, `Everlasting Elegance`) only when the brand is already bilingual or international.
- **Bilingual pattern (A, B):** German in regular weight, English translation in *light italic* directly beneath/beside; headings are repeated in both. Keep the English block the same length as the German.
- Omit unknown facts. Never invent figures, tenants, architects or distances.

## 7. Imagery rules

- Hero + first spread must be the strongest exterior or the most atmospheric interior. Portrait-orientation crops for A4 covers, wide 2:1 renders for spreads.
- Prefer sky, daylight/golden hour or evening interior shots; avoid flash, fisheye, cluttered rooms.
- Minimum effective resolution 200 dpi at print size; a full-bleed A4 needs ≈ 2480 × 3508 px, a spread ≈ 4960 × 3508 px.
- Maps: restyle to light grey with one accent route/ring; no default Google colors.
- Floor plans: flat, desaturated, north arrow optional, labels ≥ 6 pt, area per room if available.
- Logo: bottom-right on a white wedge/panel (A, B), centered on the cover (C). Never on top of a busy photo area.

## 8. Do / Don't

**Do**
- Use one accent and one shape device.
- Leave ≥ 30% of every page empty or photo only.
- Put text on solid panels (white, grey, dark) whenever it overlaps a photo.
- Number pages and sections consistently.
- Keep body ≥ 9 pt.

**Don't**
- Use more than two fonts or more than three weights.
- Use full-width text lines across a page.
- Put text over a photo without a panel or a dark tint.
- Use gradients, shadows, stock icons, clip-art, borders or frames.
- Use pure black, saturated brand colors or rounded "app-like" cards.
- Fill a slot with filler copy when the data is missing; drop the slot.

## 9. Mapping to the app

| This doc | Where it plugs in |
|---|---|
| §2 tokens | `DesignSpec.palette/type/frame` (`app/schemas.py`), generated in `app/services/design.py` |
| §4 page types | `apps/web/components/expose/d2/*` (one component per type), `d2/render.tsx` |
| §5 shape devices | `DesignSpec.frame.device` + `cover`, rendered by `d2/Frame.tsx` / `d2/Cover.tsx` from CSS variables |
| §6 content + voice | `prompts/system.v2.md`, `object.v2.md`: voice rules used by text generation |
| §7 imagery | upload validation (`apps/api/app/services/files.py`): warn below the §7 resolution |
| §8 do/don't | lint step after layout: fail on >2 fonts, text over photo without panel, body < 9 pt |

### Style families (priors, not presets)

These describe tendencies the references share. A generated design may sit between families, pick another shape
device or palette, and always has its own angle, proportions, colors and type.

1. **Corporate diagonal** (A/B): slate or sage accent, diagonal cuts, condensed sans, numbered sections → commercial and investment sales.
2. **Editorial overlap** (C): deep green-gray, overlapping panels, large renders, ghost labels → residential and new-build.
3. **Quiet neutral** (from D): warm greige palette, wide margins, sparse text, large numerals → interiors, rentals, boutique listings.

## 10. Open points

- Fira Sans Condensed, Acumin Pro, New Hero and Univia Pro are not all free; verify licenses before embedding. Use the web-safe equivalents in §2.1 for generated output.
- A and B come from the same agency template; do not over-fit the generator to its exact diagonal look. C is the better target for residential.
- D is template art, not real listings. It shows the layout language (greige, thin type, huge section numerals) but no real content structure, so do not take copy rules from it.

## 11. Design parameters (what a generated design consists of)

A design is a `DesignSpec` (version 2). The model returns **only** this JSON object; values outside the ranges are
clamped and the design is repaired (contrast, font pairing). A design styles the **whole document**: cover, facts,
description, features, gallery, floor plan, location, legal and contact page all follow it, and every inner page
puts its title in the same place at the same size.

| Group | Field | Allowed values |
|---|---|---|
| palette | `ink`, `paper`, `panel`, `accent`, `dark` | hex colors. ink/paper contrast ≥ 7:1, accent/paper ≥ 3.2:1, panel visibly different from paper (≥ 1.12:1), light text on `dark` ≥ 4.5:1. A dark-page brochure is allowed: a deep `paper`, light `ink` |
| type | `heading`, `body` | font ids from the catalog below. Pairing and weight rules are enforced |
| type | `scale` 1.16-1.48, `weight` 300-700, `case` none/upper, `tracking` -0.03-0.14 em, `body_pt` 9-10.6, `leading` 1.4-1.72, `italic` | |
| frame | `margin_mm` 14-26 | page margin |
| frame | `head` | none, minimal, rule (running head) |
| frame | `foot` | none, number, rule (running foot) |
| frame | `title` | plain, rule, tag, number, bar (how every page title is set) |
| frame | `device` | none, bar (top), edge (left), corner (bottom right), frame (inset border), dots; exactly one per brochure, repeated on every page |
| frame | `device_tone` accent/dark/panel, `device_size` 0.3-1 | |
| frame | `background` | paper, panel |
| frame | `density` | airy, regular, tight |
| frame | `image` | flush, inset (photo treatment on inner pages) |
| frame | `radius_mm` 0-4 | one corner radius everywhere |
| cover | `variant` | bleed (full photo, text on a scrim), split (panel left, photo right), band (photo above, panel below), frame (framed photo on paper), type (large type, photo block) |
| cover | `tone` dark/paper/accent/panel, `align` left/center | |
| pages | `compose` | hero (photo band under the title), split (photo column beside the text), statement (type-led, large lead), overlay (full-bleed photo with angled translucent panels carrying the text; suits angular, graphic or corporate designs): the page family of facts, description and features |
| pages | `rhythm` | dense, paced, editorial: paced adds a statement page and full-bleed photo pages, editorial also adds chapter openers |
| pages | `facts` | list, cards, columns |
| pages | `features` | list, chips, columns |
| pages | `gallery` | grid, mosaic, strip |
| meta | `seed` (given), `name` (short human label), `concept` (the style family id below), `version` 2 | |

Do **not** output `arrange`; it holds hand edits made by the user.

### Typeface catalog and fit rules

The font must fit the design: a typeface carries a mood, so choose it from the brochure's character, not by
habit. The `moods` column lists the characters each face suits. Rules (the app enforces them):

- **Pairing:** a heading face may only be combined with a body face of a different, compatible role, or be used
  for the body itself. Condensed headings take a grotesk, geometric or text-serif body. Geometric headings take
  a grotesk or text-serif body. Grotesk headings take a text-serif body (or themselves). Display serifs take a
  grotesk or geometric body, never a second serif. Two different faces of the same role clash.
- **Weights:** `weight` must be one the face has (column "heading weights"); faces with a single weight are
  always 400. Avoid weight 300 on dark pages.
- **Capitals:** `case: upper` only where `caps` is `ok` or `only`; `only` faces are always capitals.
  Capitals want tracking +0.05 to +0.12 em; display serifs want near zero.
- **Italics:** `italic` only for faces marked `+italic`, never together with capitals.
- **Body text:** only faces with "use as body: yes".

{{FONT_CATALOG}}

### Style families

A good brochure is one idea carried through every page, not a pile of independent options. Start by choosing a
family (write its id into `concept`), then let it decide the cover, the device, the page family, the type and
the palette, so that everything belongs together. You may bend a family, but not break it.

{{DIRECTIONS}}

Coupling rules the app also enforces when it scores a design:
- the cover agrees with the device (a frame device wants a frame cover; no device wants bleed, frame or band);
- the page-title style follows the page family (statement: number or tag; split or overlay: bar or number; hero: rule or number);
- one corner radius, one divider style and one device everywhere.

### How to compose a design

1. Read the brief: travel style (budget, comfort, luxury, family, adventure, culture, relax), the interests, the destination, brand color, photo count.
2. Pick a family and write its id into `concept`. Decide the character in one sentence, then derive the
   parameters from it. Do not start from defaults and fill in.
3. Choose **one** device and use it consistently.
4. Anchor the palette on the brand color when given; otherwise on a hue that suits the destination, the style of the trip and the photos.
   One accent only, muted. Dark surfaces are tinted, never pure black.
5. Pair type deliberately: a distinctive heading with a quiet body.
6. Compose the **whole document** from the same idea: the cover, the page title style, the device, the image
   treatment should read as one system, not as independent choices.
7. Vary boldly between brochures: a quiet airy listing and a dark, graphic one are both valid outputs.
8. Keep the rules of section 8. When in doubt, remove decoration rather than add it.
