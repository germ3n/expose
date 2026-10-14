import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, activeFilterCount, filterExposes } from "../lib/dashboard/filter";
import type { ExposeSummary } from "../lib/types";

const base: ExposeSummary = {
  id: "x",
  title: null,
  status: "draft",
  language: "de",
  kind: "cv",
  created_at: "2026-10-01T10:00:00Z",
  updated_at: "2026-10-01T10:00:00Z",
  locked: false,
};
const make = (o: Partial<ExposeSummary>): ExposeSummary => ({ ...base, ...o });

const list = [
  make({ id: "a", title: "Anna Becker", status: "downloaded", created_at: "2026-09-10T12:00:00Z", updated_at: "2026-09-20T12:00:00Z" }),
  make({ id: "b", title: "Ben Vogel", status: "purchased", created_at: "2026-10-05T12:00:00Z", updated_at: "2026-10-06T12:00:00Z" }),
  make({ id: "c", title: null, created_at: "2026-10-09T12:00:00Z", updated_at: "2026-10-09T12:00:00Z" }),
];
const ids = (l: ExposeSummary[]) => l.map((e) => e.id);

describe("filterExposes", () => {
  it("returns everything sorted by last change by default", () => {
    expect(ids(filterExposes(list, EMPTY_FILTERS))).toEqual(["c", "b", "a"]);
  });
  it("searches the title, ignoring case", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, query: "VOGEL" }))).toEqual(["b"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, query: "nobody" }))).toEqual([]);
  });
  it("filters by status", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, status: "draft" }))).toEqual(["c"]);
  });
  it("filters by an inclusive creation date range", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, createdFrom: "2026-10-05", createdTo: "2026-10-05" }))).toEqual(["b"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, createdTo: "2026-09-30" }))).toEqual(["a"]);
  });
  it("sorts by title with untitled CVs last, and by creation date", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, sort: "title" }))).toEqual(["a", "b", "c"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, sort: "oldest" }))).toEqual(["a", "b", "c"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, sort: "newest" }))).toEqual(["c", "b", "a"]);
  });
});

describe("activeFilterCount", () => {
  it("counts narrowing filters, not the sort order", () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, sort: "title" })).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, query: " x ", status: "draft" })).toBe(2);
  });
});
