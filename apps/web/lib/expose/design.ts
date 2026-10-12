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

/** `t` parts of `a`, the rest `b` (what CSS color-mix does), as a hex colour. */
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(lerp(br, ar, t), lerp(bg, ag, t), lerp(bb, ab, t));
}

/** `color` readable (at least `min`) on every one of the backgrounds it is used on. */
const readableOnAll = (color: string, bgs: string[], min: number) => bgs.reduce((c, bg) => ensureContrast(c, bg, min), color);

/** Colours of the cover (surface and text on it). */
export function coverColors(d: DesignSpec) {
  const p = d.palette;
  const bg = { dark: p.dark, paper: p.paper, accent: p.accent, panel: p.panel }[d.cover.tone];
  // 6:1 and not just "the better of two": the small cover lines are set at reduced opacity, and a client's own
  // palette may offer no colour that reads on this tone
  return { bg, fg: ensureContrast(readableOn(bg, p.paper, p.ink), bg, 6) };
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
  // Text colours are derived, never taken raw: whatever palette a client enters, running text, small labels and
  // text on the dark and accent surfaces stay readable on the surfaces they actually sit on.
  const surface = panelBg ? d.palette.panel : d.palette.paper;
  const card = panelBg ? d.palette.paper : d.palette.panel;
  const ink = readableOnAll(d.palette.ink, [surface, card], 6);
  const muted = readableOnAll(mix(ink, surface, 0.7), [surface, card], 4.5);
  const onDark = ensureContrast(readableOn(d.palette.dark, d.palette.paper, d.palette.ink), d.palette.dark, 6);
  const mutedOnDark = readableOnAll(mix(onDark, d.palette.dark, 0.84), [d.palette.dark, mix(onDark, d.palette.dark, 0.09)], 4.5);
  // the plate behind a logo: the palette's lightest colour when that is really light (a dark palette has light
  // ink), otherwise plain white
  const lum = (c: string) => contrastRatio(c, "#000000") * 0.05 - 0.05;
  const lightest = [d.palette.paper, d.palette.panel, d.palette.ink].sort((x, y) => lum(y) - lum(x))[0];
  const vars: Record<string, string> = {
    "--d-logo-plate": lum(lightest) >= 0.8 ? lightest : "#ffffff",
    "--d-ink": ink,
    "--d-paper": d.palette.paper,
    "--d-panel": d.palette.panel,
    "--d-accent": d.palette.accent,
    "--d-dark": d.palette.dark,
    "--d-on-accent": ensureContrast(readableOn(d.palette.accent, d.palette.paper, d.palette.ink), d.palette.accent, 4.5),
    "--d-on-dark": onDark,
    "--d-surface": surface,
    "--d-card": card,
    "--d-muted": muted,
    "--d-muted-on-dark": mutedOnDark,
    "--d-line": `color-mix(in srgb, ${ink} 16%, ${surface})`,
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
