import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Section, SectionHead } from "./Section";
import { siteConfig } from "@/lib/site-config";

const ROWS = ["time", "cost", "design", "location", "texts", "brand", "changes"] as const;
const OTHERS = ["diy", "agency"] as const;

/** Qualitative comparison. No invented prices or hours: those need researched real values. */
export function ComparisonTable() {
  const t = useTranslations("landing.compare");
  return (
    <Section id="compare" tone="subtle">
      <SectionHead title={t("title")} />
      {/* phones: four columns do not fit, so each criterion lists our answer and the two alternatives; names left, values flush right */}
      <dl className="divide-y divide-border rounded-xl bg-background px-4 shadow-sm md:hidden">
        {ROWS.map((r) => (
          <div key={r} className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-0.5 py-3">
            <dt className="text-[15px] font-medium">{t(`rows.${r}.label`)}</dt>
            <dd className="text-right text-[15px] font-medium">
              <span className="sr-only">{siteConfig.name}: </span>
              {/* the check mark never ends up alone on a line */}
              <span className="whitespace-nowrap">
                <Check className="mr-1.5 inline size-4 -translate-y-px text-ziegel-500" aria-hidden="true" />
                {t(`rows.${r}.us`).split(" ")[0]}
              </span>{" "}
              {t(`rows.${r}.us`).split(" ").slice(1).join(" ")}
            </dd>
            {OTHERS.map((c) => (
              <Fragment key={c}>
                <dd className="text-[13px] leading-snug text-neutral-500">{t(c)}</dd>
                <dd className="text-right text-[13px] leading-snug text-neutral-700">{t(`rows.${r}.${c}`)}</dd>
              </Fragment>
            ))}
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
