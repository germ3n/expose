import { describe, expect, it } from "vitest";
import { COUNTRIES, areaUnitOf, convertArea, currencyOf, energyClassesOf, englishVariantOf, formatRegionOf, normalizeCountry } from "@/lib/expose/units";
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
    expect(currencyOf({ address: { country: "CH" } })).toBe("CHF");
    expect(currencyOf({ address: { country: "US" } })).toBe("USD");
    expect(COUNTRIES).toEqual(["DE", "ES", "GB", "CH", "US"]);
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
    expect(normalizeCountry("Schweiz")).toBe("CH");
    expect(normalizeCountry("USA")).toBe("US");
    expect(normalizeCountry("United States")).toBe("US");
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

describe("British and American English", () => {
  it("the property's country decides the variant, then the account's region", () => {
    expect(englishVariantOf({ address: { country: "US" } }, "DE")).toBe("US");
    expect(englishVariantOf({ address: { country: "GB" } }, "US")).toBe("GB");
    expect(englishVariantOf({}, "US")).toBe("US");
    expect(englishVariantOf({}, "DE")).toBe("GB");
    expect(formatRegionOf({ address: { country: "United States" } }, "DE")).toBe("US");
    expect(formatRegionOf({}, "GB")).toBe("GB");
  });

  it("uses American vocabulary, number and date formats for a US property", () => {
    const e = sampleExpose({ language: "en" });
    e.data = { ...e.data, features: ["elevator", "cellar"], marketing_type: "rent", price: 3200, area_unit: "sqft", area_living: 1200, available_from: "2026-03-04", address: { country: "US", city: "Austin" } };
    const us = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(us.features).toEqual(["Elevator", "Basement"]);
    expect(us.marketingLabel).toBe("For rent");
    expect(us.price).toBe("$3,200"); // currency follows the country
    expect(us.facts.find((f) => f.key === "available_from")?.value).toBe("Mar 4, 2026");
    e.data = { ...e.data, address: { country: "GB", city: "Leeds" } };
    const gb = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(gb.features).toEqual(["Lift", "Cellar"]);
    expect(gb.marketingLabel).toBe("To let");
    expect(gb.price).toBe("£3,200");
    expect(gb.facts.find((f) => f.key === "available_from")?.value).toBe("4 Mar 2026");
  });

  it("German exposés for Switzerland use Swiss number formatting", () => {
    const e = sampleExpose({ language: "de" });
    e.data = { ...e.data, price: 1250000, currency: "CHF", address: { country: "CH", city: "Zürich" } };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).price).toMatch(/CHF.*1.250.000/);
  });
});
