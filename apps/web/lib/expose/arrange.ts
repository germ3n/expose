import type { DesignSpec } from "../types";

/** Text blocks of a generated page that can be moved by hand. Keys are stored in `design.arrange.offsets`. */
export const BLOCKS = {
  title: ".xs-title, .xp-section-title",
  lead: ".xs-lead",
  body: ".xs-body",
  price: ".xs .xp-price",
  stats: ".xs-stats",
  list: ".xs-list, .xs-feature-list",
  quote: ".xs-quote p, .xs-statement blockquote",
  place: ".xs-place",
} as const;

export type BlockKey = keyof typeof BLOCKS;

export const BLOCK_KEYS = Object.keys(BLOCKS) as BlockKey[];

/** Every movable element, for the editing affordance. */
export const ALL_BLOCKS_SELECTOR = BLOCK_KEYS.map((k) => BLOCKS[k]).join(", ");

/** Which block (if any) an element belongs to. */
export function blockOf(el: Element): { key: BlockKey; el: Element } | null {
  for (const key of BLOCK_KEYS) {
    const hit = el.closest(BLOCKS[key]);
    if (hit) return { key, el: hit };
  }
  return null;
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
  const idx = ids.map((id, i) => i);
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
  for (const key of BLOCK_KEYS) {
    const o = offsets[`${pageId}.${key}`];
    if (!o || (!o.x && !o.y)) continue;
    const sel = BLOCKS[key]
      .split(",")
      .map((s) => `.xp-page[data-pid="${pageId}"] ${s.trim()}`)
      .join(", ");
    rules.push(`${sel}{translate:${o.x}mm ${o.y}mm;position:relative;z-index:3}`);
  }
  return rules.join("\n");
}
