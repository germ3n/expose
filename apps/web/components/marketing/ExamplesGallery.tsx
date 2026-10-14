import { useTranslations } from "next-intl";
import { CvPage } from "@/components/cv/CvPage";
import { CV_THEMES } from "@/lib/cv/themes";
import { SAMPLE_CV } from "@/lib/cv/sample";
import { Section } from "./Section";
import { StartCta } from "./StartCta";

/** Examples page: the same sample CV in each of the designs. */
export function ExamplesGallery() {
  const t = useTranslations("examples");
  return (
    <>
      <Section className="pb-8 sm:pb-10 lg:pb-12">
        <h1 className="max-w-3xl text-[clamp(36px,4.6vw,60px)] leading-[1.04] tracking-[-0.03em]">{t("title")}</h1>
        <p className="mt-5 max-w-[60ch] text-lg text-neutral-600">{t("lead")}</p>
        <p className="mt-3 text-sm text-neutral-500">{t("sampleNote")}</p>
      </Section>
      {CV_THEMES.map((theme, i) => (
        <Section key={theme.id} tone={i % 2 === 0 ? "subtle" : "default"} className="py-14 sm:py-20 lg:py-24" id={theme.id}>
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-16">
            <div className="flex flex-col items-start gap-4">
              <h2 className="text-3xl tracking-[-0.02em]">{theme.name}</h2>
              <p className="max-w-[46ch] text-neutral-600">{t(`designs.${theme.id}.text` as never)}</p>
              <StartCta label={t("cta")} />
            </div>
            <CvPage cv={SAMPLE_CV} themeId={theme.id} language="en" />
          </div>
        </Section>
      ))}
    </>
  );
}
