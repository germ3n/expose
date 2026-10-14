import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqPage, siteGraph, softwareApplication } from "@/lib/jsonld";
import { localizedMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import type { Locale } from "@/i18n/routing";
import { Hero } from "@/components/marketing/Hero";
import { ProblemSection } from "@/components/marketing/ProblemSection";
import { BeforeAfter } from "@/components/marketing/BeforeAfter";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { FeatureSections } from "@/components/marketing/FeatureSections";
import { GuestLinkSection } from "@/components/marketing/GuestLinkSection";
import { StyleShowcase } from "@/components/marketing/StyleShowcase";
import { ComparisonTable } from "@/components/marketing/ComparisonTable";
import { PricingSection } from "@/components/marketing/PricingSection";
import { FaqSection, FAQ_ITEMS } from "@/components/marketing/FaqSection";
import { FinalCta } from "@/components/marketing/FinalCta";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({ locale, title: t("homeTitle"), description: t("homeDescription"), absoluteTitle: true });
}

// siteConfig.showTrustBar / showTestimonials stay false: those sections need real data and are
// intentionally not rendered (LANDINGPAGE.md, "Nur echte Zahlen").
export default async function LandingPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setLocale(locale);
  const tm = await getTranslations({ locale, namespace: "meta" });
  const tf = await getTranslations({ locale, namespace: "landing.faq" });
  return (
    <>
      <JsonLd
        data={[
          siteGraph(locale, tm("homeDescription")),
          softwareApplication(locale, siteConfig.name, tm("homeDescription")),
          // mirrors the visible FAQ section 1:1
          faqPage(FAQ_ITEMS.map((k) => ({ q: tf(`items.${k}.q`), a: tf(`items.${k}.a`) }))),
        ]}
      />
      <Hero />
      <ProblemSection />
      <BeforeAfter />
      <HowItWorks />
      <FeatureSections />
      <GuestLinkSection />
      <StyleShowcase />
      <ComparisonTable />
      <PricingSection />
      <FaqSection />
      <FinalCta />
    </>
  );
}
