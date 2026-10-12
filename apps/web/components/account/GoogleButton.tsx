"use client";

import { useLocale, useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { getReferral } from "@/lib/referral";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "Continue with Google" (optional login). Navigates to the API's OAuth start endpoint. */
export function GoogleButton({ next }: { next: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  return (
    <a
      href={api.googleStartUrl(`/${locale}${next}`)}
      // the affiliate code is only known in the browser (see lib/referral.ts): add it when the click happens
      onClick={(e) => {
        e.currentTarget.href = api.googleStartUrl(`/${locale}${next}`, getReferral());
      }}
      className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
        <path d="M21.35 11.1H12v3.8h5.35c-.5 2.4-2.5 3.8-5.35 3.8a5.8 5.8 0 1 1 0-11.6c1.45 0 2.75.5 3.75 1.4l2.7-2.7A9.6 9.6 0 0 0 12 2.4a9.6 9.6 0 1 0 0 19.2c5.5 0 9.2-3.9 9.2-9.4 0-.4 0-.8-.05-1.1Z" fill="currentColor" />
      </svg>
      {t("google")}
    </a>
  );
}
