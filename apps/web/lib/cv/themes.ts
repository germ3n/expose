/** CV designs: the layout, colours and fonts a CV is rendered in. Kept small and intentional. */

export interface CvTheme {
  id: string;
  name: string;
  /** "single" = one column; "sidebar" = dark left column; "split" = tinted right column. The side column holds
   *  contact, skills and languages. */
  layout: "single" | "sidebar" | "split";
  /** header treatment: centred, left-aligned, or a full-width colour band */
  header: "center" | "left" | "band";
  /** main text */
  ink: string;
  /** muted text (dates, places) */
  muted: string;
  /** accent (name rule, section headings, band); the person can replace it with one of ACCENTS */
  accent: string;
  /** side column fill and text (side layouts only); may refer to var(--cv-accent) */
  sideBg: string;
  sideFg: string;
  /** font families (loaded in lib/fonts via next/font) */
  headingFont: string;
  bodyFont: string;
}

export const CV_THEMES: CvTheme[] = [
  {
    id: "classic",
    name: "Classic",
    layout: "single",
    header: "center",
    ink: "#1A1D21",
    muted: "#5F6670",
    accent: "#1F3A5F",
    sideBg: "#FFFFFF",
    sideFg: "#1A1D21",
    headingFont: "var(--font-x-lora)",
    bodyFont: "var(--font-x-source-sans)",
  },
  {
    id: "modern",
    name: "Modern",
    layout: "single",
    header: "left",
    ink: "#14181F",
    muted: "#6B7280",
    accent: "#C2410C",
    sideBg: "#FFFFFF",
    sideFg: "#14181F",
    headingFont: "var(--font-x-montserrat)",
    bodyFont: "var(--font-x-inter)",
  },
  {
    id: "banner",
    name: "Banner",
    layout: "single",
    header: "band",
    ink: "#161B22",
    muted: "#667085",
    accent: "#0F766E",
    sideBg: "#FFFFFF",
    sideFg: "#161B22",
    headingFont: "var(--font-x-manrope)",
    bodyFont: "var(--font-x-inter)",
  },
  {
    id: "sidebar",
    name: "Sidebar",
    layout: "sidebar",
    header: "left",
    ink: "#161B22",
    muted: "#667085",
    accent: "#2F6FDE",
    sideBg: "#1B2433",
    sideFg: "#EEF2F7",
    headingFont: "var(--font-x-jost)",
    bodyFont: "var(--font-x-inter)",
  },
  {
    id: "split",
    name: "Split",
    layout: "split",
    header: "left",
    ink: "#1A1D21",
    muted: "#5F6670",
    accent: "#8C2F39",
    sideBg: "color-mix(in srgb, var(--cv-accent) 9%, #fff)",
    sideFg: "#1A1D21",
    headingFont: "var(--font-x-lora)",
    bodyFont: "var(--font-x-inter)",
  },
  {
    id: "compact",
    name: "Compact",
    layout: "single",
    header: "left",
    ink: "#14181F",
    muted: "#6B7280",
    accent: "#2F7D5B",
    sideBg: "#FFFFFF",
    sideFg: "#14181F",
    headingFont: "var(--font-x-source-sans)",
    bodyFont: "var(--font-x-source-sans)",
  },
  {
    id: "mono",
    name: "Mono",
    layout: "single",
    header: "left",
    ink: "#111111",
    muted: "#6E6E6E",
    accent: "#111111",
    sideBg: "#FFFFFF",
    sideFg: "#111111",
    headingFont: "var(--font-x-manrope)",
    bodyFont: "var(--font-x-inter)",
  },
];

/**
 * Accent colours the person can pick instead of a design's own. All are dark enough for white text on them (the
 * Banner header) and for small text on white.
 */
export const ACCENTS = ["#1F3A5F", "#2F6FDE", "#0F766E", "#2F7D5B", "#8C2F39", "#C2410C", "#6D28D9", "#374151", "#111111"] as const;

/** Font pairings the person can pick instead of a design's own (all loaded in lib/fonts). */
export const FONTS = [
  { id: "serif", name: "Lora", heading: "var(--font-x-lora)", body: "var(--font-x-source-sans)" },
  { id: "inter", name: "Inter", heading: "var(--font-x-inter)", body: "var(--font-x-inter)" },
  { id: "source", name: "Source Sans", heading: "var(--font-x-source-sans)", body: "var(--font-x-source-sans)" },
  { id: "montserrat", name: "Montserrat", heading: "var(--font-x-montserrat)", body: "var(--font-x-inter)" },
  { id: "jost", name: "Jost", heading: "var(--font-x-jost)", body: "var(--font-x-inter)" },
  { id: "manrope", name: "Manrope", heading: "var(--font-x-manrope)", body: "var(--font-x-manrope)" },
] as const;

export const DEFAULT_THEME = CV_THEMES[0].id;

export function themeById(id: string | null | undefined): CvTheme {
  return CV_THEMES.find((t) => t.id === id) ?? CV_THEMES[0];
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** The accent in effect: the person's own colour when it is a valid hex colour, else the design's. */
export function accentOf(t: CvTheme, accent?: string | null): string {
  return accent && HEX.test(accent) ? accent : t.accent;
}

/** CSS custom properties for a theme (with the person's own colour and fonts, if any), applied to the CV root. */
export function themeVars(t: CvTheme, accent?: string | null, font?: string | null): Record<string, string> {
  const own = FONTS.find((f) => f.id === font);
  return {
    "--cv-ink": t.ink,
    "--cv-muted": t.muted,
    "--cv-accent": accentOf(t, accent),
    "--cv-side-bg": t.sideBg,
    "--cv-side-fg": t.sideFg,
    "--cv-heading": own?.heading ?? t.headingFont,
    "--cv-body": own?.body ?? t.bodyFont,
  };
}
