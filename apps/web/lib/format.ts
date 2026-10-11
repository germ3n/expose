import type { Locale } from "./types";
import type { FormatRegion } from "./expose/units";

type RegionCode = FormatRegion;

export const REGION_CURRENCY: Record<RegionCode, string> = {
  DE: "EUR",
  ES: "EUR",
  GB: "GBP",
  US: "USD",
  AU: "AUD",
  CH: "CHF",
};

/** Intl locale tag for an exposé/UI language (+ optional region for English variants). */
export function intlTag(locale: Locale, region?: RegionCode): string {
  if (locale === "en") {
    if (region === "GB") return "en-GB";
    if (region === "AU") return "en-AU";
    if (region === "US") return "en-US";
    return "en-GB";
  }
  if (locale === "es") return "es-ES";
  return region === "CH" ? "de-CH" : "de-DE";
}

export function formatCurrency(
  value: number,
  currency: string,
  locale: Locale,
  region?: RegionCode,
  opts: { maximumFractionDigits?: number } = {},
): string {
  return new Intl.NumberFormat(intlTag(locale, region), {
    style: "currency",
    currency,
    maximumFractionDigits: opts.maximumFractionDigits ?? (Number.isInteger(value) ? 0 : 2),
  }).format(value);
}

export function formatNumber(value: number, locale: Locale, region?: RegionCode, digits = 2): string {
  return new Intl.NumberFormat(intlTag(locale, region), { maximumFractionDigits: digits }).format(value);
}

/** "450 m" / "1,2 km" */
export function formatDistance(meters: number, locale: Locale): string {
  if (meters < 1000) return `${formatNumber(Math.round(meters), locale, undefined, 0)} m`;
  return `${formatNumber(Math.round(meters / 100) / 10, locale, undefined, 1)} km`;
}

export function formatDate(iso: string, locale: Locale, region?: RegionCode): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(intlTag(locale, region), { dateStyle: "medium" }).format(d);
}

export function formatDateTime(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium", timeStyle: "short" }).format(d);
}

/** Area with its unit ("m²" or "sq ft"); `areaUnit` is "sqm" / "sqft". */
export function formatArea(value: number, areaUnit: string | undefined, locale: Locale, region?: RegionCode): string {
  const unit = /ft/i.test(areaUnit ?? "") ? "sq ft" : "m²";
  return `${formatNumber(value, locale, region, 1)} ${unit}`;
}
