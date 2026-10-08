import { useTranslations } from "next-intl";
import { Section, SectionHead } from "./Section";
import { StartCta } from "./StartCta";

export function HowItWorks() {
  const t = useTranslations("landing.how");
  return (
    <Section id="how">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} />
      <ol className="grid gap-5 md:grid-cols-3">
        {([1, 2, 3] as const).map((n) => (
          <li key={n} className="flex flex-col gap-3 rounded-xl bg-neutral-50 p-7">
            <span className="font-mono text-xs tracking-wider text-neutral-500">{`0${n}`}</span>
            <h3 className="text-2xl tracking-[-0.02em]">{t(`s${n}.title`)}</h3>
            <p className="text-neutral-600">{t(`s${n}.text`)}</p>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <StartCta label={t("cta")} />
        <span className="text-sm text-neutral-600">{t("micro")}</span>
      </div>
    </Section>
  );
}
