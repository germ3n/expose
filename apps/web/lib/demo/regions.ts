import type { RegionCode, RegionConfig } from "../types";

/** Region configuration as the API serves it (regions/<code>.json); used as a fallback in the template. */
const REQUIRED = ["title", "address.city", "checkin_from", "checkout_by"];
const OPTIONAL = [
  "property_type", "address.street", "address.number", "address.zip", "address.country", "guests", "bedrooms",
  "bathrooms", "checkin_until", "wifi_name", "wifi_password", "parking", "emergency", "checkin_notes",
  "checkout_notes", "rules", "extra", "favourites",
];

const make = (code: RegionCode, currency: string, emergency_number: string): RegionConfig => ({
  code, currency, emergency_number, required_fields: REQUIRED, optional_fields: OPTIONAL,
});

export const REGION_CONFIGS: Record<RegionCode, RegionConfig> = {
  DE: make("DE", "EUR", "112"),
  ES: make("ES", "EUR", "112"),
  GB: make("GB", "GBP", "999 / 112"),
  US: make("US", "USD", "911"),
  AU: make("AU", "AUD", "000 / 112"),
};

export function regionConfigFor(code: RegionCode | string | null | undefined): RegionConfig {
  return REGION_CONFIGS[(code ?? "DE") as RegionCode] ?? REGION_CONFIGS.DE;
}
