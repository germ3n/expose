import { describe, expect, it } from "vitest";
import { designColors, designCssVars, designDataAttrs } from "@/lib/expose/design";
import { FONT_CATALOG, catalogFont, fontStack } from "@/lib/expose/font-catalog";
import type { DesignSpec } from "@/lib/types";

const spec: DesignSpec = {
  version: 1,
  seed: "t",
  name: "Test",
  palette: { ink: "#222B2B", paper: "#FFFFFF", panel: "#E8ECEC", accent: "#2F6F73", dark: "#1F3A3D" },
  type: { heading: "fira-condensed", body: "inter", scale: 1.3, heading_weight: 500, heading_case: "upper", tracking: 0.04, body_pt: 9.5, leading: 1.5 },
  shape: { device: "diagonal", angle: 30, size: 0.3, tone: "dark" },
  grid: { margin_mm: 16, columns: 2, gutter_mm: 5 },
  cover: { variant: "diagonal", align: "left", tone: "dark", photo_ratio: 0.7 },
  furniture: { head: "caps", foot: "number", section: "numbered" },
  facts: "table",
  gallery: "feature",
  radius_mm: 0,
};

describe("generated design -> css", () => {
  it("maps the spec to variables the stylesheet reads", () => {
    const v = designCssVars(spec) as Record<string, string>;
    expect(v["--d-accent"]).toBe("#2F6F73");
    expect(v["--d-angle"]).toBe("30deg");
    expect(v["--d-margin"]).toBe("16mm");
    expect(v["--d-heading-case"]).toBe("uppercase");
    expect(v["--x-font-heading"]).toContain("Fira Sans Condensed");
    expect(v["--x-font-body"]).toContain("Inter");
    // modular scale: h1 = body * scale^3
    expect(parseFloat(v["--d-h1"])).toBeCloseTo(9.5 * 1.3 ** 3, 1);
  });

  it("uses a light text color on dark cover tone and keeps overlap panels light", () => {
    const v = designCssVars(spec) as Record<string, string>;
    expect(v["--d-cover-bg"]).toBe("#1F3A3D");
    expect(v["--d-cover-fg"]).toBe("#FFFFFF");
    const overlap = designCssVars({ ...spec, shape: { ...spec.shape, device: "overlap", tone: "dark" } }) as Record<string, string>;
    expect(overlap["--d-shape"]).toBe("#E8ECEC");
  });

  it("exposes the variants as data attributes", () => {
    expect(designDataAttrs(spec)).toMatchObject({ "data-shape": "diagonal", "data-cover": "diagonal", "data-gallery": "feature" });
  });

  it("derives legacy color roles from the palette", () => {
    const c = designColors(spec);
    expect(c.surface).toBe("#FFFFFF");
    expect(c.primary).toBe(spec.palette.accent);
    expect(c.secondary).toBe(spec.palette.dark);
  });

  it("exposes italics and numerals as variables, italics only when the face has them", () => {
    const italic = designCssVars({ ...spec, type: { ...spec.type, heading: "playfair", heading_case: "none", heading_italic: true, numerals: "oldstyle" } }) as Record<string, string>;
    expect(italic["--d-heading-style"]).toBe("italic");
    expect(italic["--d-numerals"]).toBe("oldstyle-nums");
    const none = designCssVars({ ...spec, type: { ...spec.type, heading: "inter", heading_italic: true } }) as Record<string, string>;
    expect(none["--d-heading-style"]).toBe("normal"); // Inter is not an italic heading face in the catalog
  });

  it("falls back to a known font for unknown ids", () => {
    expect(catalogFont("comic-sans").family).toBe("Inter");
    expect(Object.keys(FONT_CATALOG).length).toBeGreaterThanOrEqual(60);
    expect(fontStack(FONT_CATALOG.playfair)).toContain("serif");
  });
});
