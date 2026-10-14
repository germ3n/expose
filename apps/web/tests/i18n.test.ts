import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import xde from "@/messages/expose/de.json";
import xen from "@/messages/expose/en.json";
import { compareMessages, flattenMessages } from "@/lib/i18n-parity";

describe("i18n key parity", () => {
  it("UI messages have identical keys and placeholders in de/en", () => {
    expect(compareMessages({ de, en }, "de")).toEqual([]);
  });

  it("exposé messages have identical keys and placeholders in de/en", () => {
    expect(compareMessages({ de: xde, en: xen }, "de")).toEqual([]);
  });

  it("detects a missing key (self test)", () => {
    const problems = compareMessages({ de: { a: "1", b: "2" }, en: { a: "1" } }, "de");
    expect(problems).toEqual(['en: missing key "b"']);
  });

  it("flattens nested objects", () => {
    expect(flattenMessages({ a: { b: "x" } })).toEqual({ "a.b": "x" });
  });

  it("exposé texts contain the German umlauts the fonts must cover", () => {
    expect(JSON.stringify(xde)).toMatch(/[äöüß]/);
  });
});
