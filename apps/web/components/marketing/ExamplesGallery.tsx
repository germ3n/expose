import { useTranslations } from "next-intl";
import { LAYOUT_STYLES } from "@/lib/types";
import { SamplePage } from "@/components/expose/SamplePage";
import { Section } from "./Section";
import { StartCta } from "./StartCta";

const PAGES = ["cover", "facts", "location", "legal"] as const;

/** Examples page: the four layout styles, each with four pages of the demo exposé. */
export function ExamplesGallery() {
  const t = useTranslations("examples");
  const td = useTranslations("wizard.design.layouts");
  return (
    <>
      <Section className="pb-8 sm:pb-10 lg:pb-12">
        <h1 className="max-w-3xl text-[clamp(36px,4.6vw,60px)] leading-[1.04] tracking-[-0.03em]">{t("title")}</h1>
        <p className="mt-5 max-w-[60ch] text-lg text-neutral-600">{t("lead")}</p>
        <p className="mt-3 text-sm text-neutral-500">{t("sampleNote")}</p>
      </Section>
      {LAYOUT_STYLES.map((s, i) => (
        <Section key={s} tone={i % 2 === 0 ? "subtle" : "default"} className="py-14 sm:py-20 lg:py-24" id={s}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl tracking-[-0.02em]">{td(`${s}.name`)}</h2>
              <p className="mt-2 max-w-[50ch] text-neutral-600">{td(`${s}.text`)}</p>
            </div>
            <StartCta label={t("cta")} style={s} />
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {PAGES.map((p) => (
              <SamplePage key={p} layout={s} kind={p} />
            ))}
          </div>
        </Section>
      ))}
    </>
  );
}
