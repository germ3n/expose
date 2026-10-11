import type { ExposeData } from "../types";

export const CURRENCIES = ["EUR", "GBP", "USD", "CHF"] as const;
export const AREA_UNITS = ["sqm", "sqft"] as const;
export const COUNTRIES = ["DE", "ES", "GB", "CH", "US"] as const;

export type Currency = (typeof CURRENCIES)[number];
export type AreaUnit = (typeof AREA_UNITS)[number];

const COUNTRY_CURRENCY: Record<string, Currency> = { DE: "EUR", ES: "EUR", GB: "GBP", CH: "CHF", US: "USD" };

/** The currency of an exposé: the chosen one, else the country's, else euro. */
export function currencyOf(data: Pick<ExposeData, "currency" | "address">): Currency {
  if (data.currency && (CURRENCIES as readonly string[]).includes(data.currency)) return data.currency;
  return COUNTRY_CURRENCY[data.address?.country ?? ""] ?? "EUR";
}

/** The unit of the area fields: the chosen one, else square metres. */
export function areaUnitOf(data: Pick<ExposeData, "area_unit">): AreaUnit {
  return data.area_unit === "sqft" ? "sqft" : "sqm";
}

const SQFT_PER_SQM = 10.7639104;

/** Convert an area between units (rounded to one decimal, so a round trip stays stable). */
export function convertArea(value: number, from: AreaUnit, to: AreaUnit): number {
  if (from === to) return value;
  const v = from === "sqm" ? value * SQFT_PER_SQM : value / SQFT_PER_SQM;
  return Math.round(v * 10) / 10;
}

export const CURRENCY_SYMBOL: Record<Currency, string> = { EUR: "€", GBP: "£", USD: "$", CHF: "CHF" };
export const AREA_LABEL: Record<AreaUnit, string> = { sqm: "m²", sqft: "sq ft" };

const COUNTRY_ALIASES: Record<string, (typeof COUNTRIES)[number]> = {
  de: "DE", germany: "DE", deutschland: "DE", alemania: "DE", bundesrepublik: "DE",
  es: "ES", spain: "ES", spanien: "ES", españa: "ES", espana: "ES",
  ch: "CH", switzerland: "CH", schweiz: "CH", suiza: "CH", suisse: "CH", svizzera: "CH",
  us: "US", usa: "US", "united states": "US", "united states of america": "US", "vereinigte staaten": "US", "estados unidos": "US", america: "US",
  gb: "GB", uk: "GB", "united kingdom": "GB", "vereinigtes königreich": "GB", "reino unido": "GB", "great britain": "GB", england: "GB",
};

/** A stored country (code or free text from an import) as one of the dropdown codes; unknown text is kept. */
export function normalizeCountry(value: string | null | undefined): string {
  const v = (value ?? "").trim();
  return COUNTRY_ALIASES[v.toLowerCase()] ?? v;
}

const EU_SCALE = ["A+", "A", "B", "C", "D", "E", "F", "G", "H"];
const AG_SCALE = ["A", "B", "C", "D", "E", "F", "G"];
const COUNTRY_SCALE: Record<string, string[]> = { DE: EU_SCALE, ES: AG_SCALE, GB: AG_SCALE, CH: AG_SCALE, US: AG_SCALE };

/**
 * The energy efficiency classes offered for an exposé: the scale of its country, else the region's, else A-G.
 * (Regions without a national scale, such as US and AU, used to give an empty dropdown.)
 */
export function energyClassesOf(data: Pick<ExposeData, "address">, regionClasses: string[] | undefined): string[] {
  const byCountry = COUNTRY_SCALE[normalizeCountry(data.address?.country)];
  if (byCountry) return byCountry;
  return regionClasses && regionClasses.length > 0 ? regionClasses : AG_SCALE;
}

export type EnglishVariant = "GB" | "US";
/** What the number / date formatters key on (a property's country, not the account's region). */
export type FormatRegion = "DE" | "ES" | "GB" | "US" | "AU" | "CH";

/** British or American English: the property's country decides, then the account's region (US), else British. */
export function englishVariantOf(data: Pick<ExposeData, "address">, accountRegion?: string): EnglishVariant {
  const c = normalizeCountry(data.address?.country);
  if (c === "US") return "US";
  if (c === "GB" || c === "CH" || c === "DE" || c === "ES") return "GB";
  return accountRegion === "US" ? "US" : "GB";
}

/** Region for number / date formatting: the property's country where known, else the account's region. */
export function formatRegionOf(data: Pick<ExposeData, "address">, accountRegion: string): FormatRegion {
  const c = normalizeCountry(data.address?.country);
  if ((COUNTRIES as readonly string[]).includes(c)) return c as FormatRegion;
  return accountRegion as FormatRegion;
}
