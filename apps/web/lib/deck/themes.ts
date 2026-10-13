/** Deck themes: the colours and fonts a whole deck is rendered in. Kept small and intentional, like good decks. */

export interface DeckTheme {
  id: string;
  name: string;
  /** page background */
  bg: string;
  /** main text */
  fg: string;
  /** muted text (kickers, captions) */
  muted: string;
  /** accent (rules, metric values, the dot) */
  accent: string;
  /** panel fill for metric cards / bullets background */
  panel: string;
  /** cover background (often a stronger treatment than the inner pages) */
  coverBg: string;
  coverFg: string;
  /** font families (loaded in lib/deck/fonts via next/font) */
  headingFont: string;
  bodyFont: string;
}

export const DECK_THEMES: DeckTheme[] = [
  {
    id: "midnight",
    name: "Midnight",
    bg: "#0E1117",
    fg: "#F3F5F7",
    muted: "#8A94A6",
    accent: "#5B8DEF",
    panel: "#171C26",
    coverBg: "#0A0D12",
    coverFg: "#FFFFFF",
    headingFont: "var(--font-x-jost)",
    bodyFont: "var(--font-x-inter)",
  },
  {
    id: "paper",
    name: "Paper",
    bg: "#FFFFFF",
    fg: "#14181F",
    muted: "#6B7280",
    accent: "#E4572E",
    panel: "#F4F5F7",
    coverBg: "#14181F",
    coverFg: "#FFFFFF",
    headingFont: "var(--font-x-montserrat)",
    bodyFont: "var(--font-x-source-sans)",
  },
  {
    id: "forest",
    name: "Forest",
    bg: "#FBFAF6",
    fg: "#1C2420",
    muted: "#6A736C",
    accent: "#2F7D5B",
    panel: "#EEF0EA",
    coverBg: "#14241C",
    coverFg: "#F4F3EC",
    headingFont: "var(--font-x-lora)",
    bodyFont: "var(--font-x-inter)",
  },
  {
    id: "mono",
    name: "Mono",
    bg: "#FAFAFA",
    fg: "#111111",
    muted: "#777777",
    accent: "#111111",
    panel: "#EFEFEF",
    coverBg: "#111111",
    coverFg: "#FAFAFA",
    headingFont: "var(--font-x-manrope)",
    bodyFont: "var(--font-x-inter)",
  },
];

export const DEFAULT_THEME = DECK_THEMES[0].id;

export function themeById(id: string | null | undefined): DeckTheme {
  return DECK_THEMES.find((t) => t.id === id) ?? DECK_THEMES[0];
}

/** CSS custom properties for a theme, applied to the deck root. */
export function themeVars(t: DeckTheme): Record<string, string> {
  return {
    "--d-bg": t.bg,
    "--d-fg": t.fg,
    "--d-muted": t.muted,
    "--d-accent": t.accent,
    "--d-panel": t.panel,
    "--d-cover-bg": t.coverBg,
    "--d-cover-fg": t.coverFg,
    "--d-heading": t.headingFont,
    "--d-body": t.bodyFont,
  };
}
