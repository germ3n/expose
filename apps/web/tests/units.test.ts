import { describe, expect, it } from "vitest";
import { COUNTRIES, englishVariantOf, formatRegionOf, normalizeCountry } from "@/lib/expose/units";
import { buildExposeModel } from "@/lib/expose/model";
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

describe("planning packet model", () => {
  it("builds the pages of a full packet in reading order", () => {
    const m = buildExposeModel(sampleExpose(), { brand: DEMO_BRAND });
    const kinds = m.pages
      .map((p) => p.kind)
      .filter((k) => !["statement", "photo", "opener", "gallery", "floorplan"].includes(k))
      .filter((k, i, all) => k !== all[i - 1]);
    expect(kinds).toEqual(["cover", "description", "facts", "timeline", "budget", "schedule", "location", "vendors", "seating", "contact"]);
    expect(m.stats.map((s) => s.key)).toEqual(["date", "guests", "budget"]);
    expect(m.dateLine).toBe("Samstag, 12. Juni 2027");
    expect(m.budget[0].amount).toMatch(/11.250/); // 45 % of 25,000
    expect(m.keyDates[0].label).toBe("Save-the-Date verschicken"); // in date order
  });

  it("leaves out pages that would be empty", () => {
    const e = sampleExpose();
    e.data = { title: "Leer", event_type: "party", date: "2027-01-01" };
    e.texts = { welcome: null, location: null };
    e.location = null;
    e.files = [];
    e.guest_list = [];
    const kinds = buildExposeModel(e, { brand: DEMO_BRAND }).pages.map((p) => p.kind);
    expect(kinds).toEqual(["cover", "facts", "contact"]);
  });

  it("splits long lists over pages", () => {
    const e = sampleExpose();
    e.data = {
      ...e.data,
      timeline: Array.from({ length: 40 }, (_, i) => ({ when: `${i}`, task: `Task ${i}`, done: false })),
      inquiries: Array.from({ length: 6 }, (_, i) => ({ category: "photo", subject: `S${i}`, body: "Text. ".repeat(80) })),
    };
    const pages = buildExposeModel(e, { brand: DEMO_BRAND }).pages;
    const timeline = pages.filter((p) => p.kind === "timeline") as { range: [number, number] }[];
    expect(timeline.length).toBeGreaterThan(2);
    expect(timeline[timeline.length - 1].range[1]).toBe(40);
    expect(pages.filter((p) => p.kind === "vendors").length).toBeGreaterThan(1);
  });

  it("seats the guest list, or lays out tables for the expected guests", () => {
    const m = buildExposeModel(sampleExpose(), { brand: DEMO_BRAND });
    expect(m.tables.flatMap((t) => t.seats.map((s) => s.label))).toContain("Inge Weber +1");
    expect(m.tables.flatMap((t) => t.seats.map((s) => s.label))).not.toContain("Tom Berg"); // declined
    const e = sampleExpose();
    e.guest_list = [];
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).tables.length).toBe(10); // 80 expected guests, 8 per table
  });

  it("uses the custom organiser note when set and the standard sentence otherwise", () => {
    const e = sampleExpose({ language: "de" });
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBeNull();
    e.texts = { ...e.texts, contact: "  Schreiben Sie uns jederzeit.  " };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBe("Schreiben Sie uns jederzeit.");
  });

  it("writes dates and money for the packet's language", () => {
    const e = sampleExpose({ language: "en" });
    e.data = { ...e.data, currency: "USD", address: { country: "US", city: "Austin" } };
    const m = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(m.dateLine).toBe("Saturday, June 12, 2027");
    expect(m.budgetTotal).toBe("$25,000");
  });
});
