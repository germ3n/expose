import { useTranslations } from "next-intl";
import { StartCta } from "./StartCta";

export function FinalCta() {
  const t = useTranslations("landing.final");
  return (
    <section className="band relative overflow-hidden bg-emph py-24 text-center text-emph-foreground sm:py-32">
      <div className="absolute top-0 right-0 aspect-square w-[34vw] max-w-[460px] bg-ziegel-500 [clip-path:polygon(0_0,100%_100%,100%_0)]" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-5">
        <h2 className="text-[clamp(32px,4.4vw,56px)] leading-[1.05] tracking-[-0.03em]">{t("title")}</h2>
        <p className="max-w-[48ch] text-lg text-emph-foreground/70">{t("subtitle")}</p>
        <StartCta label={t("cta")} variant="secondary" />
        <p className="text-sm text-emph-foreground/60">{t("micro")}</p>
      </div>
    </section>
  );
}
