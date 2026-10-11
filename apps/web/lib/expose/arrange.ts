import type { DesignSpec } from "../types";

/** Every block of a generated page that can be moved by hand is marked `data-b="<key>"`. */
export const BLOCK_ATTR = "data-b";
export const ALL_BLOCKS_SELECTOR = "[data-b]";

/** The movable block an element belongs to (innermost `data-b`), with its key. */
export function blockOf(el: Element): { key: string; el: HTMLElement } | null {
  const hit = el.closest<HTMLElement>(ALL_BLOCKS_SELECTOR);
  const key = hit?.dataset.b;
  return hit && key ? { key, el: hit } : null;
}

export type Offsets = NonNullable<DesignSpec["arrange"]>["offsets"];

/** Stable ids of the pages: the kind, with -2, -3 ... for repeated kinds (photo, gallery, description parts). */
export function pageIdsOf(kinds: string[]): string[] {
  const seen = new Map<string, number>();
  return kinds.map((k) => {
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return n === 1 ? k : `${k}-${n}`;
  });
}

/**
 * Apply a saved page order. The cover stays first and the contact page last; pages the order does not know yet
 * (e.g. a photo added later) keep their place after the known ones.
 */
export function orderPages<T>(items: T[], ids: string[], order: string[] | undefined): { items: T[]; ids: string[] } {
  if (!order || order.length === 0) return { items, ids };
  const idx = ids.map((_, i) => i);
  const fixedFirst = ids[0] === "cover" ? [0] : [];
  const fixedLast = ids[ids.length - 1] === "contact" ? [ids.length - 1] : [];
  const middle = idx.filter((i) => !fixedFirst.includes(i) && !fixedLast.includes(i));
  const rank = (i: number) => {
    const r = order.indexOf(ids[i]);
    return r === -1 ? Number.MAX_SAFE_INTEGER : r;
  };
  const sorted = [...middle].sort((a, b) => rank(a) - rank(b) || a - b);
  const next = [...fixedFirst, ...sorted, ...fixedLast];
  return { items: next.map((i) => items[i]), ids: next.map((i) => ids[i]) };
}

/** CSS that moves the blocks of one page; scoped by `data-pid`, so it works in the preview and in the PDF. */
export function offsetCss(pageId: string, offsets: Offsets | undefined): string {
  if (!offsets) return "";
  const rules: string[] = [];
  for (const [key, o] of Object.entries(offsets)) {
    const [pid, block] = key.split(".");
    if (pid !== pageId || !block || !/^[a-z0-9]{2,14}$/.test(block) || (!o.x && !o.y)) continue;
    rules.push(`.x2-page[data-pid="${pageId}"] [data-b="${block}"]{translate:${o.x}mm ${o.y}mm}`);
  }
  return rules.join("\n");
}
