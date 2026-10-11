import type { ExposeModel, Fact } from "@/lib/expose/model";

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
