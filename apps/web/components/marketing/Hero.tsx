import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { DeckView } from "@/components/deck/DeckView";
import type { DeckData } from "@/lib/deck/types";
import { LinkButton } from "@/components/common/LinkButton";
import { Reveal, RevealWords } from "@/components/common/Reveal";
import { StartCta } from "./StartCta";

const HERO_DECK: DeckData = {
  company: "Northwind",
  theme: "midnight",
  slides: [
    { type: "cover", headline: "Northwind", subhead: "Invoicing on autopilot for small businesses" },
    {
      type: "traction",
      headline: "Growing 20% month over month",
      metrics: [
        { label: "ARR", value: "$480K" },
        { label: "Customers", value: "320" },
        { label: "MoM growth", value: "20%" },
      ],
    },
  ],
};

/** Hero: promise, CTAs, risk reversal and a stage showing a real generated deck. */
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

        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3" aria-label={t("stageLabel")} role="img">
          <DeckView deck={HERO_DECK} themeId="midnight" />
          <div className="flex items-center gap-2 self-start rounded-full bg-emph py-1.5 pr-3.5 pl-2.5 text-[13px] text-emph-foreground">
            <span className="size-2 animate-pulse rounded-full bg-ziegel-500" aria-hidden="true" />
            {t("pdfStatus")}
          </div>
        </div>
      </div>
    </section>
  );
}
