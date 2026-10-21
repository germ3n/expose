import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { MotionProvider } from "@/components/common/Reveal";
import { Providers } from "@/components/common/Providers";
import { Analytics } from "@/components/common/Analytics";
import { siteConfig } from "@/lib/site-config";
import "../globals.css";
import { ReferralCapture } from "@/components/common/ReferralCapture";
import { InviteNotice } from "@/components/common/InviteNotice";

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1012" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  // unknown "locale" segments (e.g. /llms.txt) render the 404 page: keep the site base so no localhost URLs leak
  if (!hasLocale(routing.locales, locale)) return { metadataBase: new URL(siteConfig.domain), robots: { index: false } };
  const t = await getTranslations({ locale, namespace: "meta" });
  // Site-wide defaults only. Canonical/hreflang/OG per page come from localizedMetadata() in each page,
  // so a page without its own metadata never canonicalizes to the home page.
  return {
    metadataBase: new URL(siteConfig.domain),
    title: { default: t("homeTitle"), template: `%s · ${siteConfig.name}` },
    description: t("homeDescription"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "common" });

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <body className="min-h-dvh bg-background font-sans text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-neutral-950 focus:px-4 focus:py-2 focus:text-neutral-0"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>
          <Providers>
            <MotionProvider>{children}</MotionProvider>
            <InviteNotice />
          </Providers>
          <Analytics />
          <ReferralCapture />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
