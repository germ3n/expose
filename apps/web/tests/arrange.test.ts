import { describe, expect, it } from "vitest";
import { allowedComposes, canHide, offsetCss, orderCss, orderPages, pageIdsOf, suggestLayout, withoutHidden } from "@/lib/expose/arrange";

describe("arrange", () => {
  it("numbers repeated page kinds", () => {
    expect(pageIdsOf(["cover", "photo", "facts", "photo", "contact"])).toEqual(["cover", "photo", "facts", "photo-2", "contact"]);
  });

  it("keeps cover first and contact last, appends unknown pages after known ones", () => {
    const ids = ["cover", "facts", "description", "features", "arrival", "contact"];
    const r = orderPages(ids, ids, ["arrival", "description", "cover", "contact", "facts"]);
    expect(r.ids).toEqual(["cover", "arrival", "description", "facts", "features", "contact"]);
  });

  it("is a no-op without an order", () => {
    const ids = ["cover", "facts", "contact"];
    expect(orderPages(ids, ids, []).ids).toEqual(ids);
  });

  it("emits scoped CSS only for moved blocks", () => {
    const css = offsetCss("facts", { "facts.title": { x: 3, y: -2 }, "facts.lead": { x: 0, y: 0 }, "legal.title": { x: 9, y: 9 } });
    expect(css).toContain('.x2-page[data-pid="facts"] [data-b="title"]{translate:3mm -2mm}');
    expect(css).not.toContain("lead");
    expect(css).not.toContain("9mm");
  });
});

describe("hiding and re-laying out pages", () => {
  const pages = [{ kind: "cover" }, { kind: "facts" }, { kind: "statement" }, { kind: "legal" }, { kind: "contact" }];
  const ids = ["cover", "facts", "statement", "legal", "contact"];

  it("drops hidden pages but never the cover, legal notes or contact page", () => {
    const r = withoutHidden(pages, ids, ["statement", "cover", "legal", "contact"]);
    expect(r.ids).toEqual(["cover", "facts", "legal", "contact"]);
    expect(r.items.map((p) => p.kind)).toEqual(["cover", "facts", "legal", "contact"]);
    expect(canHide("statement")).toBe(true);
    expect(canHide("legal")).toBe(false);
  });

  it("emits CSS order for a page's blocks, title untouched", () => {
    const css = orderCss("facts", ["stats", "price", "facts"]);
    expect(css).toContain('[data-b="stats"]{order:1}');
    expect(css).toContain('[data-b="facts"]{order:3}');
    expect(orderCss("facts", [])).toBe("");
  });

  it("suggests a different layout inside the document's vocabulary", () => {
    let n = 0;
    const rand = () => ((n++ * 0.37) % 1);
    const cur = { compose: "hero" as const, style: "list" as const, order: ["price", "stats", "facts"] };
    for (let i = 0; i < 20; i++) {
      const s = suggestLayout("facts", "hero", ["price", "stats", "facts"], cur, rand);
      expect(["hero", "statement"]).toContain(s.compose); // a hero document never gets a split page
      expect(["list", "cards", "columns"]).toContain(s.style);
      expect(JSON.stringify([s.compose, s.style, s.order])).not.toBe(JSON.stringify([cur.compose, cur.style, cur.order]));
    }
    expect(allowedComposes("split")).toContain("split");
    const loc = suggestLayout("location", "hero", ["map", "body", "groups"], undefined, rand);
    expect(loc.compose).toBeNull();
    expect(loc.order).toHaveLength(3);
  });
});

describe("blocks of a page", () => {
  it("lists the photo as a block only where the page family places it among the content", async () => {
    const { blocksOf } = await import("@/components/expose/d2/helpers");
    const { buildExposeModel } = await import("@/lib/expose/model");
    const { sampleExpose, DEMO_BRAND } = await import("@/lib/demo/sample");
    const m = buildExposeModel(sampleExpose({ language: "de" }), { brand: DEMO_BRAND });
    expect(blocksOf(m, "facts", undefined, "hero")[0]).toBe("photo"); // the band sits under the title
    expect(blocksOf(m, "facts", undefined, "statement").at(-1)).toBe("photo"); // it closes the page
    expect(blocksOf(m, "facts", undefined, "split")).not.toContain("photo"); // it has its own column
    expect(blocksOf(m, "legal", undefined, "hero")).not.toContain("photo");
  });
});
