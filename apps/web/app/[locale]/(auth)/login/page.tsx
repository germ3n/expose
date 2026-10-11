import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { LoginForm } from "@/components/account/LoginForm";
import { localizedMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({ locale, path: "/login", title: t("loginTitle"), description: t("homeDescription"), noindex: true });
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { locale } = await params;
  setLocale(locale);
  const { next, error } = await searchParams;
  return <LoginForm next={next} error={error && /^[a-z_]{1,40}$/.test(error) ? error : undefined} />;
}
