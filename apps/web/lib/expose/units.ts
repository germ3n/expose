import type { ExposeData } from "../types";

/** Countries offered in the address dropdown (others can still be typed in by an import). */
export const COUNTRIES = ["DE", "AT", "CH", "ES", "PT", "IT", "FR", "GR", "HR", "NL", "GB", "US"] as const;

const COUNTRY_ALIASES: Record<string, (typeof COUNTRIES)[number]> = {
  de: "DE", germany: "DE", deutschland: "DE", alemania: "DE", bundesrepublik: "DE",
  at: "AT", austria: "AT", österreich: "AT", oesterreich: "AT",
  es: "ES", spain: "ES", spanien: "ES", españa: "ES", espana: "ES",
  pt: "PT", portugal: "PT",
  it: "IT", italy: "IT", italien: "IT", italia: "IT",
  fr: "FR", france: "FR", frankreich: "FR", francia: "FR",
  gr: "GR", greece: "GR", griechenland: "GR", grecia: "GR",
  hr: "HR", croatia: "HR", kroatien: "HR", croacia: "HR",
  nl: "NL", netherlands: "NL", niederlande: "NL", "países bajos": "NL",
  ch: "CH", switzerland: "CH", schweiz: "CH", suiza: "CH", suisse: "CH", svizzera: "CH",
  us: "US", usa: "US", "united states": "US", "united states of america": "US", "vereinigte staaten": "US", "estados unidos": "US", america: "US",
  gb: "GB", uk: "GB", "united kingdom": "GB", "vereinigtes königreich": "GB", "reino unido": "GB", "great britain": "GB", england: "GB",
};

/** A stored country (code or free text from an import) as one of the dropdown codes; unknown text is kept. */
export function normalizeCountry(value: string | null | undefined): string {
  const v = (value ?? "").trim();
  return COUNTRY_ALIASES[v.toLowerCase()] ?? v;
}

export type EnglishVariant = "GB" | "US";
/** What the number / date formatters key on (a rental's country, not the account's region). */
export type FormatRegion = "DE" | "ES" | "GB" | "US" | "AU" | "CH";

/** British or American English: the rental's country decides, then the account's region (US), else British. */
export function englishVariantOf(data: Pick<ExposeData, "address">, accountRegion?: string): EnglishVariant {
  const c = normalizeCountry(data.address?.country);
  if (c === "US") return "US";
  if (c && c !== "US" && (COUNTRIES as readonly string[]).includes(c)) return "GB";
  return accountRegion === "US" ? "US" : "GB";
}

/** Region for number / date formatting: the rental's country where the formatters know it, else the account's. */
export function formatRegionOf(data: Pick<ExposeData, "address">, accountRegion: string): FormatRegion {
  const c = normalizeCountry(data.address?.country);
  if (["DE", "ES", "GB", "US", "CH"].includes(c)) return c as FormatRegion;
  if (c === "AT") return "DE";
  return accountRegion as FormatRegion;
}
