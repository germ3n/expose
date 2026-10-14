import { describe, expect, it } from "vitest";
import { computeCompleteness, computeMissing, deepMerge, isMissingKey } from "@/lib/expose/fields";
import { REGION_CONFIGS } from "@/lib/demo/regions";
import { sampleExpose } from "@/lib/demo/sample";
import { parseNumber } from "@/lib/numbers";
import { inputToPatch, FIELD_DEFS } from "@/lib/wizard/fields";

const DE = REGION_CONFIGS.DE.required_fields;

describe("computeMissing", () => {
  it("reports everything for empty data", () => {
    expect(computeMissing({}, DE)).toEqual(DE);
  });

  it("detects filled and empty nested fields", () => {
    const missing = computeMissing(
      { title: "x", start_date: "2027-01-01", address: { city: "Berlin", street: "", zip: "10115" } },
      ["title", "start_date", "address.city", "address.street", "days"],
    );
    expect(missing).toEqual(["address.street", "days"]);
  });

  it("treats 0 as filled but empty string/whitespace as missing", () => {
    expect(computeMissing({ budget: 0, title: "  " }, ["budget", "title"])).toEqual(["title"]);
  });

  it("expands group keys", () => {
    expect(computeMissing({ address: { city: "Berlin" } }, ["address"])).toEqual(["address"]);
    expect(computeMissing({ address: { street: "A", zip: "1", city: "B" } }, ["address"])).toEqual([]);
  });

  it("matches missing keys for nested paths", () => {
    expect(isMissingKey(["address"], "address.city")).toBe(true);
    expect(isMissingKey(["address.city"], "address.zip")).toBe(false);
  });

  it("the sample guide is complete for DE, an empty one is not", () => {
    expect(computeCompleteness(sampleExpose(), DE).complete).toBe(true);
    const e = sampleExpose();
    e.data = {};
    expect(computeCompleteness(e, DE).complete).toBe(false);
  });
});

describe("helpers", () => {
  it("parses German and English number formats", () => {
    expect(parseNumber("1.250.000")).toBe(1250000);
    expect(parseNumber("489.000")).toBe(489000);
    expect(parseNumber("94,5")).toBe(94.5);
    expect(parseNumber("94.5")).toBe(94.5);
    expect(parseNumber("1,250,000.50")).toBe(1250000.5);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("abc")).toBeUndefined();
  });

  it("builds nested PATCH fragments and clears with null", () => {
    expect(inputToPatch(FIELD_DEFS.city, "Berlin")).toEqual({ address: { city: "Berlin" } });
    expect(inputToPatch(FIELD_DEFS.destination, "")).toEqual({ destination: null });
    expect(inputToPatch(FIELD_DEFS.budget, "12.500,50")).toEqual({ budget: 12500.5 });
    expect(inputToPatch(FIELD_DEFS.travellers, "12x")).toBeUndefined();
    expect(inputToPatch(FIELD_DEFS.travellers, "0")).toBeUndefined();
    expect(inputToPatch(FIELD_DEFS.travellers, "4")).toEqual({ travellers: 4 });
  });

  it("deep merges patches", () => {
    expect(deepMerge({ a: { b: 1, c: 2 } }, { a: { b: 3 } })).toEqual({ a: { b: 3, c: 2 } });
  });
});
