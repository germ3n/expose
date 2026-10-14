import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { compareMessages, flattenMessages } from "@/lib/i18n-parity";

describe("i18n key parity", () => {
  it("UI messages have identical keys and placeholders in de/en/es", () => {
    expect(compareMessages({ de, en, es }, "de")).toEqual([]);
  });

  it("detects a missing key (self test)", () => {
    const problems = compareMessages({ de: { a: "1", b: "2" }, en: { a: "1" } }, "de");
    expect(problems).toEqual(['en: missing key "b"']);
  });

  it("flattens nested objects", () => {
    expect(flattenMessages({ a: { b: "x" } })).toEqual({ "a.b": "x" });
  });
});
