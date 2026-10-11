import { describe, expect, it } from "vitest";
import { offsetCss, orderPages, pageIdsOf } from "@/lib/expose/arrange";

describe("arrange", () => {
  it("numbers repeated page kinds", () => {
    expect(pageIdsOf(["cover", "photo", "facts", "photo", "contact"])).toEqual(["cover", "photo", "facts", "photo-2", "contact"]);
  });

  it("keeps cover first and contact last, appends unknown pages after known ones", () => {
    const ids = ["cover", "facts", "description", "features", "legal", "contact"];
    const r = orderPages(ids, ids, ["legal", "description", "cover", "contact", "facts"]);
    expect(r.ids).toEqual(["cover", "legal", "description", "facts", "features", "contact"]);
  });

  it("is a no-op without an order", () => {
    const ids = ["cover", "facts", "contact"];
    expect(orderPages(ids, ids, []).ids).toEqual(ids);
  });

  it("emits scoped CSS only for moved blocks", () => {
    const css = offsetCss("facts", { "facts.title": { x: 3, y: -2 }, "facts.lead": { x: 0, y: 0 }, "legal.title": { x: 9, y: 9 } });
    expect(css).toContain('.xp-page[data-pid="facts"] .xs-title');
    expect(css).toContain("translate:3mm -2mm");
    expect(css).not.toContain(".xs-lead");
    expect(css).not.toContain("9mm");
  });
});
