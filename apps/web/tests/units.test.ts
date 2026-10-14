import { describe, expect, it } from "vitest";
import { COUNTRIES, englishVariantOf, formatRegionOf, normalizeCountry } from "@/lib/expose/units";
import { buildExposeModel } from "@/lib/expose/model";
import { wifiPayload, qrPath } from "@/lib/expose/wifi";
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

  it("the rental's country decides the English variant, then the account's region", () => {
    expect(englishVariantOf({ address: { country: "US" } }, "DE")).toBe("US");
    expect(englishVariantOf({ address: { country: "PT" } }, "US")).toBe("GB");
    expect(englishVariantOf({}, "US")).toBe("US");
    expect(englishVariantOf({}, "DE")).toBe("GB");
    expect(formatRegionOf({ address: { country: "United States" } }, "DE")).toBe("US");
    expect(formatRegionOf({ address: { country: "AT" } }, "GB")).toBe("DE");
    expect(formatRegionOf({}, "GB")).toBe("GB");
  });
});

describe("welcome book model", () => {
  it("builds the pages of a full book in reading order", () => {
    const m = buildExposeModel(sampleExpose(), { brand: DEMO_BRAND });
    // content pages in order; a page that continues on the next one (a long guide text) is listed once
    const kinds = m.pages
      .map((p) => p.kind)
      .filter((k) => !["statement", "photo", "opener", "gallery", "floorplan"].includes(k))
      .filter((k, i, all) => k !== all[i - 1]);
    expect(kinds).toEqual(["cover", "description", "facts", "arrival", "features", "location", "picks", "contact"]);
    expect(m.stats.map((s) => s.key)).toEqual(["checkin", "checkout", "guests"]);
    expect(m.rules).toContain("Rauchen ist in der Unterkunft nicht erlaubt");
    expect(m.picks.map((p) => p.no)).toEqual([1, 2, 3]);
    expect(m.nearestHealth[0].name).toBe("Apotheke Mitte");
  });

  it("leaves out pages that would be empty", () => {
    const e = sampleExpose();
    e.data = { title: "Leer", address: { city: "Berlin" } };
    e.texts = { welcome: null, location: null };
    e.location = null;
    e.files = [];
    const kinds = buildExposeModel(e, { brand: DEMO_BRAND }).pages.map((p) => p.kind);
    expect(kinds).toEqual(["cover", "facts", "contact"]); // the essentials page still shows the address
  });

  it("gives long arrival instructions a page each and splits many favourites", () => {
    const e = sampleExpose();
    e.data = {
      ...e.data,
      checkin_notes: "Schlüssel. ".repeat(100),
      checkout_notes: "Müll. ".repeat(100),
      favourites: Array.from({ length: 9 }, (_, i) => ({ name: `Ort ${i + 1}`, category: "food" as const, note: "Ein Tipp. ".repeat(12) })),
    };
    const pages = buildExposeModel(e, { brand: DEMO_BRAND }).pages;
    expect(pages.filter((p) => p.kind === "arrival").map((p) => (p as { part: string }).part)).toEqual(["in", "out"]);
    const picks = pages.filter((p) => p.kind === "picks") as { range: [number, number] }[];
    expect(picks.length).toBeGreaterThan(1);
    expect(picks[picks.length - 1].range[1]).toBe(9);
  });

  it("prints the region's emergency number unless the host gives one", () => {
    const e = sampleExpose({ region: "US", language: "en" });
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).emergency).toBe("911");
    e.data = { ...e.data, emergency: "112 · Police 110" };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).emergency).toBe("112 · Police 110");
  });

  it("uses the custom host note when set and the standard sentence otherwise", () => {
    const e = sampleExpose({ language: "de" });
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBeNull();
    e.texts = { ...e.texts, contact: "  Schreiben Sie uns jederzeit.  " };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).contactText).toBe("Schreiben Sie uns jederzeit.");
  });

  it("uses American vocabulary for a US rental", () => {
    const e = sampleExpose({ language: "en" });
    e.data = { ...e.data, rules: ["recycling", "Shoes off, please"], address: { country: "US", city: "Austin" } };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).rules).toEqual(["Please sort the trash for recycling", "Shoes off, please"]);
    e.data = { ...e.data, address: { country: "GB", city: "Leeds" } };
    expect(buildExposeModel(e, { brand: DEMO_BRAND }).rules[0]).toBe("Please sort the rubbish for recycling");
  });
});

describe("Wi-Fi QR code", () => {
  it("escapes special characters and handles open networks", () => {
    expect(wifiPayload("Café;Gast", 'p"w:1')).toBe(String.raw`WIFI:T:WPA;S:Café\;Gast;P:p\"w\:1;;`);
    expect(wifiPayload("Open", null)).toBe("WIFI:T:nopass;S:Open;;");
  });

  it("draws a square code", () => {
    const { d, size } = qrPath(wifiPayload("Stadtpark-Gast", "sonnenbalkon24"));
    expect(size).toBeGreaterThanOrEqual(21);
    expect(d.startsWith("M")).toBe(true);
  });
});
