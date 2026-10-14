"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SHOWCASE_DESIGNS } from "@/lib/demo/showcase-designs";
import { SHOWCASE_PAGES } from "@/lib/demo/examples";
import { ExamplePage } from "./ExamplePage";
import { StartCta } from "./StartCta";
import { Section, SectionHead } from "./Section";
import { cn } from "@/lib/utils";

/**
 * Design showcase with tabs: the six designs, each shown with three pages of a real brochure made in it
 * (public/examples/showcase-<id>). The CTA starts a draft with exactly this design.
 */
export function StyleShowcase() {
  const t = useTranslations("landing.styles");
  const td = useTranslations("showcase");
  const [id, setId] = useState(SHOWCASE_DESIGNS[0].id);
  const current = SHOWCASE_DESIGNS.find((s) => s.id === id) ?? SHOWCASE_DESIGNS[0];
  return (
    <Section id="styles" tone="dark">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} inverse />
      <div role="tablist" aria-label={t("title")} className="mb-8 grid grid-cols-3 gap-1 rounded-2xl bg-emph-foreground/10 p-1 sm:mb-10 sm:flex sm:w-max sm:max-w-full sm:flex-wrap sm:gap-1.5 sm:rounded-full">
        {SHOWCASE_DESIGNS.map((s) => (
          <button
            key={s.id}
            role="tab"
            id={`style-tab-${s.id}`}
            aria-selected={id === s.id}
            aria-controls="style-panel"
            onClick={() => setId(s.id)}
            className={cn(
              "h-9 rounded-xl px-2 text-sm font-medium outline-none sm:rounded-full sm:px-4 transition-colors focus-visible:ring-3 focus-visible:ring-ring/60",
              id === s.id ? "bg-emph-foreground text-emph" : "text-emph-foreground/70 hover:text-emph-foreground",
            )}
          >
            {td(`${s.id}.name`)}
          </button>
        ))}
      </div>
      <div id="style-panel" role="tabpanel" aria-labelledby={`style-tab-${id}`} className="grid items-center gap-7 sm:gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div className="flex flex-col gap-3 sm:gap-5">
          <h3 className="text-2xl sm:text-3xl tracking-[-0.02em]">{td(`${current.id}.name`)}</h3>
          <p className="max-w-[44ch] text-emph-foreground/70">{td(`${current.id}.text`)}</p>
          <p className="text-sm text-neutral-400">{t("sampleNote")}</p>
          <div className="grid sm:block">
            <StartCta label={t("cta")} design={current.id} variant="secondary" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:gap-5">
          {SHOWCASE_PAGES[current.id].map((p) => (
            <ExamplePage key={`${current.id}-${p}`} page={{ slug: `showcase-${current.id}`, page: p }} />
          ))}
        </div>
      </div>
    </Section>
  );
}
