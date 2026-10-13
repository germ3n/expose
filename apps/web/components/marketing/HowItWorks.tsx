import { useTranslations } from "next-intl";
import { Section, SectionHead } from "./Section";
import { StartCta } from "./StartCta";

export function HowItWorks() {
  const t = useTranslations("landing.how");
  return (
    <Section id="how">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} />
      <ol className="grid gap-3 md:grid-cols-3 md:gap-5">
        {([1, 2, 3] as const).map((n) => (
          <li key={n} className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 rounded-xl bg-neutral-50 p-5 md:flex md:flex-col md:items-stretch md:gap-3 md:p-7">
            <span className="font-mono text-xs tracking-wider text-neutral-500">{`0${n}`}</span>
            <h3 className="text-xl tracking-[-0.02em] md:text-2xl">{t(`s${n}.title`)}</h3>
            <p className="col-span-2 text-[15px] text-neutral-600 md:text-base">{t(`s${n}.text`)}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 grid gap-2.5 text-center sm:mt-10 sm:flex sm:flex-wrap sm:items-center sm:gap-4 sm:text-left">
        <StartCta label={t("cta")} />
        <span className="text-sm text-neutral-600">{t("micro")}</span>
      </div>
    </Section>
  );
}
