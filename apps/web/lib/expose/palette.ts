import type { Palette } from "../types";

/* ---------- color math ---------- */

export interface Hsl {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

const HEX6 = /^#[0-9a-f]{6}$/i;

/** Normalize "#abc" / "abc" / "#aabbcc" to lower-case "#aabbcc"; null when invalid. */
export function normalizeHex(input: string | null | undefined): string | null {
  if (!input) return null;
  let v = input.trim().toLowerCase();
  if (!v.startsWith("#")) v = `#${v}`;
  if (/^#[0-9a-f]{3}$/.test(v)) {
    v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  return HEX6.test(v) ? v : null;
}

export function isHexColor(input: string | null | undefined): boolean {
  return normalizeHex(input) !== null;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = normalizeHex(hex) ?? "#000000";
  return [parseInt(n.slice(1, 3), 16), parseInt(n.slice(3, 5), 16), parseInt(n.slice(5, 7), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function hexToHsl(hex: string): Hsl {
  const [r8, g8, b8] = hexToRgb(hex);
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1..21. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Pick the more readable of two candidate text colors on a background. */
export function readableOn(bg: string, light = "#ffffff", dark = "#141518"): string {
  return contrastRatio(bg, light) >= contrastRatio(bg, dark) ? light : dark;
}

/* ---------- palette generation ---------- */

/**
 * Generate a harmonious 5-color palette from a single brand color.
 *  - primary:    the brand color itself (lightness clamped so it stays usable on white)
 *  - secondary:  a deep, slightly desaturated shade of the brand hue (bands, dark panels)
 *  - accent:     an analogous warm shift of the brand hue, medium lightness
 *  - background: a very light tint of the brand hue
 *  - text:       a near-black tinted with the brand hue (contrast >= 7 on background)
 * Returns null for an invalid color.
 */
export function generatePalette(brandHex: string): Palette | null {
  const hex = normalizeHex(brandHex);
  if (!hex) return null;
  const { h, s, l } = hexToHsl(hex);
  const sat = Math.min(s, 85);
  const primary = hslToHex({ h, s, l: Math.max(18, Math.min(62, l)) });
  const secondary = hslToHex({ h, s: Math.min(sat * 0.7, 55), l: 18 });
  const accent = hslToHex({ h: h + 28, s: Math.max(35, Math.min(sat, 75)), l: 52 });
  const background = hslToHex({ h, s: Math.min(sat * 0.35, 28), l: 97 });
  const text = hslToHex({ h, s: Math.min(sat * 0.25, 20), l: 11 });
  return { primary, secondary, accent, background, text };
}

/* ---------- presets (data, user-facing choices for exposés) ---------- */

export interface PalettePreset {
  id: string;
  palette: Palette;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  { id: "graphite", palette: { primary: "#2b2f36", secondary: "#161a1f", accent: "#c0793b", background: "#f6f5f3", text: "#14161a" } },
  { id: "forest", palette: { primary: "#3f5b4b", secondary: "#1d2c24", accent: "#c8a96a", background: "#f4f1ea", text: "#17211b" } },
  { id: "navy", palette: { primary: "#24407a", secondary: "#101d3a", accent: "#d39a3a", background: "#f3f5fa", text: "#0e1630" } },
  { id: "bordeaux", palette: { primary: "#7a2338", secondary: "#3a111b", accent: "#c9a46b", background: "#f8f3f1", text: "#22100f" } },
  { id: "stone", palette: { primary: "#8a6f52", secondary: "#3b3126", accent: "#4f6f86", background: "#f7f3ee", text: "#231d16" } },
  { id: "azure", palette: { primary: "#2847d9", secondary: "#0f1b3d", accent: "#e9562c", background: "#f4f6fa", text: "#0f1b3d" } },
];

export const DEFAULT_PALETTE: Palette = PALETTE_PRESETS[0].palette;

export const PALETTE_KEYS: (keyof Palette)[] = ["primary", "secondary", "accent", "background", "text"];

export function palettesEqual(a: Palette, b: Palette): boolean {
  return PALETTE_KEYS.every((k) => a[k].toLowerCase() === b[k].toLowerCase());
}
