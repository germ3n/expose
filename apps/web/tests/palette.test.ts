import { describe, expect, it } from "vitest";
import { contrastRatio, generatePalette, hexToHsl, isHexColor, normalizeHex, PALETTE_KEYS } from "@/lib/expose/palette";

describe("generatePalette", () => {
  const brands = ["#e9562c", "#2847d9", "#3f5b4b", "#f5c400", "#7a2338", "#888888", "#ffffff", "#000000"];

  it("returns null for invalid colors", () => {
    expect(generatePalette("nope")).toBeNull();
    expect(generatePalette("")).toBeNull();
  });

  it("returns five valid hex colors", () => {
    for (const b of brands) {
      const p = generatePalette(b)!;
      expect(Object.keys(p).sort()).toEqual([...PALETTE_KEYS].sort());
      for (const k of PALETTE_KEYS) expect(isHexColor(p[k])).toBe(true);
    }
  });

  it("keeps the hue of the brand color for primary and secondary", () => {
    const { h } = hexToHsl("#2847d9");
    const p = generatePalette("#2847d9")!;
    expect(Math.abs(hexToHsl(p.primary).h - h)).toBeLessThan(6);
    expect(Math.abs(hexToHsl(p.secondary).h - h)).toBeLessThan(6);
  });

  it("makes background light, text dark and keeps text readable", () => {
    for (const b of brands) {
      const p = generatePalette(b)!;
      expect(hexToHsl(p.background).l).toBeGreaterThan(90);
      expect(hexToHsl(p.text).l).toBeLessThan(20);
      expect(contrastRatio(p.text, p.background)).toBeGreaterThanOrEqual(7);
    }
  });

  it("normalizes shorthand hex", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex("e9562c")).toBe("#e9562c");
    expect(normalizeHex("#12")).toBeNull();
  });
});
