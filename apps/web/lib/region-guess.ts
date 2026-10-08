import type { Locale, RegionCode } from "./types";

/** Suggest a region from the browser language (user can change it). */
export function guessRegion(browserLang: string | undefined, uiLocale: Locale): RegionCode {
  const l = (browserLang ?? "").toLowerCase();
  if (l.startsWith("en-us")) return "US";
  if (l.startsWith("en-au")) return "AU";
  if (l.startsWith("en-gb")) return "GB";
  if (l.startsWith("es")) return "ES";
  if (l.startsWith("de")) return "DE";
  if (uiLocale === "en") return "GB";
  if (uiLocale === "es") return "ES";
  return "DE";
}
