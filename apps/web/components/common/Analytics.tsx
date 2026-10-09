"use client";

import Script from "next/script";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { GA_ID, setConsent, useConsent } from "@/lib/analytics";

/** Google Analytics 4, loaded only after the visitor accepted. Renders nothing without NEXT_PUBLIC_GA_ID. */
export function Analytics() {
  const t = useTranslations("common.consent");
  const consent = useConsent();
  if (!GA_ID) return null;

  return (
    <>
      {consent === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {consent === null && (
        <div
          role="dialog"
          aria-label={t("title")}
          className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-col gap-4 rounded-xl border border-border bg-background p-5 shadow-lg sm:flex-row sm:items-center"
        >
          <p className="text-sm text-neutral-700">
            {t("text")}{" "}
            <Link href="/legal/privacy" className="underline underline-offset-2">
              {t("privacy")}
            </Link>
          </p>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={() => setConsent("denied")}>
              {t("decline")}
            </Button>
            <Button onClick={() => setConsent("granted")}>{t("accept")}</Button>
          </div>
        </div>
      )}
    </>
  );
}

/** Footer link to change the choice later. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const t = useTranslations("common.consent");
  if (!GA_ID) return null;
  return (
    <button type="button" className={className} onClick={() => setConsent(null)}>
      {t("settings")}
    </button>
  );
}
