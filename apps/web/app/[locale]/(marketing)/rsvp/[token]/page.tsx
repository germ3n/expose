import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { Section } from "@/components/marketing/Section";
import { RsvpForm } from "@/components/common/RsvpForm";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "rsvp" });
  // a private invitation: never indexed, never shared with a preview
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

/** The public RSVP page of one event (premium guest link): guests say whether they come. */
export default async function RsvpPage({ params }: { params: Promise<{ locale: Locale; token: string }> }) {
  const { locale, token } = await params;
  setLocale(locale);
  return (
    <Section className="min-h-[70dvh]">
      <div className="mx-auto w-full max-w-xl">
        <RsvpForm token={token} />
      </div>
    </Section>
  );
}
