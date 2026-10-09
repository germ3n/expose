import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, activeFilterCount, distinct, filterExposes } from "../lib/dashboard/filter";
import type { ExposeSummary } from "../lib/types";

const base: ExposeSummary = {
  id: "x",
  title: null,
  status: "draft",
  language: "de",
  region: "DE",
  cover_url: null,
  created_at: "2026-10-01T10:00:00Z",
  updated_at: "2026-10-01T10:00:00Z",
  locked: false,
};
const make = (o: Partial<ExposeSummary>): ExposeSummary => ({ ...base, ...o });

const list = [
  make({ id: "a", title: "Loft Mitte", city: "Berlin", property_type: "apartment", marketing_type: "rent", status: "downloaded", created_at: "2026-09-10T12:00:00Z", updated_at: "2026-09-20T12:00:00Z" }),
  make({ id: "b", title: "Villa am See", city: "München", property_type: "house", marketing_type: "sale", status: "purchased", region: "DE", created_at: "2026-10-05T12:00:00Z", updated_at: "2026-10-06T12:00:00Z" }),
  make({ id: "c", title: null, city: "Madrid", property_type: "apartment", marketing_type: "sale", region: "ES", created_at: "2026-10-09T12:00:00Z", updated_at: "2026-10-09T12:00:00Z" }),
];
const ids = (l: ExposeSummary[]) => l.map((e) => e.id);

describe("filterExposes", () => {
  it("returns everything sorted by last change by default", () => {
    expect(ids(filterExposes(list, EMPTY_FILTERS))).toEqual(["c", "b", "a"]);
  });
  it("searches title, city and the translated property type, ignoring case", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, query: "VILLA" }))).toEqual(["b"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, query: "madrid" }))).toEqual(["c"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, query: "wohnung" }, (c) => (c === "apartment" ? "Wohnung" : c)))).toEqual(["c", "a"]);
  });
  it("combines status, property type, marketing, city and region", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, status: "downloaded" }))).toEqual(["a"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, propertyType: "apartment", marketing: "sale" }))).toEqual(["c"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, city: "berlin" }))).toEqual(["a"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, region: "ES" }))).toEqual(["c"]);
    expect(filterExposes(list, { ...EMPTY_FILTERS, status: "draft", region: "DE" })).toEqual([]);
  });
  it("filters by creation date, inclusive on both ends", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, createdFrom: "2026-10-01" }))).toEqual(["c", "b"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, createdTo: "2026-09-10" }))).toEqual(["a"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, createdFrom: "2026-10-05", createdTo: "2026-10-05" }))).toEqual(["b"]);
  });
  it("sorts by creation date and by title, untitled last", () => {
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, sort: "newest" }))).toEqual(["c", "b", "a"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, sort: "oldest" }))).toEqual(["a", "b", "c"]);
    expect(ids(filterExposes(list, { ...EMPTY_FILTERS, sort: "title" }))).toEqual(["a", "b", "c"]);
  });
});

describe("helpers", () => {
  it("counts only narrowing filters", () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, sort: "title", query: " ", city: "Berlin", status: "draft" })).toBe(2);
  });
  it("lists distinct values once, case-insensitively", () => {
    expect(distinct(["Berlin", "berlin", null, " ", "Aachen"])).toEqual(["Aachen", "Berlin"]);
  });
});
