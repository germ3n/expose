import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { ExamplesGallery } from "@/components/marketing/ExamplesGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbs } from "@/lib/jsonld";
import { localizedMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { siteConfig } from "@/lib/site-config";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({ locale, path: "/examples", title: t("examplesTitle"), description: t("examplesDescription") });
}

export default async function ExamplesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setLocale(locale);
  const t = await getTranslations({ locale, namespace: "meta" });
  return (
    <>
      <JsonLd
        data={breadcrumbs(locale, [
          { name: siteConfig.name, path: "" },
          { name: t("examplesTitle"), path: "/examples" },
        ])}
      />
      <ExamplesGallery />
    </>
  );
}
