import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { RegisterForm } from "@/components/account/RegisterForm";
import { localizedMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({ locale, path: "/register", title: t("registerTitle"), description: t("homeDescription"), noindex: true });
}

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  setLocale(locale);
  const { next } = await searchParams;
  return <RegisterForm next={next} />;
}
