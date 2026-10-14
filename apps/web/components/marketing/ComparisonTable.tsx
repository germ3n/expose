import { useTranslations } from "next-intl";
import { Check, Minus, X } from "lucide-react";
import { Section, SectionHead } from "./Section";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const ROWS = ["time", "cost", "plan", "budget", "seating", "location", "inquiries", "design"] as const;
/** The usual ways to plan an event on paper: spreadsheets and notes, or a bought planner template. */
const OTHERS = ["diy", "template"] as const;

// Phone view only: each alternative's wording reduced to a symbol. "no" = you do it by hand,
// "partly" = possible with effort, waiting or extra cost. Keep in step with the texts in messages/*.json.
type Rating = "yes" | "partly" | "no";
const RATINGS: Record<(typeof ROWS)[number], Record<(typeof OTHERS)[number], Rating>> = {
  time: { diy: "no", template: "partly" },
  cost: { diy: "partly", template: "partly" },
  plan: { diy: "no", template: "partly" },
  budget: { diy: "partly", template: "partly" },
  seating: { diy: "no", template: "partly" },
  location: { diy: "no", template: "no" },
  inquiries: { diy: "no", template: "no" },
  design: { diy: "partly", template: "partly" },
};
const RATING_ICON = { yes: Check, partly: Minus, no: X } as const;

/** Qualitative comparison. No invented prices or hours: those need researched real values. */
export function ComparisonTable() {
  const t = useTranslations("landing.compare");
  return (
    <Section id="compare" tone="subtle">
      <SectionHead title={t("title")} />
      {/* phones: the same table with a symbol per cell, so four columns fit; the wording stays available to screen readers */}
      <div className="overflow-hidden rounded-xl bg-background shadow-sm md:hidden">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <thead>
            <tr className="align-bottom font-mono text-[9px] leading-tight tracking-wide text-neutral-500 uppercase">
              <th scope="col" className="p-3"><span className="sr-only">{t("criterion")}</span></th>
              <th scope="col" className="w-[17%] px-1 py-3 text-center font-medium">{t("diy")}</th>
              <th scope="col" className="w-[20%] px-1 py-3 text-center font-medium">{t("template")}</th>
              <th scope="col" className="w-[25%] bg-emph px-1 py-3 text-center font-medium break-words text-emph-foreground">{siteConfig.name}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r} className="border-t border-border">
                <th scope="row" className="px-3 py-2.5 leading-snug font-medium">{t(`rows.${r}.label`)}</th>
                {OTHERS.map((c) => {
                  const Icon = RATING_ICON[RATINGS[r][c]];
                  return (
                    <td key={c} className="px-1 py-2.5 text-center" title={t(`rows.${r}.${c}`)}>
                      <Icon className={cn("mx-auto size-4", RATINGS[r][c] === "yes" ? "text-neutral-800" : "text-neutral-400")} aria-hidden="true" />
                      <span className="sr-only">{t(`rows.${r}.${c}`)}</span>
                    </td>
                  );
                })}
                <td className="bg-emph px-1 py-2.5 text-center" title={t(`rows.${r}.us`)}>
                  <Check className="mx-auto size-4 text-ziegel-500" aria-hidden="true" />
                  <span className="sr-only">{t(`rows.${r}.us`)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="hidden overflow-x-auto rounded-xl shadow-sm md:block">
        <table className="w-full min-w-[640px] border-collapse bg-background text-left text-[15px]">
          <thead>
            <tr className="font-mono text-xs tracking-wider text-neutral-500 uppercase">
              <th scope="col" className="p-4"><span className="sr-only">{t("criterion")}</span></th>
              <th scope="col" className="p-4 font-medium">{t("diy")}</th>
              <th scope="col" className="p-4 font-medium">{t("template")}</th>
              <th scope="col" className="bg-emph p-4 font-medium text-emph-foreground">{siteConfig.name}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r} className="border-t border-border">
                <th scope="row" className="p-4 font-medium">{t(`rows.${r}.label`)}</th>
                <td className="p-4 text-neutral-600">{t(`rows.${r}.diy`)}</td>
                <td className="p-4 text-neutral-600">{t(`rows.${r}.template`)}</td>
                <td className="bg-emph p-4 text-emph-foreground">
                  <span className="inline-flex items-center gap-2">
                    <Check className="size-4 text-ziegel-500" aria-hidden="true" />
                    {t(`rows.${r}.us`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
