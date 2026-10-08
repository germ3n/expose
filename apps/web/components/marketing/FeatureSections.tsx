import { useTranslations } from "next-intl";
import { Check, FileText } from "lucide-react";
import { SamplePage } from "@/components/expose/SamplePage";
import { DEMO_LOCATION } from "@/lib/demo/sample";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { FONT_PAIRS } from "@/lib/expose/font-pairs";
import { PALETTE_PRESETS } from "@/lib/expose/palette";
import { Section, SectionHead } from "./Section";

function Cell({ id, title, headline, text, className, children }: { id: string; title: string; headline: string; text: string; className?: string; children: React.ReactNode }) {
  return (
    <article id={id} className={`flex flex-col gap-4 overflow-hidden rounded-xl bg-neutral-50 p-7 ${className ?? ""}`}>
      <span className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{title}</span>
      <h3 className="text-[22px] leading-tight tracking-[-0.02em]">{headline}</h3>
      <p className="max-w-[46ch] text-[15px] text-neutral-600">{text}</p>
      <div className="mt-auto pt-3">{children}</div>
    </article>
  );
}

/** Six feature blocks with small product visuals (no screenshots, the real template and tokens). */
export function FeatureSections() {
  const t = useTranslations("landing.features");
  const tc = useTranslations("landing.features.demo");
  const fields = ["f1", "f2", "f3", "f4"] as const;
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
              {fields.map((f, i) => (
                <div key={f}>
                  <div className="mb-1 text-xs font-medium">{tc(`${f}.k`)}</div>
                  <div className={`flex h-9 items-center rounded-lg border px-2.5 text-sm ${i === 3 ? "border-status-warning bg-status-warning-bg/50 text-neutral-400" : "border-border shadow-[0_0_0_3px_var(--color-info-bg)]"}`}>
                    {i === 3 ? tc("missing") : tc(`${f}.v`)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Cell>
        <Cell id="f-location" title={t("location.title")} headline={t("location.headline")} text={t("location.text")} className="lg:col-span-3">
          <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
            <div className="relative aspect-[16/11] overflow-hidden rounded-lg bg-sand-100 shadow-sm">
              {DEMO_LOCATION.categories.flatMap((c, ci) =>
                c.items.map((it, ii) => (
                  <span
                    key={`${ci}-${ii}`}
                    className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-background shadow-sm"
                    style={{
                      background: CATEGORY_COLOR_VAR[c.key],
                      left: `${50 + ((it.lng ?? 0) - DEMO_LOCATION.lng) * 6000}%`,
                      top: `${50 - ((it.lat ?? 0) - DEMO_LOCATION.lat) * 9000}%`,
                    }}
                  />
                )),
              )}
              <span className="absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-background bg-neutral-950 shadow-md" />
            </div>
            <ul className="flex flex-col text-sm">
              {(["l1", "l2", "l3", "l4"] as const).map((k, i) => (
                <li key={k} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR_VAR[(["transit", "shopping", "education", "nature"] as const)[i]] }} />
                    {tc(`${k}.k`)}
                  </span>
                  <span className="font-mono text-xs text-neutral-500">{tc(`${k}.v`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Cell>
        <Cell id="f-texts" title={t("texts.title")} headline={t("texts.headline")} text={t("texts.text")} className="lg:col-span-3">
          <div className="rounded-lg bg-background p-4 text-[15px] leading-relaxed text-neutral-800 shadow-sm">
            {tc("sampleText")}
            <span className="ml-0.5 inline-block h-[1.1em] w-0.5 translate-y-0.5 animate-pulse bg-ziegel-500" aria-hidden="true" />
          </div>
        </Cell>
        <Cell id="f-brand" title={t("brand.title")} headline={t("brand.headline")} text={t("brand.text")} className="lg:col-span-3">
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
        <Cell id="f-live" title={t("live.title")} headline={t("live.headline")} text={t("live.text")} className="lg:col-span-3">
          <div className="grid max-w-xs grid-cols-2 gap-3">
            <SamplePage layout="minimal" kind="cover" />
            <SamplePage layout="minimal" kind="facts" />
          </div>
        </Cell>
        <Cell id="f-law" title={t("law.title")} headline={t("law.headline")} text={t("law.text")} className="lg:col-span-3">
          <div className="flex flex-col gap-2">
            {(["c1", "c2", "c3"] as const).map((k, i) => (
              <div key={k} className="flex items-center gap-3 rounded-lg bg-background p-3 text-sm shadow-sm">
                <span className="grid size-5 place-items-center rounded-full bg-neutral-950 text-neutral-0">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                {tc(`${k}`)}
                <span className={`ml-auto rounded-full px-2 py-0.5 font-mono text-[11px] ${i === 2 ? "bg-status-warning-bg text-status-warning" : "bg-status-success-bg text-status-success"}`}>
                  {i === 2 ? tc("open") : tc("ok")}
                </span>
              </div>
            ))}
          </div>
        </Cell>
      </div>
    </Section>
  );
}
