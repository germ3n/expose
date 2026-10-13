"use client";

import { useState } from "react";
import Script from "next/script";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  type ConsentChoice,
  GA_ID,
  reopenConsent,
  saveConsent,
  useConsent,
  useConsentBannerOpen,
  useReferralConsent,
} from "@/lib/analytics";
import { CAPTCHA_PROVIDER } from "@/lib/captcha";
import { useMapsConsent } from "@/lib/maps-consent";

const CHOICES = ["analytics", "referral", "maps"] as const;
const ALL: ConsentChoice = { analytics: true, referral: true, maps: true };
const NONE: ConsentChoice = { analytics: false, referral: false, maps: false };

/**
 * Consent banner (analytics, referral cookie, Google Maps) and Google Analytics 4, which is loaded only after the
 * visitor accepted and only with NEXT_PUBLIC_GA_ID. The banner is shown either way.
 */
export function Analytics() {
  const consent = useConsent();
  const open = useConsentBannerOpen();

  return (
    <>
      {GA_ID && consent === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {open && <ConsentBanner />}
    </>
  );
}

function ConsentBanner() {
  const t = useTranslations("common.consent");
  const saved: ConsentChoice = {
    analytics: useConsent() === "granted",
    referral: useReferralConsent() === "granted",
    maps: useMapsConsent(),
  };
  // Only what the visitor switched in this banner; the rest shows the saved choice (all off on the first visit).
  const [draft, setDraft] = useState<Partial<ConsentChoice>>({});
  const choice = { ...saved, ...draft };

  return (
    <div
      role="dialog"
      aria-label={t("title")}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-h-[calc(100dvh-1.5rem)] max-w-2xl flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-background p-4 shadow-lg sm:p-5"
    >
      <p className="text-sm leading-snug text-neutral-700">
        {t("text")}{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2">
          {t("privacy")}
        </Link>
      </p>
      <ul className="flex flex-col gap-2.5">
        {CHOICES.map((key) => (
          <li key={key} className="flex items-start gap-2.5">
            <Switch
              id={`consent-${key}`}
              className="mt-0.5 shrink-0"
              checked={choice[key]}
              onCheckedChange={(v) => setDraft((d) => ({ ...d, [key]: v }))}
            />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={`consent-${key}`}>{t(key)}</Label>
              <p className="text-xs leading-snug text-muted-foreground">{t(`${key}Hint`)}</p>
            </div>
          </li>
        ))}
      </ul>
      {CAPTCHA_PROVIDER ? <p className="text-xs leading-snug text-muted-foreground">{t("botCheck")}</p> : null}
      <div className="flex flex-wrap gap-2 sm:justify-end">
        <Button variant="outline" onClick={() => saveConsent(choice)}>
          {t("save")}
        </Button>
        {/* declining and accepting look the same on purpose: neither choice may be nudged */}
        <Button onClick={() => saveConsent(NONE)}>{t("declineAll")}</Button>
        <Button onClick={() => saveConsent(ALL)}>{t("acceptAll")}</Button>
      </div>
    </div>
  );
}

/** Footer link to change the choice later. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const t = useTranslations("common.consent");
  return (
    <button type="button" className={className} onClick={reopenConsent}>
      {t("settings")}
    </button>
  );
}
