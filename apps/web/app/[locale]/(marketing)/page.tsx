import { setLocale } from "@/lib/set-locale";
import { Hero } from "@/components/marketing/Hero";
import { ProblemSection } from "@/components/marketing/ProblemSection";
import { BeforeAfter } from "@/components/marketing/BeforeAfter";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { FeatureSections } from "@/components/marketing/FeatureSections";
import { StyleShowcase } from "@/components/marketing/StyleShowcase";
import { ComparisonTable } from "@/components/marketing/ComparisonTable";
import { PricingSection } from "@/components/marketing/PricingSection";
import { FaqSection } from "@/components/marketing/FaqSection";
import { FinalCta } from "@/components/marketing/FinalCta";

// siteConfig.showTrustBar / showTestimonials stay false: those sections need real data and are
// intentionally not rendered (LANDINGPAGE.md, "Nur echte Zahlen").
export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setLocale(locale);
  return (
    <>
      <Hero />
      <ProblemSection />
      <BeforeAfter />
      <HowItWorks />
      <FeatureSections />
      <StyleShowcase />
      <ComparisonTable />
      <PricingSection />
      <FaqSection />
      <FinalCta />
    </>
  );
}
