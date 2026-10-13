"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CAPTCHA_PROVIDER } from "@/lib/captcha";

/** Mount point of the bot-check widget (see `useCaptcha`) plus the note that the form is protected. */
export function CaptchaWidget({ container }: { container: (el: HTMLDivElement | null) => void }) {
  const t = useTranslations("common.captcha");
  if (!CAPTCHA_PROVIDER) return null;
  return (
    <div className="flex flex-col gap-2">
      <div ref={container} />
      <p className="text-xs text-muted-foreground">
        {t(CAPTCHA_PROVIDER === "friendly" ? "noticeFriendly" : "notice")}{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2">
          {t("privacy")}
        </Link>
      </p>
    </div>
  );
}
