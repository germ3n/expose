import type { RegionCode, RegionConfig } from "../types";

/** Region configuration as the API serves it (regions/<code>.json); used as a fallback in the template. */
const REQUIRED = ["title", "event_type", "date", "guests"];
const OPTIONAL = [
  "hosts", "start_time", "end_time", "budget", "currency", "vibe", "venue_name", "address.street", "address.number",
  "address.zip", "address.city", "address.country", "table_size", "key_dates", "vendors", "timeline", "schedule",
  "budget_split", "inquiries",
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
