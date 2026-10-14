import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { KitPages } from "@/components/kit/KitPages";
import { SAMPLE_KIT } from "@/lib/kit/sample";
import { Section, SectionHead } from "./Section";

const POINTS = ["letter", "plan", "outreach", "facts"] as const;

/** The application kit add-on: what it makes from a CV and a job ad, with the three sample pages. */
export function KitSection() {
  const t = useTranslations("landing.kit");
  return (
    <Section id="kit">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ul className="flex flex-col gap-5">
          {POINTS.map((p) => (
            <li key={p} className="flex gap-3">
              <Check className="mt-1 size-4 shrink-0 text-ziegel-600" aria-hidden="true" />
              <div>
                <p className="font-medium">{t(`points.${p}.title`)}</p>
                <p className="text-sm text-muted-foreground">{t(`points.${p}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-3 gap-3">
          <KitPages kit={SAMPLE_KIT} language="en" pages={["letter"]} />
          <KitPages kit={SAMPLE_KIT} language="en" pages={["plan"]} />
          <KitPages kit={SAMPLE_KIT} language="en" pages={["outreach"]} />
        </div>
      </div>
      <p className="text-sm text-neutral-500">{t("sampleNote")}</p>
    </Section>
  );
}
