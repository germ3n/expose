import { useTranslations } from "next-intl";
import { Section } from "./Section";

export function ProblemSection() {
  const t = useTranslations("landing.problem");
  return (
    <Section id="problem">
      <div className="flex flex-col gap-4">
        <span className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.08em] text-neutral-500 uppercase">
          <span className="size-1.5 rounded-[1px] bg-ziegel-500" aria-hidden="true" />
          {t("eyebrow")}
        </span>
        <h2 className="max-w-[22ch] text-[clamp(30px,4.4vw,60px)] leading-[1.1] tracking-[-0.03em]">{t("title")}</h2>
      </div>
      <div className="mt-14 grid border-t border-border md:grid-cols-3">
        {(["p1", "p2", "p3"] as const).map((k, i) => (
          <div
            key={k}
            className="flex flex-col gap-3 border-border py-7 md:px-7 md:first:pl-0 md:last:pr-0 [&:not(:first-child)]:border-t md:[&:not(:first-child)]:border-t-0 md:[&:not(:first-child)]:border-l"
          >
            <span className="font-heading text-5xl leading-none font-light tracking-[-0.03em]">0{i + 1}</span>
            <h3 className="text-xl">{t(`${k}.title`)}</h3>
            <p className="text-[15px] text-neutral-600">{t(`${k}.text`)}</p>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-12 max-w-3xl text-center font-heading text-2xl leading-snug tracking-[-0.02em] sm:text-3xl">
        {t("bridge")}
      </p>
    </Section>
  );
}
