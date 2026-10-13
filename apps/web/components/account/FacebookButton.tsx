"use client";

import { useLocale, useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { getReferral } from "@/lib/referral";
import { facebookSignIn } from "@/lib/site-config";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "Continue with Facebook" (optional login, only when configured). Navigates to the API's OAuth start endpoint. */
export function FacebookButton({ next }: { next: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  if (!facebookSignIn) return null;
  return (
    <a
      href={api.facebookStartUrl(`/${locale}${next}`)}
      // the affiliate code is only known in the browser (see lib/referral.ts): add it when the click happens
      onClick={(e) => {
        e.currentTarget.href = api.facebookStartUrl(`/${locale}${next}`, getReferral());
      }}
      className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
        <path
          d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z"
          fill="currentColor"
        />
      </svg>
      {t("facebook")}
    </a>
  );
}
