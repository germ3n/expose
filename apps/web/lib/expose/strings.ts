import { createTranslator } from "next-intl";
import deMessages from "@/messages/expose/de.json";
import enMessages from "@/messages/expose/en.json";
import esMessages from "@/messages/expose/es.json";
import type { Locale } from "../types";

/**
 * Fixed texts inside the exposé (headings, labels, option names). They live in
 * messages/expose/<lang>.json and follow the EXPOSÉ language, not the UI language.
 */
const MESSAGES = { de: deMessages, en: enMessages, es: esMessages } as const;

export interface Tx {
  (key: string, values?: Record<string, string | number>): string;
  has(key: string): boolean;
  lang: Locale;
}

export function exposeTranslator(lang: Locale): Tx {
  const messages = MESSAGES[lang] ?? MESSAGES.de;
  const t = createTranslator({ locale: lang, messages: { x: messages } as never, namespace: "x" as never }) as unknown as {
    (key: string, values?: Record<string, string | number>): string;
    has(key: string): boolean;
  };
  const tx = ((key: string, values?: Record<string, string | number>) => t(key, values)) as Tx;
  tx.has = (key) => t.has(key);
  tx.lang = lang;
  return tx;
}

/** Label for a coded option (property type, heating, ...). Unknown values are shown as-is. */
export function optionLabel(tx: Tx, group: string, value: string | null | undefined): string {
  if (!value) return "";
  const key = `${group}.${value}`;
  return tx.has(key) ? tx(key) : value;
}

export const PROPERTY_TYPES = ["apartment", "house", "plot", "commercial", "other"] as const;
export const CONDITIONS = ["new", "first_occupancy", "refurbished", "well_kept", "needs_renovation"] as const;
export const HEATING_TYPES = ["gas", "oil", "district_heating", "electric", "heat_pump", "pellets", "solar"] as const;
export const ENERGY_CARRIERS = ["gas", "oil", "district_heating", "electricity", "heat_pump", "pellets", "solar"] as const;
export const CERTIFICATE_TYPES = ["demand", "consumption"] as const;
export const FEATURE_KEYS = [
  "balcony",
  "terrace",
  "garden",
  "elevator",
  "cellar",
  "parking",
  "garage",
  "fitted_kitchen",
  "parquet",
  "floor_heating",
  "fireplace",
  "guest_toilet",
  "barrier_free",
  "air_conditioning",
  "pool",
  "sauna",
] as const;
