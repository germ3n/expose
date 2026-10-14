import type { DesignSpec } from "../types";

/**
 * How much content fits on one inner page of a design. These are estimates in millimetres, derived from the
 * design's own margins, type sizes and page family; they decide whether a page keeps its photo and where long
 * texts are split. The QA harness (and the tests) check them against real renderings.
 */
const PT_MM = 0.3528;
const GAPS = { airy: 6.5, regular: 5, tight: 3.8 } as const;
const MIN_COL = { text: 66, fact: 46, feature: 48 };

/** Overlay page family: the photo strip right of the text panel and the free height below the text (slanted edge). */
export const OVERLAY_RIGHT_MM = 80;
export const OVERLAY_BOTTOM_MM = 76;

export interface Budget {
  /** Height of the body area (between running head and foot), mm. */
  body: number;
  /** Width of the text column, mm. */
  width: number;
  gap: number;
  /** Height of the page title block incl. spacing. */
  title: number;
  /** Height the photo of the page family takes (0 for the split family: it has its own column). */
  photo: number;
}

export function budgetOf(d: DesignSpec): Budget {
  const m = d.frame.margin_mm;
  const gap = GAPS[d.frame.density];
  const compose = d.pages.compose;
  // overlay: the text sits on the left panel (OVERLAY_RIGHT_MM of the page stay photo) and ends above its slanted edge
  const width = compose === "split" ? 210 - 2 * m - 66 - gap : compose === "overlay" ? 210 - m - OVERLAY_RIGHT_MM : 210 - 2 * m;
  const photo = compose === "hero" ? (d.frame.image === "inset" ? 64 : 70) + gap : compose === "statement" ? 56 + gap : 0;
  const titlePt = d.type.body_pt * (2.35 + ((d.type.scale - 1.16) / 0.32) * 1.0) * (compose === "split" || compose === "overlay" ? 0.82 : 1);
  const body = compose === "overlay" ? 297 - m - OVERLAY_BOTTOM_MM - 26 : 297 - 2 * m - 26;
  return { body, width, gap, title: 6 + titlePt * PT_MM * 1.08 + gap, photo };
}

const cols = (width: number, gap: number, min: number) => Math.max(1, Math.floor((width + gap) / (min + gap)));

/** Height needed by the facts page without its photo. */
export function factsNeed(d: DesignSpec, b: Budget, n: { facts: number; stats: number; price: boolean }): number {
  const c = cols(b.width, b.gap, MIN_COL.fact);
  const rowH = { list: 11.5, cards: 17, columns: 15.5 }[d.pages.facts];
  const rows = Math.ceil(n.facts / c);
  const pricePt = d.type.body_pt * (2.7 + ((d.type.scale - 1.16) / 0.32) * 1.3);
  return b.title + (n.price ? 8 + pricePt * PT_MM + b.gap : 0) + (n.stats ? 24 + b.gap : 0) + rows * rowH * 1.22 + b.gap;
}

/**
 * Heading faces that run clearly wider than the catalogue's median (measured in the browser: average glyph width
 * relative to that median). Narrower faces need no entry: budgeting them as "normal" only leaves spare room.
 */
const WIDE_FACES: Record<string, number> = {
  unbounded: 1.31, cinzel: 1.17, "libre-baskerville": 1.14, montserrat: 1.12, "young-serif": 1.1, sora: 1.09, poppins: 1.09,
};

/** How much wider than a typical face the design's headings run (capitals add to it). */
export function headingWidth(d: DesignSpec): number {
  return (WIDE_FACES[d.type.heading] ?? 1) * (d.type.case === "upper" ? 1.12 : 1) * (1 + Math.max(0, d.type.tracking) * 1.6);
}

/** The same for the body face (running text, list entries). */
export function bodyWidth(d: DesignSpec): number {
  return WIDE_FACES[d.type.body] ?? 1;
}

type FactLen = { label: string; value: string };
/** Average glyph width at a type size, in mm (measured over the catalogue; wide display faces run larger). */
const glyph = (pt: number) => pt * 0.52 * PT_MM;
const wrapLines = (chars: number, width: number, pt: number) => Math.max(1, Math.ceil((chars * glyph(pt)) / Math.max(8, width)));

/** A page with few features and hardly any details is set larger (see `data-fill="sparse"` in d2.css). */
export function sparseFeatures(features: number, extra: number): boolean {
  return features <= 8 && extra <= 2;
}

/** Height of a list of facts in the design's facts style (rows of label and value, wrapping accounted for). */
function factRowsHeight(d: DesignSpec, b: Budget, facts: FactLen[]): number {
  const style = d.pages.facts;
  const c = cols(b.width, b.gap, MIN_COL.fact);
  const colW = (b.width - (c - 1) * b.gap) / c;
  const valueLine = d.type.body_pt * 1.2 * 1.3 * PT_MM;
  const valuePt = d.type.body_pt * 1.2 * headingWidth(d); // for widths only
  const labelLine = 7.2 * 1.35 * PT_MM;
  let h = 0;
  for (let i = 0; i < facts.length; i += c) {
    let row = 0;
    for (const f of facts.slice(i, i + c)) {
      const inner = style === "cards" ? colW - 6.4 : colW;
      const labelLines = wrapLines(f.label.length * 1.1, inner, 7.2); // uppercase and letter-spaced
      const valueLines = wrapLines(f.value.length, inner, valuePt * 1.1);
      const oneLine = style === "list" && (f.label.length * 1.1 * glyph(7.2) + f.value.length * glyph(valuePt * 1.1) + 3 <= inner);
      const text = oneLine ? valueLine : labelLines * labelLine + valueLines * valueLine + 1;
      row = Math.max(row, text + (style === "cards" ? 4.8 : style === "columns" ? 2.9 : 4.7));
    }
    h += row + (style === "cards" ? b.gap * 0.6 : style === "columns" ? b.gap * 0.9 : 0);
  }
  return h;
}

/** Height the features page needs without its photo. `extra`: the detail facts, or just how many there are. */
export function featuresNeed(d: DesignSpec, b: Budget, features: string[], extra: number | FactLen[]): number {
  const style = d.pages.features;
  const xs: FactLen[] = typeof extra === "number" ? Array.from({ length: extra }, () => ({ label: "", value: "" })) : extra;
  const sparse = sparseFeatures(features.length, xs.length);
  const size = d.type.body_pt * (sparse ? 1.4 : 1.12);
  const lineH = size * d.type.leading * PT_MM;
  const pt = size * bodyWidth(d); // for widths only: a wide body face wraps earlier
  let h = b.title;
  if (features.length) {
    if (style === "chips") {
      const padX = sparse ? 12 : 8;
      const padY = sparse ? 6 : 3.8;
      let x = 0;
      let rowH = 0;
      for (const f of features) {
        const w = Math.min(b.width, f.length * glyph(pt) + padX);
        const itemH = wrapLines(f.length, b.width - padX, pt) * lineH + padY;
        if (x > 0 && x + w > b.width) {
          h += rowH + 2.4;
          x = 0;
          rowH = 0;
        }
        x += w + 2.4;
        rowH = Math.max(rowH, itemH);
      }
      h += rowH;
    } else {
      const c = cols(b.width, b.gap, sparse ? 68 : MIN_COL.feature);
      const colW = (b.width - (c - 1) * b.gap) / c;
      const marker = style === "columns" ? 12 : 7.7; // bullet or running number, plus the gap to the text
      const pad = style === "columns" ? 4.9 : (sparse ? 8 : 5) + 0.25;
      for (let i = 0; i < features.length; i += c) {
        const lines = Math.max(...features.slice(i, i + c).map((f) => wrapLines(f.length, colW - marker, pt)));
        h += lines * lineH + pad;
      }
    }
  }
  if (xs.length) {
    const h3 = d.type.body_pt * (1.5 + ((d.type.scale - 1.16) / 0.32) * 0.5) * 1.15 * PT_MM + 2;
    h += b.gap + h3 + factRowsHeight(d, b, xs);
  }
  return (h + b.gap) * 1.05;
}

/**
 * Size factor of the lead (the opening sentence, set in the heading face): wide faces and long sentences are set
 * smaller, so the lead stays a few lines instead of taking over the page. Written to `--lead-k` by the page.
 */
export function leadScale(d: DesignSpec, chars: number): number {
  return Math.min(1, 1.05 / headingWidth(d)) * (chars > 170 ? 0.9 : 1);
}

/**
 * How many characters of running text fit on a description page (with or without the page photo).
 * `leadChars`: length of the lead on this page, 0 on continuation pages.
 */
export function descriptionCapacity(d: DesignSpec, b0: Budget, withPhoto: boolean, leadChars = 150): number {
  // the split family gives its photo column back to the text when the page carries no photo
  const b = d.pages.compose === "split" && !withPhoto ? { ...b0, width: 210 - 2 * d.frame.margin_mm } : b0;
  const pt = d.type.body_pt + 0.3;
  const lineH = pt * 1.58 * PT_MM;
  const charW = pt * 0.5 * PT_MM * bodyWidth(d);
  const c = cols(b.width, b.gap, MIN_COL.text);
  const colW = (b.width - (c - 1) * b.gap) / c;
  const leadPt =
    d.type.body_pt * (1.4 + ((d.type.scale - 1.16) / 0.32) * 0.35) * (d.pages.compose === "statement" ? 1.3 : 1) * leadScale(d, leadChars);
  const leadLines = leadChars ? Math.max(2, Math.ceil((leadChars * glyph(leadPt * headingWidth(d))) / b.width)) : 0;
  const leadH = leadLines ? leadLines * leadPt * 1.3 * PT_MM + b.gap : 0;
  const avail = b.body - b.title - (withPhoto ? b.photo : 0) - leadH - b.gap;
  const lines = Math.max(4, Math.floor(avail / lineH));
  return Math.max(500, Math.floor(lines * c * (colW / charW) * 0.78));
}

/**
 * Features and detail facts over as many pages as they need: each page takes what fits without the page photo
 * (the page drops its photo by itself when the content needs the room). Returns index ranges [from, to).
 */
export function splitFeatures(d: DesignSpec, features: string[], extra: FactLen[]): { features: [number, number]; extra: [number, number] }[] {
  const b = budgetOf(d);
  const limit = b.body * 0.93;
  const pages: { features: [number, number]; extra: [number, number] }[] = [];
  let f = 0;
  let x = 0;
  while (f < features.length || x < extra.length) {
    // the largest share that fits, not the first that fails: up to 8 entries are set larger ("sparse"), so 8 can
    // be too many where 11 at the normal size fit
    let nf = 0;
    for (let k = 1; f + k <= features.length; k++) if (featuresNeed(d, b, features.slice(f, f + k), []) <= limit) nf = k;
    if (nf === 0 && f < features.length) nf = 1; // one very long entry still gets its page
    let nx = 0;
    if (f + nf >= features.length) {
      // the details follow the last features on the same page as far as they fit
      const shown = features.slice(f, f + nf);
      while (x + nx < extra.length && featuresNeed(d, b, shown, extra.slice(x, x + nx + 1)) <= limit) nx++;
      if (nx === 0 && nf === 0) nx = 1;
    }
    pages.push({ features: [f, f + nf], extra: [x, x + nx] });
    f += nf;
    x += nx;
    if (pages.length > 40) break; // never loop on impossible input
  }
  return pages;
}

/** Map height on the location page: the map gives way to long texts and many nearby places. */
export function mapHeight(textChars: number, groups: number): number {
  let h = 76;
  if (textChars > 450) h -= 10;
  if (textChars > 800) h -= 10;
  if (groups > 4) h -= 8;
  if (groups > 6) h -= 6;
  return Math.max(42, h);
}

/** Characters of running text (set in columns of `colMin` mm) that fit into `avail` mm of height. */
function textCapacity(d: DesignSpec, b: Budget, avail: number, colMin: number): number {
  const pt = d.type.body_pt + 0.3;
  const lineH = pt * 1.58 * PT_MM;
  const charW = pt * 0.5 * PT_MM * bodyWidth(d);
  const c = cols(b.width, b.gap, colMin);
  const colW = (b.width - (c - 1) * b.gap) / c;
  const lines = Math.max(0, Math.floor(avail / lineH));
  return Math.floor(lines * c * (colW / charW) * 0.78);
}

/**
 * How much of the location text fits on the location page next to the map and the nearby places, and how much
 * on a continuation page that carries only text. `groups` = number of entries of each nearby-places group.
 */
export function locationCapacity(d: DesignSpec, hasMap: boolean, textChars: number, groups: number[]): { first: number; rest: number } {
  // the location page has no photo column: the text runs over the full width in every page family
  const b = { ...budgetOf(d), width: 210 - 2 * d.frame.margin_mm };
  const gcols = cols(b.width, b.gap, 60);
  const rowH = 7 + Math.max(0, ...groups) * (d.type.body_pt * 1.5 * PT_MM + 2.2);
  const rows = Math.ceil(groups.length / gcols);
  const groupsH = rows ? rows * rowH + (rows - 1) * b.gap * 0.9 + b.gap : 0;
  const rest = Math.max(600, textCapacity(d, b, b.body - b.title - b.gap, 78));
  // the page draws the map at mapHeight() of the text it shows: a long text shrinks the map before it moves on
  const fit = (chars: number) => {
    const mapH = hasMap ? mapHeight(chars, groups.length) + b.gap : 0;
    return textCapacity(d, b, b.body - b.title - mapH - groupsH - b.gap, 78);
  };
  if (textChars <= fit(textChars)) return { first: textChars, rest };
  // the share that stays on the page is shorter than the whole text, so its map may be taller: settle on a size
  let first = fit(textChars);
  for (let i = 0; i < 3; i++) first = Math.min(first, fit(first));
  return { first: Math.max(0, first), rest };
}
