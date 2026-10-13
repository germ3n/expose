import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Section, SectionHead } from "./Section";
import { siteConfig } from "@/lib/site-config";

const ROWS = ["time", "cost", "design", "location", "texts", "brand", "changes"] as const;

/** Qualitative comparison. No invented prices or hours: those need researched real values. */
export function ComparisonTable() {
  const t = useTranslations("landing.compare");
  return (
    <Section id="compare" tone="subtle">
      <SectionHead title={t("title")} />
      {/* phones: same three columns as the table, with the criterion as a line above the two alternatives */}
      <div className="overflow-hidden rounded-xl bg-background text-[13px] shadow-sm md:hidden" role="table" aria-label={t("title")}>
        <div role="row" className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] font-mono text-[10px] leading-tight tracking-wider text-neutral-500 uppercase">
          <span role="columnheader" className="p-3 pr-1.5">{t("diy")}</span>
          <span role="columnheader" className="p-3 px-1.5">{t("agency")}</span>
          <span role="columnheader" className="bg-emph p-3 text-emph-foreground">{siteConfig.name}</span>
        </div>
        {ROWS.map((r) => (
          <div key={r} role="row" className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] border-t border-border">
            <span role="rowheader" className="col-span-2 px-3 pt-2.5 text-sm font-medium">{t(`rows.${r}.label`)}</span>
            <span role="cell" className="row-span-2 flex items-center gap-1.5 bg-emph p-3 leading-snug text-emph-foreground">
              <Check className="size-3.5 shrink-0 text-ziegel-500" aria-hidden="true" />
              {t(`rows.${r}.us`)}
            </span>
            <span role="cell" className="px-3 pt-0.5 pr-1.5 pb-2.5 leading-snug break-words hyphens-auto text-neutral-600">{t(`rows.${r}.diy`)}</span>
            <span role="cell" className="px-1.5 pt-0.5 pb-2.5 leading-snug break-words hyphens-auto text-neutral-600">{t(`rows.${r}.agency`)}</span>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-xl shadow-sm md:block">
        <table className="w-full min-w-[640px] border-collapse bg-background text-left text-[15px]">
          <thead>
            <tr className="font-mono text-xs tracking-wider text-neutral-500 uppercase">
              <th scope="col" className="p-4"><span className="sr-only">{t("criterion")}</span></th>
              <th scope="col" className="p-4 font-medium">{t("diy")}</th>
              <th scope="col" className="p-4 font-medium">{t("agency")}</th>
              <th scope="col" className="bg-emph p-4 font-medium text-emph-foreground">{siteConfig.name}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r} className="border-t border-border">
                <th scope="row" className="p-4 font-medium">{t(`rows.${r}.label`)}</th>
                <td className="p-4 text-neutral-600">{t(`rows.${r}.diy`)}</td>
                <td className="p-4 text-neutral-600">{t(`rows.${r}.agency`)}</td>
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
