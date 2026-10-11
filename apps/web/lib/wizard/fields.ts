import type { DeepPartialNullable, ExposeData } from "../types";
import { getByPath } from "../expose/fields";
import { numberToInput, parseNumber } from "../numbers";
import { normalizeCountry } from "../expose/units";

export type FieldKind = "text" | "number" | "int" | "select" | "date" | "textarea";

export interface FieldDef {
  /** Form field name (flat). */
  name: string;
  /** Dotted path in ExposeData, also the key used by field_sources / missing_required. */
  path: string;
  kind: FieldKind;
  /** Unit shown inside number inputs: "currency" | "area" | literal. */
  unit?: "currency" | "area" | "kwh";
  /** Option group in messages/expose (for selects), e.g. "propertyTypes". */
  options?: string;
  autoComplete?: string;
}

export const FIELD_DEFS: Record<string, FieldDef> = {
  title: { name: "title", path: "title", kind: "text" },
  property_type: { name: "property_type", path: "property_type", kind: "select", options: "propertyTypes" },
  marketing_type: { name: "marketing_type", path: "marketing_type", kind: "select", options: "marketing" },
  price: { name: "price", path: "price", kind: "number", unit: "currency" },
  currency: { name: "currency", path: "currency", kind: "select", options: "currencies" },
  area_unit: { name: "area_unit", path: "area_unit", kind: "select", options: "areaUnits" },
  area_living: { name: "area_living", path: "area_living", kind: "number", unit: "area" },
  area_plot: { name: "area_plot", path: "area_plot", kind: "number", unit: "area" },
  rooms: { name: "rooms", path: "rooms", kind: "number" },
  bedrooms: { name: "bedrooms", path: "bedrooms", kind: "int" },
  bathrooms: { name: "bathrooms", path: "bathrooms", kind: "int" },
  floor: { name: "floor", path: "floor", kind: "int" },
  year_built: { name: "year_built", path: "year_built", kind: "int" },
  condition: { name: "condition", path: "condition", kind: "select", options: "conditions" },
  heating: { name: "heating", path: "heating", kind: "select", options: "heatingTypes" },
  available_from: { name: "available_from", path: "available_from", kind: "date" },
  additional_costs: { name: "additional_costs", path: "additional_costs", kind: "number", unit: "currency" },
  service_charge: { name: "service_charge", path: "service_charge", kind: "number", unit: "currency" },
  commission: { name: "commission", path: "commission", kind: "text" },
  street: { name: "street", path: "address.street", kind: "text", autoComplete: "address-line1" },
  number: { name: "number", path: "address.number", kind: "text" },
  zip: { name: "zip", path: "address.zip", kind: "text", autoComplete: "postal-code" },
  city: { name: "city", path: "address.city", kind: "text", autoComplete: "address-level2" },
  country: { name: "country", path: "address.country", kind: "select", options: "countries", autoComplete: "country-name" },
  energy_certificate_type: { name: "energy_certificate_type", path: "energy.certificate_type", kind: "select", options: "certificates" },
  energy_value: { name: "energy_value", path: "energy.value", kind: "number", unit: "kwh" },
  energy_carrier: { name: "energy_carrier", path: "energy.carrier", kind: "select", options: "carriers" },
  energy_class: { name: "energy_class", path: "energy.class", kind: "select", options: "energyClasses" },
};

/** Current form string for a field from the exposé data. */
export function fieldToInput(def: FieldDef, data: ExposeData): string {
  const v = getByPath(data, def.path);
  if (v === null || v === undefined) return "";
  if (def.kind === "number" || def.kind === "int") return numberToInput(v as number);
  if (def.path === "address.country") return normalizeCountry(String(v));
  return String(v);
}

export function dataToForm(defs: FieldDef[], data: ExposeData): Record<string, string> {
  return Object.fromEntries(defs.map((d) => [d.name, fieldToInput(d, data)]));
}

/** Validate an input string for a field. Returns an error code or null. */
export function validateInput(def: FieldDef, value: string): string | null {
  if (def.kind === "number" || def.kind === "int") {
    const n = parseNumber(value);
    if (n === undefined) return "invalid";
    if (n !== null && n < 0 && def.name !== "floor") return "too_small";
    if (n !== null && def.kind === "int" && !Number.isInteger(n)) return "invalid";
  }
  return null;
}

/**
 * Convert an input string into a PATCH fragment for ExposeData ("" clears the field with null).
 * Returns undefined when the input is not (yet) valid, so nothing is sent.
 */
export function inputToPatch(def: FieldDef, value: string): DeepPartialNullable<ExposeData> | undefined {
  if (validateInput(def, value)) return undefined;
  let v: string | number | null;
  if (def.kind === "number" || def.kind === "int") v = parseNumber(value) ?? null;
  else v = value.trim() === "" ? null : value;
  const parts = def.path.split(".");
  return parts.reverse().reduce<unknown>((acc, p) => ({ [p]: acc }), v) as DeepPartialNullable<ExposeData>;
}

/** Whether a field is offered for the region: listed as required/optional, or already filled. */
export function isFieldVisible(path: string, required: string[], optional: string[], data: ExposeData): boolean {
  if (required.length === 0 && optional.length === 0) return true;
  const listed = (list: string[]) =>
    list.some((k) => k === path || path.startsWith(`${k}.`) || k.startsWith(`${path}.`));
  if (listed(required) || listed(optional)) return true;
  const v = getByPath(data, path);
  return v !== null && v !== undefined && v !== "";
}

/** Core fields are always shown (they exist in every region as basic exposé data). */
export const ALWAYS_VISIBLE = new Set([
  "title",
  "property_type",
  "marketing_type",
  "price",
  "currency",
  "area_unit",
  "area_living",
  "rooms",
  "address.street",
  "address.number",
  "address.zip",
  "address.city",
  "address.country",
  "area_plot",
  "bedrooms",
  "bathrooms",
  "floor",
  "year_built",
  "condition",
  "heating",
  "available_from",
  "additional_costs",
  "service_charge",
  "commission",
]);

export function fieldShown(def: FieldDef, required: string[], optional: string[], data: ExposeData): boolean {
  return ALWAYS_VISIBLE.has(def.path) || isFieldVisible(def.path, required, optional, data);
}

export function isRequiredPath(path: string, required: string[]): boolean {
  return required.some((k) => k === path || path.startsWith(`${k}.`));
}
