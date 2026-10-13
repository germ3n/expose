import { useTranslations } from "next-intl";
import { DeckView } from "@/components/deck/DeckView";
import { DECK_THEMES } from "@/lib/deck/themes";
import type { DeckData } from "@/lib/deck/types";
import { Section, SectionHead } from "./Section";

const SAMPLE: DeckData = {
  company: "Northwind",
  slides: [
    {
      type: "traction",
      headline: "Growing 20% month over month",
      metrics: [
        { label: "ARR", value: "$480K" },
        { label: "Customers", value: "320" },
        { label: "NRR", value: "118%" },
      ],
    },
  ],
};

/** Shows the same slide rendered in each deck theme, so visitors see the design range. */
export function DeckThemes() {
  const t = useTranslations("landing.styles");
  return (
    <Section id="themes" tone="subtle">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="grid gap-5 sm:grid-cols-2">
        {DECK_THEMES.map((theme) => (
          <div key={theme.id} className="flex flex-col gap-2">
            <DeckView deck={{ ...SAMPLE, theme: theme.id }} themeId={theme.id} />
            <span className="font-mono text-xs tracking-wider text-neutral-500 uppercase">{theme.name}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}
