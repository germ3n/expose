import { describe, expect, it } from "vitest";
import { designColors, designCssVars, designDataAttrs } from "@/lib/expose/design";
import { FONT_CATALOG, FONT_PAIRINGS, catalogFont, fontStack } from "@/lib/expose/font-catalog";
import { budgetOf, descriptionCapacity } from "@/lib/expose/budget";
import { contrastRatio } from "@/lib/expose/palette";
import { DEMO_BRAND, sampleExpose } from "@/lib/demo/sample";
import { buildExposeModel, leadSentence, statementSentence } from "@/lib/expose/model";
import type { DesignSpec } from "@/lib/types";

const spec: DesignSpec = {
  version: 2,
  seed: "t",
  name: "Test",
  palette: { ink: "#222B2B", paper: "#FFFFFF", panel: "#E8ECEC", accent: "#2F6F73", dark: "#1F3A3D" },
  type: { heading: "manrope", body: "inter", scale: 1.3, weight: 500, case: "upper", tracking: 0.04, body_pt: 9.5, leading: 1.5, italic: false },
  frame: { margin_mm: 16, head: "rule", foot: "number", title: "number", device: "bar", device_tone: "accent", device_size: 0.6, background: "paper", density: "regular", image: "flush", radius_mm: 0 },
  cover: { variant: "split", tone: "dark", align: "left", mark: true },
  pages: { compose: "hero", rhythm: "dense", facts: "list", features: "list", gallery: "grid" },
};

describe("generated design -> css", () => {
  it("maps the spec to variables the stylesheet reads", () => {
    const v = designCssVars(spec) as Record<string, string>;
    expect(v["--d-accent"]).toBe("#2F6F73");
    expect(v["--d-m"]).toBe("16mm");
    expect(v["--d-case"]).toBe("uppercase");
    expect(v["--x-font-heading"]).toContain("Manrope");
    expect(v["--x-font-body"]).toContain("Inter");
    // the page title is always larger than the lead, which is larger than the body
    expect(parseFloat(v["--d-title"])).toBeGreaterThan(parseFloat(v["--d-lead"]));
    expect(parseFloat(v["--d-lead"])).toBeGreaterThan(9.5);
  });

  it("derives readable text colours for the cover and for small accent text", () => {
    const v = designCssVars(spec) as Record<string, string>;
    expect(v["--d-cover-bg"]).toBe("#1F3A3D");
    expect(v["--d-cover-fg"]).toBe("#FFFFFF");
    const pale = designCssVars({ ...spec, palette: { ...spec.palette, accent: "#C9B8A0" } }) as Record<string, string>;
    expect(pale["--d-accent"]).toBe("#C9B8A0"); // the accent itself is untouched
    expect(contrastRatio(pale["--d-accent-text"], "#FFFFFF")).toBeGreaterThanOrEqual(4.5); // small labels get a readable one
  });

  it("the split page family sets smaller titles so they fit the narrow column", () => {
    const split = designCssVars({ ...spec, pages: { ...spec.pages, compose: "split" } }) as Record<string, string>;
    const hero = designCssVars(spec) as Record<string, string>;
    expect(parseFloat(split["--d-title"])).toBeLessThan(parseFloat(hero["--d-title"]));
  });

  it("exposes the variants as data attributes", () => {
    expect(designDataAttrs(spec)).toMatchObject({ "data-device": "bar", "data-compose": "hero", "data-gallery": "grid", "data-title": "number" });
  });

  it("derives legacy color roles from the palette", () => {
    const c = designColors(spec);
    expect(c.surface).toBe("#FFFFFF");
    expect(c.primary).toBe(spec.palette.accent);
    expect(c.secondary).toBe(spec.palette.dark);
  });

  it("offers ten sans-serif heading faces and four body faces, and falls back to a known font", () => {
    expect(catalogFont("comic-sans").family).toBe("Inter");
    expect(catalogFont("playfair").family).toBe("Inter"); // serif faces are gone
    const fonts = Object.values(FONT_CATALOG);
    expect(fonts.filter((f) => f.heading)).toHaveLength(10);
    expect(fonts.filter((f) => f.body)).toHaveLength(4);
    expect(fonts.every((f) => f.fallback === "sans-serif" && f.weights.length > 0)).toBe(true);
    expect(fontStack(FONT_CATALOG.poppins)).toContain("sans-serif");
    expect(FONT_PAIRINGS.poppins).toEqual(["inter", "dm-sans", "source-sans", "lato"]);
  });
});

describe("budget", () => {
  it("fits fewer characters on a page with a photo, and fewer in the narrow split column", () => {
    const b = budgetOf(spec);
    const withPhoto = descriptionCapacity(spec, b, true);
    const without = descriptionCapacity(spec, b, false);
    expect(without).toBeGreaterThan(withPhoto);
    const split = { ...spec, pages: { ...spec.pages, compose: "split" as const } };
    expect(descriptionCapacity(split, budgetOf(split), false)).toBeLessThan(without * 1.2);
    expect(withPhoto).toBeGreaterThan(500);
  });

  it("long descriptions are split over pages sized from the design", () => {
    const e = sampleExpose({ language: "de" }, "elegant");
    e.texts = { object: Array.from({ length: 30 }, () => "Ein langer Absatz mit viel Text über das Objekt, seine Lage und die Ausstattung.").join("\n\n"), location: null };
    e.style = { ...e.style, design: spec };
    const m = buildExposeModel(e, { brand: DEMO_BRAND });
    expect(m.pages.filter((p) => p.kind === "description").length).toBeGreaterThan(1);
  });
});

describe("page sequence of generated designs", () => {
  const withRhythm = (rhythm: "dense" | "paced" | "editorial", compose: "hero" | "split" | "statement" = "hero") => {
    const e = sampleExpose({ language: "de" }, "elegant");
    e.style = {
      ...e.style,
      design: { ...spec, pages: { ...spec.pages, compose, rhythm } },
    };
    return buildExposeModel(e, { brand: DEMO_BRAND });
  };
  const kinds = (m: ReturnType<typeof withRhythm>) => m.pages.map((p) => p.kind);

  it("dense designs have the content pages only", () => {
    const k = kinds(withRhythm("dense"));
    expect(k).not.toContain("statement");
    expect(k).not.toContain("photo");
    expect(k).not.toContain("opener");
    expect(k[0]).toBe("cover");
    expect(k[k.length - 1]).toBe("contact");
  });

  it("paced adds a statement and full-bleed photos, editorial also chapter openers", () => {
    const paced = kinds(withRhythm("paced"));
    expect(paced).toContain("statement");
    expect(paced).toContain("photo");
    expect(paced).not.toContain("opener");
    const editorial = kinds(withRhythm("editorial"));
    expect(editorial).toContain("opener");
    expect(editorial[1]).toBe("statement"); // an editorial opens with the statement right after the cover
  });

  it("the statement never repeats the lead sentence of the description", () => {
    const m = withRhythm("paced");
    const statement = m.pages.find((p) => p.kind === "statement");
    const first = (m.objectText ?? "").split(/\n+/)[0];
    expect(statement && "text" in statement && first.startsWith(statement.text.replace(/…$/, ""))).toBe(false);
  });
});

describe("text helpers", () => {
  it("statementSentence prefers the second paragraph, leadSentence caps the length", () => {
    expect(statementSentence("Erster Absatz. Mehr.\n\nZweiter Absatz hier. Und mehr.", 100)).toBe("Zweiter Absatz hier.");
    expect(statementSentence("Eins. Zwei. Drei.", 100)).toBe("Drei.");
    const long = leadSentence("Wort ".repeat(60), 50) ?? "";
    expect(long.length).toBeLessThanOrEqual(50);
    expect(long.endsWith("…")).toBe(true);
  });
});
