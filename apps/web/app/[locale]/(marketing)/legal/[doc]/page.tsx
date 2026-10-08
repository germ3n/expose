import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { localizedMetadata } from "@/lib/seo";
import { locales, type Locale } from "@/i18n/routing";
import { Section } from "@/components/marketing/Section";

const DOCS = ["imprint", "privacy", "terms", "withdrawal"] as const;
type Doc = (typeof DOCS)[number];

export function generateStaticParams() {
  return locales.flatMap((locale) => DOCS.map((doc) => ({ locale, doc })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; doc: string }> }): Promise<Metadata> {
  const { locale, doc } = await params;
  if (!(DOCS as readonly string[]).includes(doc)) return {};
  const t = await getTranslations({ locale, namespace: "legal" });
  return localizedMetadata({ locale, path: `/legal/${doc}`, title: t(`${doc as Doc}.title`), description: t("placeholder"), noindex: true });
}

/** Placeholder legal pages: final texts (and the company data) are still open, see todo.md. */
export default async function LegalPage({ params }: { params: Promise<{ locale: string; doc: string }> }) {
  const { locale, doc } = await params;
  setLocale(locale);
  if (!(DOCS as readonly string[]).includes(doc)) notFound();
  const t = await getTranslations("legal");
  return (
    <Section className="min-h-[60dvh]">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-4xl tracking-[-0.025em]">{t(`${doc as Doc}.title`)}</h1>
        <p className="mt-6 rounded-lg bg-status-warning-bg p-4 text-status-warning" role="note">
          {t("placeholder")}
        </p>
        <p className="mt-6 text-neutral-600">{t("binding")}</p>
      </article>
    </Section>
  );
}
