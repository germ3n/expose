import type { Expose, ExposeData } from "../types";

/** Read a dotted path like "address.city" from the welcome-book data. */
export function getByPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const part of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function isFilled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.values(value as object).some(isFilled);
  return true;
}

/** Group keys a region config may list; they expand to sub-fields that must all be set. */
const GROUPS: Record<string, string[]> = {
  address: ["street", "zip", "city"],
};

/**
 * Compute which required fields are missing. `required` contains dotted paths
 * ("checkin_from", "address.city") or group names ("address"). The result keeps the key
 * as listed in `required`.
 */
export function computeMissing(data: ExposeData | null | undefined, required: string[]): string[] {
  const d = data ?? {};
  return required.filter((key) => {
    const group = GROUPS[key];
    if (group) return group.some((sub) => !isFilled(getByPath(d, `${key}.${sub}`)));
    return !isFilled(getByPath(d, key));
  });
}

/** True when `key` (a dotted path) is covered by one of the missing keys. */
export function isMissingKey(missing: string[], key: string): boolean {
  return missing.some((m) => m === key || (GROUPS[m] && key.startsWith(`${m}.`)));
}

/** Convert a dotted path into a message key suffix: "address.city" -> "address_city". */
export function fieldMessageKey(path: string): string {
  return path.replace(/\./g, "_");
}

/** Which wizard step edits a given field (venue and photos: step 2, guests: 3, plan and texts: 4). */
export function stepForField(path: string): number {
  if (path.startsWith("texts.") || ["timeline", "schedule", "budget_split", "inquiries"].includes(path)) return 4;
  if (path === "table_size" || path.startsWith("guests.")) return 3;
  if (path.startsWith("files.") || path.startsWith("location") || path.startsWith("address") || path === "venue_name") return 2;
  return 1;
}

export interface Completeness {
  /** Missing required data fields (block the purchase). */
  missingRequired: string[];
  /** Recommended items that are not blocking. */
  hints: { id: "cover" | "welcomeText" | "locationText" | "location" | "plan" | "guests"; step: number }[];
  complete: boolean;
}

export function computeCompleteness(expose: Expose, required: string[]): Completeness {
  const missingRequired = computeMissing(expose.data, required);
  const hints: Completeness["hints"] = [];
  if (!isFilled(expose.data.timeline) && !isFilled(expose.data.schedule)) hints.push({ id: "plan", step: 4 });
  if (!expose.guest_list?.length) hints.push({ id: "guests", step: 3 });
  if (!expose.location) hints.push({ id: "location", step: 2 });
  if (!expose.files.some((f) => f.kind === "photo")) hints.push({ id: "cover", step: 2 });
  if (!isFilled(expose.texts.welcome)) hints.push({ id: "welcomeText", step: 4 });
  if (expose.location && !isFilled(expose.texts.location)) hints.push({ id: "locationText", step: 4 });
  return { missingRequired, hints, complete: missingRequired.length === 0 };
}

export type StepState = "done" | "warn" | "todo";

/** State marker per wizard step (1..6) for the stepper. */
export function computeStepStates(expose: Expose, required: string[]): Record<number, StepState> {
  const c = computeCompleteness(expose, required);
  const has = (id: Completeness["hints"][number]["id"]) => c.hints.some((h) => h.id === id);
  return {
    1: c.missingRequired.length > 0 ? "warn" : "done",
    2: expose.location ? "done" : "todo",
    3: has("guests") ? "todo" : "done",
    4: has("plan") || has("welcomeText") ? "todo" : "done",
    5: "done",
    6: c.complete ? "done" : "warn",
  };
}

/** Deep merge for patches (null values are kept; arrays replaced). */
export function deepMerge<T>(target: T, patch: unknown): T {
  if (patch === null || typeof patch !== "object" || Array.isArray(patch)) return patch as T;
  const base: Record<string, unknown> =
    target && typeof target === "object" && !Array.isArray(target) ? { ...(target as object) } : {};
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
    if (v === undefined) continue;
    base[k] = deepMerge(base[k], v);
  }
  return base as T;
}
