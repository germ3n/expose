import type { DesignSpec, ElementStyle, PageLayout } from "../types";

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

/** Pages that always stay in the brochure (the cover, the contact page and the legal notes). */
const ALWAYS_SHOWN = new Set(["cover", "contact", "legal"]);

export function canHide(kind: string): boolean {
  return !ALWAYS_SHOWN.has(kind);
}

/** Drop the pages the user hid (never the always-shown ones). Items and ids stay parallel. */
export function withoutHidden<T extends { kind: string }>(items: T[], ids: string[], hidden: string[] | undefined) {
  if (!hidden || hidden.length === 0) return { items, ids };
  const keep = ids.map((id, i) => !hidden.includes(id) || !canHide(items[i].kind));
  return { items: items.filter((_, i) => keep[i]), ids: ids.filter((_, i) => keep[i]) };
}

/** CSS `order` for the blocks of one page, so they stack in the chosen sequence (the title stays first). */
export function orderCss(pageId: string, order: string[] | undefined): string {
  if (!order || order.length === 0) return "";
  return order
    .filter((b) => /^[a-z0-9]{2,14}$/.test(b))
    .map((b, i) => `.x2-page[data-pid="${pageId}"] [data-b="${b}"]{order:${i + 1}}`)
    .join("\n");
}

const COMPOSES = ["hero", "split", "statement", "overlay"] as const;
const STYLES: Record<string, readonly string[]> = {
  facts: ["list", "cards", "columns"],
  features: ["list", "chips", "columns"],
  gallery: ["grid", "mosaic", "strip"],
};
const PHOTO_PAGES = new Set(["facts", "description", "features"]);

/** Which page families a page may use: all in a split or overlay document, otherwise hero/statement (the title size stays right). */
export function allowedComposes(docCompose: string): readonly string[] {
  // split and overlay documents have the smaller page titles, so every family fits them
  // "overlay" (angled panels) is retired: only a document that already uses it may keep choosing it
  if (docCompose === "overlay") return COMPOSES;
  return docCompose === "split" ? COMPOSES.filter((c) => c !== "overlay") : ["hero", "statement"];
}

/**
 * A different arrangement for one page that still belongs to the document: another page family (within what the
 * document's title sizing allows), another list style from the design's own vocabulary and another block order.
 * Never returns the current arrangement.
 */
export function suggestLayout(
  kind: string,
  docCompose: string,
  blocks: string[],
  current: PageLayout | undefined,
  rand: () => number = Math.random,
): PageLayout {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const shuffle = <T,>(list: T[]) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const same = (a: PageLayout, b: PageLayout | undefined) =>
    (a.compose ?? null) === (b?.compose ?? null) &&
    (a.style ?? null) === (b?.style ?? null) &&
    JSON.stringify(a.order ?? []) === JSON.stringify(b?.order ?? []);
  for (let tries = 0; tries < 24; tries++) {
    const next: PageLayout = {
      compose: PHOTO_PAGES.has(kind) ? (pick(allowedComposes(docCompose)) as PageLayout["compose"]) : null,
      style: STYLES[kind] ? (pick(STYLES[kind]) as PageLayout["style"]) : null,
      order: blocks.length > 1 ? shuffle(blocks) : [],
    };
    if (!same(next, current)) return next;
  }
  return { compose: null, style: null, order: [] };
}

/** Blocks that are pictures: they have no text or box properties to edit. */
const PICTURE_BLOCKS = new Set(["photo", "gallery", "map", "plan", "mark", "person"]);
/** Blocks made of items (chips, cards, figures) that can carry a background and a corner radius. */
const BOX_BLOCKS = new Set(["features", "facts", "extras", "details", "stats", "groups"]);
const BOX_ITEMS = ":is(li, .x2-fact, .x2-stat, .x2-group, .x2-c-facts > div)";

/** Which properties make sense for a block: none for pictures, text for everything else, boxes for item lists. */
export function editableKind(block: string): "none" | "text" | "boxes" {
  if (PICTURE_BLOCKS.has(block)) return "none";
  return BOX_BLOCKS.has(block) ? "boxes" : "text";
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** CSS for the hand-set properties of the elements of one page; scoped by `data-pid` like the offsets. */
export function styleCss(pageId: string, styles: Record<string, ElementStyle> | undefined): string {
  if (!styles) return "";
  const rules: string[] = [];
  for (const [key, st] of Object.entries(styles)) {
    const [pid, block] = key.split(".");
    if (pid !== pageId || !block || !/^[a-z0-9]{2,14}$/.test(block) || !st) continue;
    const el = `.x2-page[data-pid="${pageId}"] [data-b="${block}"]`;
    const all = `${el},${el} *`;
    if (typeof st.size === "number" && st.size >= 0.6 && st.size <= 1.8 && st.size !== 1) rules.push(`${el}{zoom:${st.size}}`);
    if (typeof st.weight === "number" && st.weight >= 300 && st.weight <= 800) rules.push(`${all}{font-weight:${st.weight} !important}`);
    if (st.color && HEX.test(st.color)) rules.push(`${all}{color:${st.color} !important}`);
    if (st.align === "left" || st.align === "center" || st.align === "right") rules.push(`${el}{text-align:${st.align} !important}`);
    if (st.case === "none" || st.case === "upper") rules.push(`${all}{text-transform:${st.case === "upper" ? "uppercase" : "none"} !important}`);
    if (editableKind(block) === "boxes") {
      const items = `${el} ${BOX_ITEMS}`;
      if (st.bg && HEX.test(st.bg)) rules.push(`${items}{background:${st.bg} !important}`);
      if (typeof st.radius === "number" && st.radius >= 0 && st.radius <= 8) rules.push(`${items}{border-radius:${st.radius}mm !important}`);
    }
  }
  return rules.join("\n");
}
