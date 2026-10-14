/**
 * Font pairs for exposés without a generated design (older drafts). Only the simple sans-serif faces of the design
 * catalogue (lib/expose/font-catalog.ts, generated from apps/api/app/services/design_fonts.py); the CSS variables
 * are defined by next/font in lib/fonts-design.ts.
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
  { id: "classic", heading: "Montserrat", body: "Source Sans 3", headingVar: "--font-d-montserrat", bodyVar: "--font-d-source-sans", headingFallback: "sans-serif" },
  { id: "modern", heading: "Manrope", body: "Inter", headingVar: "--font-d-manrope", bodyVar: "--font-d-inter", headingFallback: "sans-serif" },
  { id: "elegant", heading: "Raleway", body: "Lato", headingVar: "--font-d-raleway", bodyVar: "--font-d-lato", headingFallback: "sans-serif" },
  { id: "luxury", heading: "Outfit", body: "Inter", headingVar: "--font-d-outfit", bodyVar: "--font-d-inter", headingFallback: "sans-serif" },
  { id: "editorial", heading: "DM Sans", body: "DM Sans", headingVar: "--font-d-dm-sans", bodyVar: "--font-d-dm-sans", headingFallback: "sans-serif" },
  { id: "warm", heading: "Work Sans", body: "Lato", headingVar: "--font-d-work-sans", bodyVar: "--font-d-lato", headingFallback: "sans-serif" },
];

export const DEFAULT_FONT_PAIR = "modern";

export function getFontPair(id: string | undefined): FontPair {
  return FONT_PAIRS.find((p) => p.id === id) ?? FONT_PAIRS.find((p) => p.id === DEFAULT_FONT_PAIR)!;
}
