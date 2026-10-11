import { describe, expect, it } from "vitest";
import { areaUnitOf, convertArea, currencyOf, energyClassesOf, normalizeCountry } from "@/lib/expose/units";
import { buildExposeModel } from "@/lib/expose/model";
import { DEMO_BRAND, sampleExpose } from "@/lib/demo/sample";

describe("currency and area unit", () => {
  it("defaults to euro and square metres, whatever the region", () => {
    expect(currencyOf({})).toBe("EUR");
    expect(areaUnitOf({})).toBe("sqm");
    const us = sampleExpose({ region: "US", language: "en" });
    const m = buildExposeModel(us, { brand: DEMO_BRAND });
    expect(m.price).toMatch(/€/);
    expect(m.facts.find((f) => f.key === "area_living")?.value).toContain("m²");
  });

  it("follows the choice, then the country", () => {
    expect(currencyOf({ currency: "GBP" })).toBe("GBP");
    expect(currencyOf({ address: { country: "GB" } })).toBe("GBP");
    expect(currencyOf({ currency: "USD", address: { country: "GB" } })).toBe("USD");
    const e = sampleExpose({ language: "en" });
    e.data = { ...e.data, currency: "GBP", area_unit: "sqft", area_living: 1017.4 };
    const m = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(m.price).toMatch(/£/);
    expect(m.facts.find((f) => f.key === "area_living")?.value).toContain("sq ft");
  });

  it("converts areas and keeps a round trip stable", () => {
    expect(convertArea(100, "sqm", "sqft")).toBeCloseTo(1076.4, 1);
    expect(convertArea(convertArea(94.5, "sqm", "sqft"), "sqft", "sqm")).toBeCloseTo(94.5, 1);
    expect(convertArea(50, "sqm", "sqm")).toBe(50);
  });

  it("maps free-text countries to the dropdown codes", () => {
    expect(normalizeCountry("Deutschland")).toBe("DE");
    expect(normalizeCountry(" spain ")).toBe("ES");
    expect(normalizeCountry("Reino Unido")).toBe("GB");
    expect(normalizeCountry("France")).toBe("France");
    expect(normalizeCountry(null)).toBe("");
  });

  it("always offers energy classes, also for regions without a national scale", () => {
    expect(energyClassesOf({}, [])).toEqual(["A", "B", "C", "D", "E", "F", "G"]);
    expect(energyClassesOf({}, ["X", "Y"])).toEqual(["X", "Y"]);
    expect(energyClassesOf({ address: { country: "Deutschland" } }, [])).toContain("A+");
    expect(energyClassesOf({ address: { country: "GB" } }, ["A+", "A"])).toEqual(["A", "B", "C", "D", "E", "F", "G"]);
  });
});

describe("contact page text", () => {
  it("uses the custom line when set and the standard sentence otherwise", () => {
    const e = sampleExpose({ language: "de" });
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBeNull();
    e.texts = { ...e.texts, contact: "  Rufen Sie mich gern an.  " };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBe("Rufen Sie mich gern an.");
    e.texts = { ...e.texts, contact: "   " };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBeNull();
  });
});
