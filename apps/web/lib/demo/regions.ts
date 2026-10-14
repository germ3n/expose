import type { RegionCode, RegionConfig } from "../types";

/** Region configuration as the API serves it (regions/<code>.json); used as a fallback in the template. */
const REQUIRED = ["title", "destination", "days"];
const OPTIONAL = [
  "start_date", "travellers", "style", "pace", "interests", "budget", "currency", "stay_name", "address.street",
  "address.number", "address.zip", "address.city", "address.country", "dietary", "mobility", "sensitive_consent",
  "key_dates", "day_plans", "places", "phrases", "safety", "packing", "budget_split",
];

const make = (code: RegionCode, currency: string): RegionConfig => ({ code, currency, required_fields: REQUIRED, optional_fields: OPTIONAL });

export const REGION_CONFIGS: Record<RegionCode, RegionConfig> = {
  DE: make("DE", "EUR"),
  ES: make("ES", "EUR"),
  GB: make("GB", "GBP"),
  US: make("US", "USD"),
  AU: make("AU", "AUD"),
};

export function regionConfigFor(code: RegionCode | string | null | undefined): RegionConfig {
  return REGION_CONFIGS[(code ?? "DE") as RegionCode] ?? REGION_CONFIGS.DE;
}
