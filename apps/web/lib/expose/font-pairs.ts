/**
 * Curated font pairs for exposés. Only serious, professional typefaces; all of
 * them cover ä ö ü ß ñ ¿ ¡ á é í ó ú (Latin subset). The CSS variables are
 * defined by next/font in lib/fonts.ts.
 */
export interface FontPair {
  id: string;
  /** Message key suffix: fontPairs.<id> */
  heading: string;
  body: string;
  headingVar: string;
  bodyVar: string;
  /** Generic fallback for the heading font. */
  headingFallback: "serif" | "sans-serif";
}

export const FONT_PAIRS: FontPair[] = [
  { id: "classic", heading: "Playfair Display", body: "Source Sans 3", headingVar: "--font-x-playfair", bodyVar: "--font-x-source-sans", headingFallback: "serif" },
  { id: "modern", heading: "Manrope", body: "Inter", headingVar: "--font-x-manrope", bodyVar: "--font-x-inter", headingFallback: "sans-serif" },
  { id: "elegant", heading: "Cormorant Garamond", body: "Montserrat", headingVar: "--font-x-cormorant", bodyVar: "--font-x-montserrat", headingFallback: "serif" },
  { id: "luxury", heading: "Bodoni Moda", body: "Jost", headingVar: "--font-x-bodoni", bodyVar: "--font-x-jost", headingFallback: "serif" },
  { id: "editorial", heading: "DM Serif Display", body: "DM Sans", headingVar: "--font-x-dm-serif", bodyVar: "--font-x-dm-sans", headingFallback: "serif" },
  { id: "warm", heading: "Lora", body: "Lato", headingVar: "--font-x-lora", bodyVar: "--font-x-lato", headingFallback: "serif" },
];

export const DEFAULT_FONT_PAIR = "modern";

export function getFontPair(id: string | undefined): FontPair {
  return FONT_PAIRS.find((p) => p.id === id) ?? FONT_PAIRS.find((p) => p.id === DEFAULT_FONT_PAIR)!;
}
