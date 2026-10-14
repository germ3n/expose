import type { ExposeStatus, ExposeSummary } from "../types";

export type SortKey = "updated" | "newest" | "oldest" | "title";

export interface ExposeFilters {
  /** Free text: matches the title (the name on the CV). */
  query: string;
  status: ExposeStatus | "";
  /** Inclusive creation date range, "YYYY-MM-DD" (empty = open). */
  createdFrom: string;
  createdTo: string;
  sort: SortKey;
}

export const EMPTY_FILTERS: ExposeFilters = {
  query: "",
  status: "",
  createdFrom: "",
  createdTo: "",
  sort: "updated",
};

/** Number of narrowing filters in use (sorting does not count). */
export function activeFilterCount(f: ExposeFilters): number {
  return [f.query.trim(), f.status, f.createdFrom, f.createdTo].filter(Boolean).length;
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

export function filterExposes(list: ExposeSummary[], f: ExposeFilters): ExposeSummary[] {
  const q = norm(f.query.trim());
  const from = f.createdFrom ? dayStart(f.createdFrom) : null;
  const to = f.createdTo ? dayEnd(f.createdTo) : null;
  const out = list.filter((e) => {
    if (f.status && e.status !== f.status) return false;
    const created = new Date(e.created_at).getTime();
    if (from !== null && created < from) return false;
    if (to !== null && created > to) return false;
    if (q && !norm(e.title).includes(q)) return false;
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
