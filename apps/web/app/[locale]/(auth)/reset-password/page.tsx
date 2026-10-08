import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { ResetPasswordForm } from "@/components/account/ResetPasswordForm";
import { localizedMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({ locale, path: "/reset-password", title: t("resetTitle"), description: t("homeDescription"), noindex: true });
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  setLocale(locale);
  const { token } = await searchParams;
  return <ResetPasswordForm token={token} />;
}
