import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { setLocale } from "@/lib/set-locale";
import { localizedMetadata } from "@/lib/seo";
import { LEGAL_DOCS, loadLegal, type LegalDoc } from "@/lib/legal";
import { Link } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";
import { Section } from "@/components/marketing/Section";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => LEGAL_DOCS.map((doc) => ({ locale, doc })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; doc: string }> }): Promise<Metadata> {
  const { locale, doc } = await params;
  if (!(LEGAL_DOCS as readonly string[]).includes(doc)) return {};
  const t = await getTranslations({ locale, namespace: "legal" });
  return localizedMetadata({ locale, path: `/legal/${doc}`, title: t(`${doc as LegalDoc}.title`), description: t("draft"), noindex: true });
}

const MD: Components = {
  h2: (p) => <h2 className="mt-10 text-2xl tracking-[-0.02em] text-neutral-950" {...p} />,
  h3: (p) => <h3 className="mt-8 text-lg text-neutral-950" {...p} />,
  // single line breaks are kept: address blocks are written one line per row
  p: (p) => <p className="mt-4 whitespace-pre-line" {...p} />,
  ul: (p) => <ul className="mt-4 flex list-disc flex-col gap-2 pl-5" {...p} />,
  ol: (p) => <ol className="mt-4 flex list-decimal flex-col gap-2 pl-5" {...p} />,
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className="underline underline-offset-2">
        {children}
      </Link>
    ) : (
      <a href={href} className="underline underline-offset-2">
        {children}
      </a>
    ),
  code: (p) => <code className="rounded bg-neutral-100 px-1 py-0.5 text-[0.9em]" {...p} />,
  table: (p) => (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left text-sm" {...p} />
    </div>
  ),
  th: (p) => <th className="border-b border-border py-2 pr-4 font-medium text-neutral-950" {...p} />,
  td: (p) => <td className="border-b border-border py-2 pr-4 align-top" {...p} />,
};

/** Legal pages, rendered from the Markdown drafts in content/legal. Still drafts: company data and legal review are open. */
export default async function LegalPage({ params }: { params: Promise<{ locale: string; doc: string }> }) {
  const { locale, doc } = await params;
  setLocale(locale);
  if (!(LEGAL_DOCS as readonly string[]).includes(doc)) notFound();
  const t = await getTranslations("legal");
  const { markdown, fallback } = loadLegal(doc as LegalDoc, locale);
  return (
    <Section className="min-h-[60dvh]">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-4xl tracking-[-0.025em]">{t(`${doc as LegalDoc}.title`)}</h1>
        <p className="mt-6 rounded-lg bg-status-warning-bg p-4 text-status-warning" role="note">
          {t("draft")}
          {fallback && ` ${t("untranslated")}`}
        </p>
        {locale !== "de" && <p className="mt-6 text-neutral-600">{t("binding")}</p>}
        <div className="mt-6 text-neutral-700" lang={fallback ? "en" : undefined}>
          <Markdown remarkPlugins={[remarkGfm]} components={MD} skipHtml>
            {markdown}
          </Markdown>
        </div>
      </article>
    </Section>
  );
}
