import type { ExposeModel, Fact } from "@/lib/expose/model";
import type { DesignSpec } from "@/lib/types";

/** Photo from the exposé's pool; `offset` rotates so neighbouring pages do not repeat the same picture. */
export function pickPhoto(model: ExposeModel, offset: number): string | null {
  const n = model.photoUrls.length;
  if (n === 0) return null;
  if (n === 1) return model.photoUrls[0];
  return model.photoUrls[1 + (Math.abs(offset) % (n - 1))];
}

/** The figures that deserve big numerals (at most three), and the rest. */
export function pickStats(model: ExposeModel): { stats: Fact[]; rest: Fact[] } {
  const order = ["area_living", "rooms", "bedrooms", "year_built", "area_plot", "bathrooms"];
  const stats: Fact[] = [];
  for (const k of order) {
    const f = model.facts.find((x) => x.key === k);
    if (f && stats.length < 3) stats.push(f);
  }
  const used = new Set(stats.map((s) => s.key));
  return { stats, rest: model.facts.filter((f) => !used.has(f.key)) };
}

/** Lead + body split of a description. A single long paragraph is split after its first sentence. */
export function leadAndBody(text: string): { lead: string | null; body: string[] } {
  const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length === 0) return { lead: null, body: [] };
  if (paragraphs.length === 1) {
    const m = paragraphs[0].match(/^([^]+?[.!?])\s+([^]+)$/);
    if (m && m[1].length < 240) return { lead: m[1], body: [m[2]] };
    return { lead: null, body: paragraphs };
  }
  if (paragraphs[0].length < 240) return { lead: paragraphs[0], body: paragraphs.slice(1) };
  return { lead: null, body: paragraphs };
}

/** Chapter number ("01", "02", ...) of the first facts / description / features / gallery / location page. */
export function chapterNumber(model: ExposeModel, pageNo: number): string | null {
  const seen = new Set<string>();
  let n = 0;
  for (let i = 0; i < model.pages.length; i++) {
    const k = model.pages[i].kind;
    if (!["facts", "description", "features", "gallery", "floorplan", "location"].includes(k)) continue;
    if (seen.has(k)) continue;
    seen.add(k);
    n++;
    if (i === pageNo - 1) return String(n).padStart(2, "0");
  }
  return null;
}

/** Title-length class of the cover title (smaller type for longer titles). */
export function lengthClass(title: string): "s" | "m" | "l" | "xl" {
  const n = title.length;
  return n <= 26 ? "s" : n <= 46 ? "m" : n <= 74 ? "l" : "xl";
}

/** The overlay page family is a photo with panels on it: without any photo the page is type-led instead. */
export function noPhotoCompose<T extends string>(model: ExposeModel, compose: T): T | "statement" {
  return compose === "overlay" && model.photoUrls.length === 0 ? "statement" : compose;
}

/** The design as this page sees it: the document's, with the page's own page family / list style applied. */
export function pageDesign(model: ExposeModel, pageNo: number): DesignSpec {
  const d = model.design!;
  const layout = d.arrange?.layouts?.[model.pageIds[pageNo - 1] ?? ""];
  const kind = model.pages[pageNo - 1]?.kind;
  const base = noPhotoCompose(model, layout?.compose ?? d.pages.compose);
  if (!layout || (!layout.compose && !layout.style)) {
    return base === d.pages.compose ? d : { ...d, pages: { ...d.pages, compose: base } };
  }
  const pages = { ...d.pages, compose: base };
  if (layout.style) {
    if (kind === "facts" && (["list", "cards", "columns"] as string[]).includes(layout.style)) pages.facts = layout.style as typeof pages.facts;
    if (kind === "features" && (["list", "chips", "columns"] as string[]).includes(layout.style)) pages.features = layout.style as typeof pages.features;
  }
  return { ...d, pages };
}

/**
 * The reorderable blocks a page of this kind really has (keys match `data-b`), in their default order.
 * `compose` is the page family in effect: the photo is a block of the page only in the band (hero) and closing
 * (statement) families; the split family has its own photo column.
 */
export function blocksOf(model: ExposeModel, kind: string, text?: string, compose?: string): string[] {
  const photo = model.photoUrls.length > 0 && (compose === "hero" || compose === "statement");
  const withPhoto = (blocks: string[]) => (!photo ? blocks : compose === "hero" ? ["photo", ...blocks] : [...blocks, "photo"]);
  switch (kind) {
    case "facts": {
      const { stats, rest } = pickStats(model);
      return withPhoto([model.price ? "price" : "", stats.length ? "stats" : "", rest.length ? "facts" : ""].filter(Boolean));
    }
    case "description":
      return withPhoto([text && leadAndBody(text).lead ? "lead" : "", "body"].filter(Boolean));
    case "features":
      return withPhoto([model.features.length ? "features" : "", model.extra.length ? "details" : ""].filter(Boolean));
    case "location":
      return [model.location ? "map" : "", model.locationText ? "body" : "", model.locationGroups.length ? "groups" : ""].filter(Boolean);
    case "legal":
      return [model.energy ? "energy" : "", model.commission ? "commission" : "", model.legalNote ? "legal" : "", model.brand.imprint ? "imprint" : ""].filter(Boolean);
    default:
      return [];
  }
}
