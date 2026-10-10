import type { ReactNode } from "react";
import type { ExposeModel, Fact } from "@/lib/expose/model";
import { pagesOf } from "@/lib/expose/design";
import { Photo } from "../Photo";

/** Running head and foot for self-composed studio pages. `light` = sits over a photo or dark surface. */
export function StudioChrome({
  model,
  pageNo,
  total,
  label,
  light,
  head = true,
}: {
  model: ExposeModel;
  pageNo: number;
  total: number;
  label?: string;
  light?: boolean;
  head?: boolean;
}) {
  const { tx, brand } = model;
  return (
    <div className="xs-chrome" data-light={light ? "true" : undefined}>
      {head ? (
        <div className="xp-head">
          <span>{brand.company || brand.name}</span>
          <span>{label}</span>
        </div>
      ) : null}
      <div className="xp-foot">
        <span>{model.title}</span>
        <span>{tx("misc.page_of", { n: pageNo, total })}</span>
      </div>
    </div>
  );
}

/** Photo from the exposé's pool; `offset` rotates so neighbouring pages do not repeat the same picture. */
export function pickPhoto(model: ExposeModel, offset: number): string | null {
  const n = model.photoUrls.length;
  if (n === 0) return null;
  if (n === 1) return model.photoUrls[0];
  return model.photoUrls[1 + (Math.abs(offset) % (n - 1))];
}

/** The three figures that deserve big numerals. */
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
    if (m && m[1].length < 260) return { lead: m[1], body: [m[2]] };
    return { lead: null, body: paragraphs };
  }
  return { lead: paragraphs[0], body: paragraphs.slice(1) };
}

export function composeOf(model: ExposeModel, hasPhoto: boolean): "hero" | "split" | "statement" {
  const c = model.design ? (pagesOf(model.design).compose ?? "classic") : "classic";
  const v: "hero" | "split" | "statement" = c === "classic" ? "statement" : c;
  return v === "hero" && !hasPhoto ? "statement" : v;
}

export function Figure({ src, className }: { src: string | null; className?: string }) {
  return (
    <div className={`xs-photo ${className ?? ""}`}>
      <Photo src={src} />
    </div>
  );
}

export function StatRow({ stats }: { stats: Fact[] }): ReactNode {
  if (stats.length === 0) return null;
  return (
    <div className="xs-stats">
      {stats.map((s) => (
        <div key={s.key} className="xs-stat">
          <b>{s.value}</b>
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}

export function FactList({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) return null;
  return (
    <dl className="xs-list xp-facts">
      {facts.map((f) => (
        <div key={f.key} className="xp-fact">
          <dt className="xp-fact-label">{f.label}</dt>
          <dd className="xp-fact-value" style={{ margin: 0 }}>
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
