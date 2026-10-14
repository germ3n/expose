import { useTranslations } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Section, SectionHead } from "./Section";

// Questions whose answers still need legal input (usage rights, hosting location) stay hidden.
export const FAQ_ITEMS = ["pay", "pdf", "wrong", "names", "guestLink", "edit", "seating", "languages", "print", "storage", "cancel", "invoice"] as const;

export function FaqSection() {
  const t = useTranslations("landing.faq");
  return (
    <Section id="faq">
      <SectionHead title={t("title")} center />
      <Accordion className="mx-auto max-w-3xl border-t border-border">
        {FAQ_ITEMS.map((k) => (
          <AccordionItem key={k} value={k}>
            <AccordionTrigger className="gap-3 py-3.5 font-heading text-base font-medium tracking-[-0.015em] sm:py-5 sm:text-[19px]">
              {t(`items.${k}.q`)}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-neutral-600 sm:pb-5">{t(`items.${k}.a`)}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Section>
  );
}
