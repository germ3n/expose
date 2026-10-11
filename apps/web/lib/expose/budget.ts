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

export function featuresNeed(d: DesignSpec, b: Budget, features: string[], extra: number): number {
  const style = d.pages.features;
  let h = b.title;
  if (features.length) {
    if (style === "chips") {
      const per = features.reduce((s, f) => s + f.length * 2.1 + 12, 0);
      h += (Math.ceil(per / b.width) + 0.3) * 10.5;
    } else {
      const c = cols(b.width, b.gap, MIN_COL.feature);
      h += Math.ceil(features.length / c) * (style === "columns" ? 13 : 11.5);
    }
  }
  if (extra) h += 14 + Math.ceil(extra / cols(b.width, b.gap, MIN_COL.fact)) * 12 + b.gap;
  return (h + b.gap) * 1.06;
}

/** How many characters of running text fit on a description page (with or without the page photo). */
export function descriptionCapacity(d: DesignSpec, b: Budget, withPhoto: boolean): number {
  const pt = d.type.body_pt + 0.3;
  const lineH = pt * 1.58 * PT_MM;
  const charW = pt * 0.5 * PT_MM;
  const c = cols(b.width, b.gap, MIN_COL.text);
  const colW = (b.width - (c - 1) * b.gap) / c;
  const leadPt = d.type.body_pt * (1.4 + ((d.type.scale - 1.16) / 0.32) * 0.35) * (d.pages.compose === "statement" ? 1.3 : 1);
  const leadH = 3 * leadPt * 1.3 * PT_MM + b.gap;
  const avail = b.body - b.title - (withPhoto ? b.photo : 0) - leadH - b.gap;
  const lines = Math.max(4, Math.floor(avail / lineH));
  return Math.max(500, Math.floor(lines * c * (colW / charW) * 0.66));
}
