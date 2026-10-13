import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Section, SectionHead } from "./Section";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const ROWS = ["time", "cost", "design", "location", "texts", "brand", "changes"] as const;
const COLUMNS = ["us", "diy", "agency"] as const;

/** Qualitative comparison. No invented prices or hours: those need researched real values. */
export function ComparisonTable() {
  const t = useTranslations("landing.compare");
  return (
    <Section id="compare" tone="subtle">
      <SectionHead title={t("title")} />
      {/* phones: four columns do not fit, so each option is a card listing all criteria, ours first */}
      <div className="flex flex-col gap-3 md:hidden">
        {COLUMNS.map((c) => (
          <section
            key={c}
            aria-label={c === "us" ? siteConfig.name : t(c)}
            className={cn("rounded-xl px-4 py-3.5 shadow-sm", c === "us" ? "band bg-emph text-emph-foreground dark:ring-1 dark:ring-ziegel-500/60" : "bg-background")}
          >
            <h3 className={cn("mb-1.5 font-mono text-[11px] font-medium tracking-wider uppercase", c === "us" ? "text-emph-foreground/70" : "text-neutral-500")}>
              {c === "us" ? siteConfig.name : t(c)}
            </h3>
            <dl className={cn("divide-y text-sm", c === "us" ? "divide-emph-foreground/15" : "divide-border")}>
              {ROWS.map((r) => (
                <div key={r} className="flex items-baseline justify-between gap-4 py-1.5">
                  <dt className={c === "us" ? "text-emph-foreground/70" : "text-neutral-600"}>{t(`rows.${r}.label`)}</dt>
                  <dd className="text-right font-medium">
                    {c === "us" ? <Check className="mr-1.5 inline size-3.5 -translate-y-px text-ziegel-500" aria-hidden="true" /> : null}
                    {t(`rows.${r}.${c}`)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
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
