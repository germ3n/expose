import type { CSSProperties } from "react";
import type { DesignSpec } from "../types";
import { catalogFont, fontStack } from "./font-catalog";
import { contrastRatio, hexToRgb, readableOn, rgbToHex } from "./palette";

/** Resolved colors for a generated design (what the shared components read from the model). */
export function designColors(d: DesignSpec) {
  const p = d.palette;
  return {
    primary: p.accent,
    secondary: p.dark,
    accent: p.accent,
    surface: p.paper,
    ink: p.ink,
    onPrimary: readableOn(p.accent, p.paper, p.ink),
    onSecondary: readableOn(p.dark, p.paper, p.ink),
  };
}

/** The accent, lightened or darkened until it reads on the dark surface (statement and contact pages). */
function highlightOn(accent: string, dark: string, paper: string): string {
  const to = readableOn(dark, "#ffffff", "#000000");
  let [r, g, b] = hexToRgb(accent);
  const [tr, tg, tb] = hexToRgb(to);
  void paper;
  for (let i = 0; i < 14 && contrastRatio(rgbToHex(r, g, b), dark) < 4.6; i++) {
    r += (tr - r) * 0.15;
    g += (tg - g) * 0.15;
    b += (tb - b) * 0.15;
  }
  return rgbToHex(r, g, b);
}

/** `color` moved toward black or white until it reaches `min` contrast on `bg` (small text needs more than the accent). */
function ensureContrast(color: string, bg: string, min: number): string {
  if (contrastRatio(color, bg) >= min) return color;
  const to = readableOn(bg, "#000000", "#ffffff") === "#000000" ? "#000000" : "#ffffff";
  let [r, g, b] = hexToRgb(color);
  const [tr, tg, tb] = hexToRgb(to);
  for (let i = 0; i < 20 && contrastRatio(rgbToHex(r, g, b), bg) < min; i++) {
    r += (tr - r) * 0.12;
    g += (tg - g) * 0.12;
    b += (tb - b) * 0.12;
  }
  return rgbToHex(r, g, b);
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Colours of the cover (surface and text on it). */
export function coverColors(d: DesignSpec) {
  const p = d.palette;
  const bg = { dark: p.dark, paper: p.paper, accent: p.accent, panel: p.panel }[d.cover.tone];
  return { bg, fg: readableOn(bg, p.paper, p.ink) };
}

/**
 * CSS custom properties of a design, set on `.xp-doc`. The d2 stylesheet is written against these names only,
 * so every design is just a different set of values. Type sizes derive from body size and scale.
 */
export function designCssVars(d: DesignSpec): CSSProperties {
  const heading = catalogFont(d.type.heading, "poppins");
  const body = catalogFont(d.type.body, "inter");
  const pt = d.type.body_pt;
  const t = Math.max(0, Math.min(1, (d.type.scale - 1.16) / 0.32));
  const cover = coverColors(d);
  const f = d.frame;
  const panelBg = f.background === "panel";
  const vars: Record<string, string> = {
    "--d-ink": d.palette.ink,
    "--d-paper": d.palette.paper,
    "--d-panel": d.palette.panel,
    "--d-accent": d.palette.accent,
    "--d-dark": d.palette.dark,
    "--d-on-accent": readableOn(d.palette.accent, d.palette.paper, d.palette.ink),
    "--d-on-dark": readableOn(d.palette.dark, d.palette.paper, d.palette.ink),
    "--d-surface": panelBg ? d.palette.panel : d.palette.paper,
    "--d-card": panelBg ? d.palette.paper : d.palette.panel,
    "--d-muted": `color-mix(in srgb, ${d.palette.ink} 70%, ${panelBg ? d.palette.panel : d.palette.paper})`,
    "--d-line": `color-mix(in srgb, ${d.palette.ink} 16%, ${panelBg ? d.palette.panel : d.palette.paper})`,
    "--d-device": { accent: d.palette.accent, dark: d.palette.dark, panel: d.palette.panel }[f.device_tone],
    "--d-hi": highlightOn(d.palette.accent, d.palette.dark, d.palette.paper),
    "--d-accent-text": ensureContrast(d.palette.accent, panelBg ? d.palette.panel : d.palette.paper, 4.6),
    "--d-cover-bg": cover.bg,
    "--d-cover-fg": cover.fg,
    "--d-m": `${f.margin_mm}mm`,
    "--d-gap": `${{ airy: 6.5, regular: 5, tight: 3.8 }[f.density]}mm`,
    "--d-radius": `${f.radius_mm}mm`,
    "--d-dev": String(f.device_size),
    "--d-body": `${pt}pt`,
    "--d-leading": String(d.type.leading),
    "--d-lead": `${(pt * lerp(1.4, 1.75, t)).toFixed(2)}pt`,
    "--d-h2": `${(pt * lerp(1.2, 1.45, t)).toFixed(2)}pt`,
    "--d-stat": `${(pt * lerp(1.9, 2.7, t)).toFixed(2)}pt`,
    // the split page family has a ~100 mm text column: its titles are a little smaller, on every page alike
    "--d-title": `${(pt * lerp(2.35, 3.35, t) * (d.pages.compose === "split" || d.pages.compose === "overlay" ? 0.82 : 1)).toFixed(2)}pt`,
    "--d-price": `${(pt * lerp(2.7, 4.0, t)).toFixed(2)}pt`,
    "--d-cover": `${(pt * lerp(4.4, 6.6, t)).toFixed(2)}pt`,
    "--d-weight": String(d.type.weight),
    "--d-case": d.type.case === "upper" ? "uppercase" : "none",
    "--d-tracking": `${d.type.tracking}em`,
    "--d-hstyle": d.type.italic ? "italic" : "normal",
    "--x-font-heading": fontStack(heading),
    "--x-font-body": fontStack(body),
  };
  return vars as CSSProperties;
}

/** data-* attributes on every `.x2-page`; the stylesheet keys its variants on these. */
export function designDataAttrs(d: DesignSpec) {
  const f = d.frame;
  return {
    "data-device": f.device,
    "data-head": f.head,
    "data-foot": f.foot,
    "data-title": f.title,
    "data-image": f.image,
    "data-bg": f.background,
    "data-compose": d.pages.compose,
    "data-facts": d.pages.facts,
    "data-features": d.pages.features,
    "data-gallery": d.pages.gallery,
  } as const;
}
