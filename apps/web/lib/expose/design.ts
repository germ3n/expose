import type { CSSProperties } from "react";
import type { DesignSpec } from "../types";
import { catalogFont, fontStack } from "./font-catalog";
import { readableOn } from "./palette";

/** Resolved colors for a generated design (what components/ExposeScope read). */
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

/** Effective fill of the page-furniture shape. Overlap panels sit behind text, so they never use the dark tone. */
function shapeColor(d: DesignSpec): string {
  const { tone, device } = d.shape;
  if (device === "overlap" || device === "circle" || device === "arc" || device === "dots") return tone === "accent" ? `color-mix(in srgb, ${d.palette.accent} 16%, ${d.palette.paper})` : d.palette.panel;
  return tone === "dark" ? d.palette.dark : tone === "accent" ? d.palette.accent : d.palette.panel;
}

function coverColors(d: DesignSpec) {
  const p = d.palette;
  const bg = { dark: p.dark, paper: p.paper, accent: p.accent, panel: p.panel }[d.cover.tone];
  return { bg, fg: readableOn(bg, p.paper, p.ink) };
}

/**
 * CSS custom properties for a design, set on `.xp-doc`. The stylesheet (expose.css, "generated design"
 * section) is written against these names only, so every design is just a different set of values.
 */
export function designCssVars(d: DesignSpec): CSSProperties {
  const heading = catalogFont(d.type.heading, "poppins");
  const body = catalogFont(d.type.body, "inter");
  const pt = d.type.body_pt;
  const s = d.type.scale;
  const cover = coverColors(d);
  const pages = pagesOf(d);
  const vars: Record<string, string> = {
    "--d-ink": d.palette.ink,
    "--d-paper": d.palette.paper,
    "--d-panel": d.palette.panel,
    "--d-accent": d.palette.accent,
    "--d-dark": d.palette.dark,
    "--d-on-accent": readableOn(d.palette.accent, d.palette.paper, d.palette.ink),
    "--d-on-dark": readableOn(d.palette.dark, d.palette.paper, d.palette.ink),
    "--d-shape": shapeColor(d),
    "--d-cover-bg": cover.bg,
    "--d-cover-fg": cover.fg,
    "--d-angle": `${d.shape.angle}deg`,
    "--d-size": String(d.shape.size),
    "--d-cols": String(d.grid.columns),
    "--d-margin": `${d.grid.margin_mm}mm`,
    "--d-gutter": `${d.grid.gutter_mm}mm`,
    "--d-radius": `${d.radius_mm}mm`,
    "--d-rule": {
      hairline: "0.25mm solid var(--x-line)",
      thick: `0.8mm solid ${d.palette.ink}`,
      double: `1.1mm double color-mix(in srgb, ${d.palette.ink} 70%, ${d.palette.paper})`,
      none: "0 solid transparent",
    }[pages.rule],
    "--d-space": { airy: "1.3", regular: "1", tight: "0.78" }[pages.density],
    "--d-ratio": String(d.cover.photo_ratio),
    "--d-body": `${pt}pt`,
    "--d-leading": String(d.type.leading),
    "--d-u": `${(pt * d.type.leading).toFixed(2)}pt`,
    "--d-lead": `${(pt * (1.45 + ((s - 1.12) / 0.38) * 0.4)).toFixed(2)}pt`,
    "--d-title": `${(pt * (2.3 + ((s - 1.12) / 0.38) * 1.1)).toFixed(2)}pt`,
    "--d-stat": `${(pt * (1.9 + ((s - 1.12) / 0.38) * 0.9)).toFixed(2)}pt`,
    "--d-big": `${(pt * (3.6 + ((s - 1.12) / 0.38) * 2.4)).toFixed(2)}pt`,
    "--d-h3": `${(pt * s).toFixed(2)}pt`,
    "--d-h2": `${(pt * s ** 2).toFixed(2)}pt`,
    "--d-h1": `${(pt * s ** 3).toFixed(2)}pt`,
    "--d-display": `${(pt * s ** 4.6).toFixed(2)}pt`,
    "--d-heading-weight": String(d.type.heading_weight),
    "--d-heading-style": d.type.heading_italic && catalogFont(d.type.heading, "poppins").italic ? "italic" : "normal",
    "--d-numerals": d.type.numerals === "oldstyle" ? "oldstyle-nums" : "lining-nums",
    "--d-heading-case": d.type.heading_case === "upper" ? "uppercase" : "none",
    "--d-tracking": `${d.type.tracking}em`,
    "--x-font-heading": fontStack(heading),
    "--x-font-body": fontStack(body),
  };
  return vars as CSSProperties;
}

/** Page-level options with defaults, so designs generated before they existed still render. */
export function pagesOf(d: DesignSpec): NonNullable<DesignSpec["pages"]> {
  const pg: NonNullable<DesignSpec["pages"]> = {
    compose: "classic",
    rhythm: "dense",
    band: "none",
    background: "paper",
    text: "plain",
    features: "list",
    contact: "minimal",
    rule: "hairline",
    image: "flush",
    density: "regular",
    ...(d.pages ?? {}),
  };
  // studio compositions carry their own header; a band on only the classic pages made some pages bare
  return pg.compose === "classic" ? pg : { ...pg, band: "none" };
}

/** data-* attributes on every `.xp-page`; the stylesheet keys its variants on these. */
export function designDataAttrs(d: DesignSpec) {
  const pg = pagesOf(d);
  return {
    "data-compose": pg.compose,
    "data-band": pg.band,
    "data-bg": pg.background,
    "data-text": pg.text,
    "data-features": pg.features,
    "data-contact": pg.contact,
    "data-rule": pg.rule,
    "data-image": pg.image,
    "data-density": pg.density,
    "data-shape": d.shape.device,
    "data-head": d.furniture.head,
    "data-foot": d.furniture.foot,
    "data-section": d.furniture.section,
    "data-facts": d.facts,
    "data-gallery": d.gallery,
    "data-cover": d.cover.variant,
    "data-align": d.cover.align,
    "data-dropcap": d.type.drop_cap ? "on" : "off",
  } as const;
}
