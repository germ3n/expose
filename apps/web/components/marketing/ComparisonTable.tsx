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
      {/* phones: one block per criterion, our answer first; four columns do not fit the screen */}
      <dl className="divide-y divide-border rounded-xl bg-background shadow-sm md:hidden">
        {ROWS.map((r) => (
          <div key={r} className="flex flex-col gap-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <dt className="text-[15px] font-medium">{t(`rows.${r}.label`)}</dt>
              <dd className="inline-flex items-center gap-1.5 rounded-full bg-emph py-1 pr-3 pl-2 text-[13px] text-emph-foreground">
                <Check className="size-3.5 shrink-0 text-ziegel-500" aria-hidden="true" />
                <span className="sr-only">{siteConfig.name}: </span>
                {t(`rows.${r}.us`)}
              </dd>
            </div>
            <dd className="grid grid-cols-2 gap-3 text-[13px] text-neutral-600">
              {(["diy", "agency"] as const).map((c) => (
                <span key={c} className="flex flex-col">
                  <span className="font-mono text-[10px] tracking-wider text-neutral-500 uppercase">{t(c)}</span>
                  {t(`rows.${r}.${c}`)}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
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
