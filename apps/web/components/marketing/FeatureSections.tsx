import { useTranslations } from "next-intl";
import { FileText, MapPin } from "lucide-react";
import { SamplePage } from "@/components/expose/SamplePage";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { RevealArticle, RevealItem } from "@/components/common/Reveal";
import { LocationDots } from "./LocationDots";
import { FONT_PAIRS } from "@/lib/expose/font-pairs";
import { PALETTE_PRESETS } from "@/lib/expose/palette";
import { Section, SectionHead } from "./Section";
import { demoDesign } from "./demo-design";

/** Category of each demo row in the stay cell (its dot colour). */
const NEARBY = [
  ["l1", "sights"],
  ["l2", "cafes"],
  ["l3", "pharmacy"],
  ["l4", "transit"],
] as const;

/** The three pages the AI plan fills: day plans, places with map links, budget donut. */
const PLAN_PAGES = ["day", "places", "budget"] as const;

/** Demo places of the map-links cell, as in the sample guide. */
const MAP_PLACES = ["m1", "m2", "m3"] as const;

function Cell({ id, title, headline, text, className, children }: { id: string; title: string; headline: string; text: string; className?: string; children: React.ReactNode }) {
  return (
    <RevealArticle id={id} className={`flex flex-col gap-4 overflow-hidden rounded-xl bg-neutral-50 p-7 ${className ?? ""}`}>
      <span className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{title}</span>
      <h3 className="text-[22px] leading-tight tracking-[-0.02em]">{headline}</h3>
      <p className="max-w-[46ch] text-[15px] text-neutral-600">{text}</p>
      <div className="mt-auto pt-3">{children}</div>
    </RevealArticle>
  );
}

/** Six feature blocks with small product visuals (no screenshots: the real guide pages and tokens). */
export function FeatureSections() {
  const t = useTranslations("landing.features");
  const tc = useTranslations("landing.features.demo");
  // three imported values (marked like in the wizard) and one the PDF did not contain
  const fields = ["f1", "f2", "f3"] as const;
  return (
    <Section id="features">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} />
      <div className="grid gap-4 lg:grid-cols-6">
        <Cell id="f-read" title={t("read.title")} headline={t("read.headline")} text={t("read.text")} className="lg:col-span-3">
          <div className="flex flex-col gap-3 rounded-lg bg-background p-4 shadow-sm">
            <div className="flex items-center gap-3 rounded-md bg-neutral-50 p-3 text-sm">
              <FileText className="size-4 text-neutral-500" aria-hidden="true" />
              {tc("pdf")}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {fields.map((f) => (
                <div key={f}>
                  <div className="mb-1 text-xs font-medium">{tc(`${f}.k`)}</div>
                  <div className="flex h-9 items-center rounded-lg border border-border px-2.5 text-sm shadow-[0_0_0_3px_var(--color-info-bg)]">{tc(`${f}.v`)}</div>
                </div>
              ))}
              <div>
                <div className="mb-1 text-xs font-medium">{tc("f4.k")}</div>
                <div className="flex h-9 items-center rounded-lg border border-status-warning bg-status-warning-bg/50 px-2.5 text-sm text-neutral-400">{tc("missing")}</div>
              </div>
            </div>
          </div>
        </Cell>
        <Cell id="f-location" title={t("location.title")} headline={t("location.headline")} text={t("location.text")} className="lg:col-span-3">
          <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
            <LocationDots />
            <ul className="flex flex-col text-sm">
              {NEARBY.map(([k, cat], i) => (
                <RevealItem key={k} index={i + 1} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR_VAR[cat] }} />
                    {tc(`${k}.k`)}
                  </span>
                  <span className="font-mono text-xs text-neutral-500">{tc(`${k}.v`)}</span>
                </RevealItem>
              ))}
            </ul>
          </div>
        </Cell>
        <Cell id="f-plan" title={t("plan.title")} headline={t("plan.headline")} text={t("plan.text")} className="lg:col-span-6">
          <div className="grid max-w-3xl grid-cols-3 gap-3 sm:gap-5">
            {PLAN_PAGES.map((p) => (
              <SamplePage key={p} layout="elegant" kind={p} design={demoDesign("gallery")} />
            ))}
          </div>
        </Cell>
        <Cell id="f-phrases" title={t("phrases.title")} headline={t("phrases.headline")} text={t("phrases.text")} className="lg:col-span-2">
          <div className="max-w-[220px]">
            <SamplePage layout="elegant" kind="phrases" design={demoDesign("heritage")} />
          </div>
        </Cell>
        <Cell id="f-maps" title={t("maps.title")} headline={t("maps.headline")} text={t("maps.text")} className="lg:col-span-2">
          <ul className="flex flex-col rounded-lg bg-background p-4 text-sm shadow-sm">
            {MAP_PLACES.map((k, i) => (
              <RevealItem key={k} index={i + 1} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium underline decoration-ziegel-500 underline-offset-2">{tc(`${k}.k`)}</span>
                  <span className="font-mono text-xs text-neutral-500">{tc(`${k}.v`)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs text-neutral-500">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {tc("mapsLink")}
                </span>
              </RevealItem>
            ))}
          </ul>
        </Cell>
        <Cell id="f-brand" title={t("brand.title")} headline={t("brand.headline")} text={t("brand.text")} className="lg:col-span-2">
          <div className="flex flex-col gap-3">
            <div className="flex h-10 overflow-hidden rounded-lg shadow-sm" aria-hidden="true">
              {Object.values(PALETTE_PRESETS[1].palette).map((c, i) => (
                <span key={i} className="flex-1" style={{ background: c }} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {FONT_PAIRS.slice(0, 4).map((p) => (
                <span key={p.id} className="rounded-full bg-background px-3 py-1 text-sm shadow-sm" style={{ fontFamily: `var(${p.headingVar}), serif` }}>
                  {p.heading}
                </span>
              ))}
            </div>
          </div>
        </Cell>
      </div>
    </Section>
  );
}
