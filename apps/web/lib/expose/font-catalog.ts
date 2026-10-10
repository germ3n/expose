/**
 * Fonts available to generated designs. Ids must match FONTS in apps/api/app/services/design.py
 * (apps/api/tests/test_design.py checks this). The CSS variables are defined by next/font in lib/fonts.ts.
 */
export interface CatalogFont {
  family: string;
  cssVar: string;
  fallback: "serif" | "sans-serif";
}

export const FONT_CATALOG: Record<string, CatalogFont> = {
  "fira-condensed": { family: "Fira Sans Condensed", cssVar: "--font-x-fira-cond", fallback: "sans-serif" },
  "barlow-condensed": { family: "Barlow Condensed", cssVar: "--font-x-barlow-cond", fallback: "sans-serif" },
  poppins: { family: "Poppins", cssVar: "--font-poppins", fallback: "sans-serif" },
  outfit: { family: "Outfit", cssVar: "--font-x-outfit", fallback: "sans-serif" },
  jost: { family: "Jost", cssVar: "--font-x-jost", fallback: "sans-serif" },
  montserrat: { family: "Montserrat", cssVar: "--font-x-montserrat", fallback: "sans-serif" },
  manrope: { family: "Manrope", cssVar: "--font-x-manrope", fallback: "sans-serif" },
  "work-sans": { family: "Work Sans", cssVar: "--font-x-work-sans", fallback: "sans-serif" },
  inter: { family: "Inter", cssVar: "--font-x-inter", fallback: "sans-serif" },
  "dm-sans": { family: "DM Sans", cssVar: "--font-x-dm-sans", fallback: "sans-serif" },
  "source-sans": { family: "Source Sans 3", cssVar: "--font-x-source-sans", fallback: "sans-serif" },
  lato: { family: "Lato", cssVar: "--font-x-lato", fallback: "sans-serif" },
  playfair: { family: "Playfair Display", cssVar: "--font-x-playfair", fallback: "serif" },
  fraunces: { family: "Fraunces", cssVar: "--font-x-fraunces", fallback: "serif" },
  cormorant: { family: "Cormorant Garamond", cssVar: "--font-x-cormorant", fallback: "serif" },
  bodoni: { family: "Bodoni Moda", cssVar: "--font-x-bodoni", fallback: "serif" },
  "dm-serif": { family: "DM Serif Display", cssVar: "--font-x-dm-serif", fallback: "serif" },
  "instrument-serif": { family: "Instrument Serif", cssVar: "--font-x-instrument", fallback: "serif" },
  "libre-baskerville": { family: "Libre Baskerville", cssVar: "--font-x-baskerville", fallback: "serif" },
  lora: { family: "Lora", cssVar: "--font-x-lora", fallback: "serif" },
  figtree: { family: "Figtree", cssVar: "--font-x-figtree", fallback: "sans-serif" },
  sora: { family: "Sora", cssVar: "--font-x-sora", fallback: "sans-serif" },
  syne: { family: "Syne", cssVar: "--font-x-syne", fallback: "sans-serif" },
  bricolage: { family: "Bricolage Grotesque", cssVar: "--font-x-bricolage", fallback: "sans-serif" },
  "space-grotesk": { family: "Space Grotesk", cssVar: "--font-x-space-grotesk", fallback: "sans-serif" },
  "archivo-narrow": { family: "Archivo Narrow", cssVar: "--font-x-archivo-narrow", fallback: "sans-serif" },
  marcellus: { family: "Marcellus", cssVar: "--font-x-marcellus", fallback: "serif" },
  newsreader: { family: "Newsreader", cssVar: "--font-x-newsreader", fallback: "serif" },
  "eb-garamond": { family: "EB Garamond", cssVar: "--font-x-eb-garamond", fallback: "serif" },
};

export function catalogFont(id: string, fallbackId = "inter"): CatalogFont {
  return FONT_CATALOG[id] ?? FONT_CATALOG[fallbackId];
}

export function fontStack(f: CatalogFont): string {
  return `var(${f.cssVar}), "${f.family}", ${f.fallback}`;
}
