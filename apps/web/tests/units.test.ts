import { describe, expect, it } from "vitest";
import { COUNTRIES, englishVariantOf, formatRegionOf, normalizeCountry } from "@/lib/expose/units";
import { buildExposeModel, mapUrl, splitStop } from "@/lib/expose/model";
import { DEMO_BRAND, sampleExpose } from "@/lib/demo/sample";

describe("countries", () => {
  it("maps free-text countries to the dropdown codes", () => {
    expect(COUNTRIES).toContain("PT");
    expect(normalizeCountry("Deutschland")).toBe("DE");
    expect(normalizeCountry(" spain ")).toBe("ES");
    expect(normalizeCountry("Reino Unido")).toBe("GB");
    expect(normalizeCountry("Kroatien")).toBe("HR");
    expect(normalizeCountry("USA")).toBe("US");
    expect(normalizeCountry("Atlantis")).toBe("Atlantis");
    expect(normalizeCountry(null)).toBe("");
  });

  it("the venue's country decides the English variant, then the account's region", () => {
    expect(englishVariantOf({ address: { country: "US" } }, "DE")).toBe("US");
    expect(englishVariantOf({ address: { country: "PT" } }, "US")).toBe("GB");
    expect(englishVariantOf({}, "US")).toBe("US");
    expect(englishVariantOf({}, "DE")).toBe("GB");
    expect(formatRegionOf({ address: { country: "United States" } }, "DE")).toBe("US");
    expect(formatRegionOf({ address: { country: "AT" } }, "GB")).toBe("DE");
    expect(formatRegionOf({}, "GB")).toBe("GB");
  });
});

describe("travel guide model", () => {
  it("builds the pages of a full guide in reading order", () => {
    const m = buildExposeModel(sampleExpose(), { brand: DEMO_BRAND });
    const kinds = m.pages
      .map((p) => p.kind)
      .filter((k) => !["statement", "photo", "opener", "gallery", "floorplan"].includes(k))
      .filter((k, i, all) => k !== all[i - 1]);
    expect(kinds).toEqual(["cover", "description", "facts", "day", "location", "places", "phrases", "safety", "packing", "budget", "contact"]);
    expect(m.stats.map((s) => s.key)).toEqual(["start", "days", "travellers", "budget"]);
    expect(m.dateLine).toBe("10.–14. Mai 2027");
    expect(m.days.map((d) => d.no)).toEqual([1, 2, 3, 4, 5]);
    expect(m.days[2].places.map((p) => p.name)).toEqual(["Palácio da Pena", "Quinta da Regaleira"]);
    expect(m.budget[0].amount).toMatch(/1.000/); // 40 % of 2,500
    expect(m.keyDates[0].label).toBe("Flug TP 553 nach Lissabon, 10:15"); // in date order
  });

  it("leaves out pages that would be empty", () => {
    const e = sampleExpose();
    e.data = { title: "Leer", destination: "Rom", days: 2 };
    e.texts = { welcome: null, location: null };
    e.location = null;
    e.files = [];
    const m = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(m.pages.map((p) => p.kind)).toEqual(["cover", "facts", "contact"]);
    expect(m.dateLine).toBe("2 Tage");
  });

  it("splits long lists over pages", () => {
    const e = sampleExpose();
    e.data = {
      ...e.data,
      days: 20,
      day_plans: Array.from({ length: 20 }, (_, i) => ({ title: `Tag ${i + 1}`, date: "", plan: Array.from({ length: 8 }, (_, j) => `${9 + j}:00 Stop ${j} mit Beschreibung`).join("\n"), tip: "Tipp." })),
      places: Array.from({ length: 40 }, (_, i) => ({ name: `Ort ${i}`, day: 1, note: null })),
    };
    const pages = buildExposeModel(e, { brand: DEMO_BRAND }).pages;
    const days = pages.filter((p) => p.kind === "day") as { range: [number, number] }[];
    expect(days.length).toBeGreaterThan(2);
    expect(days[days.length - 1].range[1]).toBe(20);
    expect(pages.filter((p) => p.kind === "places").length).toBe(3);
  });

  it("reads times out of stop lines and links places to maps", () => {
    expect(splitStop("09:30 Mosteiro dos Jerónimos")).toEqual({ time: "09:30", text: "Mosteiro dos Jerónimos" });
    expect(splitStop("Mittag: Pastéis de Belém")).toEqual({ time: "Mittag", text: "Pastéis de Belém" });
    expect(splitStop("Ankommen")).toEqual({ time: null, text: "Ankommen" });
    expect(mapUrl("Torre de Belém", "Lissabon")).toBe("https://www.google.com/maps/search/?api=1&query=Torre%20de%20Bel%C3%A9m%2C%20Lissabon");
  });

  it("never prints dietary or mobility needs", () => {
    const e = sampleExpose();
    e.data = { ...e.data, dietary: "Zöliakie", mobility: "Rollstuhl", sensitive_consent: true };
    const m = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(JSON.stringify([m.facts, m.stats, m.interests])).not.toMatch(/Zöliakie|Rollstuhl/);
  });

  it("uses the custom note when set and the standard sentence otherwise", () => {
    const e = sampleExpose({ language: "de" });
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBeNull();
    e.texts = { ...e.texts, contact: "  Schreiben Sie uns jederzeit.  " };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBe("Schreiben Sie uns jederzeit.");
  });

  it("writes dates and money for the guide's language", () => {
    const e = sampleExpose({ language: "en" });
    e.data = { ...e.data, currency: "USD", address: { country: "US", city: "Austin" } };
    const m = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(m.dateLine).toBe("May 10–14, 2027");
    expect(m.budgetTotal).toBe("$2,500");
  });
});
