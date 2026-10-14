import { useTranslations } from "next-intl";
import { CvPage } from "@/components/cv/CvPage";
import { CV_THEMES } from "@/lib/cv/themes";
import { SAMPLE_CV } from "@/lib/cv/sample";
import { Section, SectionHead } from "./Section";

/** Shows the same CV rendered in each design, so visitors see the range. */
export function CvThemes() {
  const t = useTranslations("landing.styles");
  return (
    <Section id="themes" tone="subtle">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {CV_THEMES.map((theme) => (
          <div key={theme.id} className="flex flex-col gap-2">
            <CvPage cv={SAMPLE_CV} themeId={theme.id} language="en" />
            <span className="font-mono text-xs tracking-wider text-neutral-500 uppercase">{theme.name}</span>
          </div>
        ))}
      </div>
      <p className="text-sm text-neutral-500">{t("sampleNote")}</p>
    </Section>
  );
}
