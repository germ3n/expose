import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { BillingView } from "@/components/account/BillingView";
import { localizedMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({ locale, path: "/billing", title: t("billingTitle"), description: t("homeDescription"), noindex: true });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setLocale(locale);
  return <BillingView />;
}
