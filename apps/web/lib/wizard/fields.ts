import type { DeepPartialNullable, ExposeData } from "../types";
import { getByPath } from "../expose/fields";
import { numberToInput, parseNumber } from "../numbers";
import { normalizeCountry } from "../expose/units";

export type FieldKind = "text" | "int" | "number" | "select" | "date" | "time" | "textarea";

export interface FieldDef {
  /** Form field name (flat). */
  name: string;
  /** Dotted path in ExposeData, also the key used by field_sources / missing_required. */
  path: string;
  kind: FieldKind;
  /** Option group in messages/expose (for selects), e.g. "eventTypes". */
  options?: string;
  autoComplete?: string;
  /** Spans the whole row of the form grid. */
  wide?: boolean;
  /** Shows the guide's currency symbol inside the input. */
  money?: boolean;
}

export const FIELD_DEFS: Record<string, FieldDef> = {
  title: { name: "title", path: "title", kind: "text", wide: true },
  destination: { name: "destination", path: "destination", kind: "text", wide: true },
  start_date: { name: "start_date", path: "start_date", kind: "date" },
  days: { name: "days", path: "days", kind: "int" },
  travellers: { name: "travellers", path: "travellers", kind: "int" },
  style: { name: "style", path: "style", kind: "select", options: "styles" },
  pace: { name: "pace", path: "pace", kind: "select", options: "paces" },
  budget: { name: "budget", path: "budget", kind: "number", money: true },
  currency: { name: "currency", path: "currency", kind: "select", options: "currencies" },
  interests: { name: "interests", path: "interests", kind: "textarea", wide: true },
  dietary: { name: "dietary", path: "dietary", kind: "text", wide: true },
  mobility: { name: "mobility", path: "mobility", kind: "text", wide: true },
  stay_name: { name: "stay_name", path: "stay_name", kind: "text", wide: true },
  street: { name: "street", path: "address.street", kind: "text", autoComplete: "address-line1", wide: true },
  number: { name: "number", path: "address.number", kind: "text" },
  zip: { name: "zip", path: "address.zip", kind: "text", autoComplete: "postal-code" },
  city: { name: "city", path: "address.city", kind: "text", autoComplete: "address-level2" },
  country: { name: "country", path: "address.country", kind: "select", options: "countries", autoComplete: "country-name" },
};

/** Current form string for a field from the guide's data. */
export function fieldToInput(def: FieldDef, data: ExposeData): string {
  const v = getByPath(data, def.path);
  if (v === null || v === undefined) return "";
  if (def.kind === "int" || def.kind === "number") return numberToInput(v as number);
  if (def.path === "address.country") return normalizeCountry(String(v));
  return String(v);
}

export function dataToForm(defs: FieldDef[], data: ExposeData): Record<string, string> {
  return Object.fromEntries(defs.map((d) => [d.name, fieldToInput(d, data)]));
}

/** Validate an input string for a field. Returns an error code or null. */
export function validateInput(def: FieldDef, value: string): string | null {
  if (def.kind === "int" || def.kind === "number") {
    const n = parseNumber(value);
    if (n === undefined) return "invalid";
    if (n !== null && (n < 0 || ((def.name === "days" || def.name === "travellers") && n < 1))) return "too_small";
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
  if (def.kind === "int" || def.kind === "number") v = parseNumber(value) ?? null;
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

/** Every trip field is offered in every region. */
export const ALWAYS_VISIBLE = new Set(Object.values(FIELD_DEFS).map((d) => d.path));

export function fieldShown(def: FieldDef, required: string[], optional: string[], data: ExposeData): boolean {
  return ALWAYS_VISIBLE.has(def.path) || isFieldVisible(def.path, required, optional, data);
}

export function isRequiredPath(path: string, required: string[]): boolean {
  return required.some((k) => k === path || path.startsWith(`${k}.`));
}
