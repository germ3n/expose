import { useTranslations } from "next-intl";
import { Check, FileText } from "lucide-react";
import { SamplePage } from "@/components/expose/SamplePage";
import { LinkButton } from "@/components/common/LinkButton";
import { Reveal, RevealWords } from "@/components/common/Reveal";
import { StartCta } from "./StartCta";
import { demoDesign } from "./demo-design";

/** Hero: promise, CTAs, risk reversal and a stage showing real book pages (cover, essentials, neighbourhood) on demo data. */
export function Hero() {
  const t = useTranslations("landing.hero");
  const micro = [t("micro1"), t("micro2"), t("micro3")];
  return (
    <section className="overflow-hidden pt-8 pb-12 sm:pt-20 sm:pb-24">
      <div className="mx-auto grid w-full max-w-[var(--container-max)] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.08fr_1fr] lg:gap-20 lg:px-10">
        <div className="flex flex-col gap-4 sm:gap-6">
          <span className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.08em] text-neutral-500 uppercase">
            <span className="size-1.5 rounded-[1px] bg-ziegel-500" aria-hidden="true" />
            {t("eyebrow")}
          </span>
          <h1 className="text-[clamp(36px,4.6vw,64px)] leading-[1.02] tracking-[-0.03em]">
            <RevealWords text={t("title")} />
          </h1>
          <Reveal delay={0.35}>
            <p className="max-w-[56ch] text-base text-neutral-600 sm:text-lg">{t("subtitle")}</p>
          </Reveal>
          <Reveal delay={0.5} className="grid gap-2 min-[350px]:grid-cols-[1fr_auto] sm:flex sm:flex-wrap sm:gap-3">
            <StartCta label={t("ctaPrimary")} className="px-3 sm:px-6" />
            <LinkButton href="/examples" size="lg" variant="outline" className="px-4 sm:px-6" aria-label={t("ctaSecondary")}>
              <span className="sm:hidden">{t("ctaSecondaryShort")}</span>
              <span className="hidden sm:inline">{t("ctaSecondary")}</span>
            </LinkButton>
          </Reveal>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-neutral-600 sm:gap-x-5 sm:gap-y-2 sm:text-sm">
            {micro.map((m) => (
              <li key={m} className="flex items-center gap-1.5">
                <Check className="size-4 text-ziegel-500" aria-hidden="true" />
                {m}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto aspect-[1/0.92] w-full max-w-[560px]" aria-label={t("stageLabel")} role="img">
          <div className="absolute inset-[6%_0_0_8%] rounded-xl bg-sand-100">
            <div className="absolute top-0 right-0 size-[72px] rounded-tr-xl bg-ziegel-500 [clip-path:polygon(0_0,100%_100%,0_100%)]" />
            <div className="absolute top-0 right-0 size-[72px] bg-background [clip-path:polygon(0_0,100%_0,100%_100%)]" />
          </div>
          <div className="absolute top-[18%] left-[16%] z-[2] w-[46%] -rotate-3">
            <SamplePage layout="elegant" kind="location" design={demoDesign("slate")} />
          </div>
          <div className="absolute top-[20%] left-[44%] z-[1] w-[46%] rotate-4">
            <SamplePage layout="elegant" kind="facts" design={demoDesign("editorial")} />
          </div>
          <div className="absolute top-[12%] left-[30%] z-[3] w-[46%]">
            <SamplePage layout="elegant" kind="cover" design={demoDesign("gallery")} />
          </div>
          <div className="absolute top-[58%] left-0 z-[5] flex max-w-[92%] items-center gap-3 rounded-xl bg-background p-3 shadow-md">
            <span className="grid h-10 w-[34px] place-items-center rounded bg-neutral-100 text-neutral-600">
              <FileText className="size-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[13px] font-medium">{t("pdfName")}</span>
              <span className="block font-mono text-xs text-neutral-500">{t("pdfStatus")}</span>
            </span>
          </div>
          <div className="absolute right-[2%] bottom-[6%] z-[5] flex items-center gap-2 rounded-full bg-emph py-2 pr-3.5 pl-2.5 text-[13px] text-emph-foreground">
            <span className="size-2 animate-pulse rounded-full bg-ziegel-500" aria-hidden="true" />
            {t("live")}
          </div>
        </div>
      </div>
    </section>
  );
}
