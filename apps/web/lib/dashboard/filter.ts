import type { ExposeStatus, ExposeSummary, MarketingType, RegionCode } from "../types";

export type SortKey = "updated" | "newest" | "oldest" | "title";

export interface ExposeFilters {
  /** Free text: matches the title, the city and the property type label. */
  query: string;
  status: ExposeStatus | "";
  propertyType: string;
  marketing: MarketingType | "";
  city: string;
  region: RegionCode | "";
  /** Inclusive creation date range, "YYYY-MM-DD" (empty = open). */
  createdFrom: string;
  createdTo: string;
  sort: SortKey;
}

export const EMPTY_FILTERS: ExposeFilters = {
  query: "",
  status: "",
  propertyType: "",
  marketing: "",
  city: "",
  region: "",
  createdFrom: "",
  createdTo: "",
  sort: "updated",
};

/** Number of narrowing filters in use (sorting does not count). */
export function activeFilterCount(f: ExposeFilters): number {
  return [f.query.trim(), f.status, f.propertyType, f.marketing, f.city, f.region, f.createdFrom, f.createdTo].filter(
    Boolean,
  ).length;
}

const norm = (s: string | null | undefined) => (s ?? "").toLocaleLowerCase();

/** Local-time day boundaries, so "to 2026-10-09" includes everything created on that day. */
function dayStart(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}
function dayEnd(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

/** `propertyLabel` maps a property type code to its translated name, so the text search finds "Apartment". */
export function filterExposes(
  list: ExposeSummary[],
  f: ExposeFilters,
  propertyLabel: (code: string) => string = (c) => c,
): ExposeSummary[] {
  const q = norm(f.query.trim());
  const from = f.createdFrom ? dayStart(f.createdFrom) : null;
  const to = f.createdTo ? dayEnd(f.createdTo) : null;
  const out = list.filter((e) => {
    if (f.status && e.status !== f.status) return false;
    if (f.propertyType && e.property_type !== f.propertyType) return false;
    if (f.marketing && e.marketing_type !== f.marketing) return false;
    if (f.city && norm(e.city) !== norm(f.city)) return false;
    if (f.region && e.region !== f.region) return false;
    const created = new Date(e.created_at).getTime();
    if (from !== null && created < from) return false;
    if (to !== null && created > to) return false;
    if (q) {
      const hay = [e.title, e.city, e.property_type ? propertyLabel(e.property_type) : ""].map(norm).join(" ");
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const byTitle = (a: ExposeSummary, b: ExposeSummary) =>
    (a.title ?? "").localeCompare(b.title ?? "", undefined, { sensitivity: "base" });
  const sorted = [...out];
  switch (f.sort) {
    case "newest":
      return sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "oldest":
      return sorted.sort((a, b) => a.created_at.localeCompare(b.created_at));
    case "title":
      return sorted.sort((a, b) => (!a.title ? 1 : !b.title ? -1 : byTitle(a, b)));
    default:
      return sorted.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
}

/** Distinct, sorted non-empty values (case-insensitive for cities). */
export function distinct(values: (string | null | undefined)[]): string[] {
  const seen = new Map<string, string>();
  for (const v of values) {
    const t = v?.trim();
    if (t && !seen.has(t.toLocaleLowerCase())) seen.set(t.toLocaleLowerCase(), t);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}
