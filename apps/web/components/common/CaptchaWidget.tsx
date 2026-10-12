"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { TURNSTILE_SITE_KEY } from "@/lib/captcha";

/** Mount point of the Turnstile widget (see `useCaptcha`) plus the note that the form is protected. */
export function CaptchaWidget({ container }: { container: RefObject<HTMLDivElement | null> }) {
  const t = useTranslations("common.captcha");
  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div className="flex flex-col gap-2">
      <div ref={container} />
      <p className="text-xs text-muted-foreground">
        {t("notice")}{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2">
          {t("privacy")}
        </Link>
      </p>
    </div>
  );
}
