"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LAYOUT_STYLES, type LayoutStyle } from "@/lib/types";
import { SamplePage } from "@/components/expose/SamplePage";
import { StartCta } from "./StartCta";
import { Section, SectionHead } from "./Section";
import { cn } from "@/lib/utils";

/** Style gallery with tabs: cover, inner page and location page per style, CTA preselects the style. */
export function StyleShowcase() {
  const t = useTranslations("landing.styles");
  const td = useTranslations("wizard.design.layouts");
  const [style, setStyle] = useState<LayoutStyle>("elegant");
  return (
    <Section id="styles" tone="dark">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} inverse />
      <div role="tablist" aria-label={t("title")} className="mb-10 flex w-max max-w-full flex-wrap gap-1.5 rounded-full bg-neutral-0/10 p-1">
        {LAYOUT_STYLES.map((s) => (
          <button
            key={s}
            role="tab"
            id={`style-tab-${s}`}
            aria-selected={style === s}
            aria-controls="style-panel"
            onClick={() => setStyle(s)}
            className={cn(
              "h-9 rounded-full px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/60",
              style === s ? "bg-neutral-0 text-neutral-950" : "text-neutral-0/70 hover:text-neutral-0",
            )}
          >
            {td(`${s}.name`)}
          </button>
        ))}
      </div>
      <div id="style-panel" role="tabpanel" aria-labelledby={`style-tab-${style}`} className="grid items-center gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div className="flex flex-col gap-5">
          <h3 className="text-3xl tracking-[-0.02em]">{td(`${style}.name`)}</h3>
          <p className="max-w-[44ch] text-neutral-0/70">{td(`${style}.text`)}</p>
          <p className="text-sm text-neutral-400">{t("sampleNote")}</p>
          <div>
            <StartCta label={t("cta")} style={style} variant="secondary" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:gap-5">
          <SamplePage key={`${style}-c`} layout={style} kind="cover" />
          <SamplePage key={`${style}-f`} layout={style} kind="facts" />
          <SamplePage key={`${style}-l`} layout={style} kind="location" />
        </div>
      </div>
    </Section>
  );
}
