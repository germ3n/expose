"use client";

import { useLocale, useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { getReferral } from "@/lib/referral";
import { appleSignIn } from "@/lib/site-config";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "Continue with Apple" (optional login, only when configured). Navigates to the API's OAuth start endpoint. */
export function AppleButton({ next }: { next: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  if (!appleSignIn) return null;
  return (
    <a
      href={api.appleStartUrl(`/${locale}${next}`)}
      // the affiliate code is only known in the browser (see lib/referral.ts): add it when the click happens
      onClick={(e) => {
        e.currentTarget.href = api.appleStartUrl(`/${locale}${next}`, getReferral());
      }}
      className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
        <path
          d="M16.37 12.78c-.02-2.28 1.86-3.37 1.95-3.43-1.06-1.55-2.71-1.76-3.3-1.79-1.4-.14-2.74.83-3.45.83-.71 0-1.81-.81-2.98-.79-1.53.02-2.95.89-3.74 2.26-1.6 2.77-.41 6.86 1.14 9.11.76 1.1 1.67 2.33 2.85 2.29 1.14-.05 1.58-.74 2.96-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.22.87-1.27 1.23-2.5 1.25-2.57-.03-.01-2.4-.92-2.42-3.67ZM14.1 6.07c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.67 1.37-.58.67-1.1 1.76-.96 2.79 1.02.08 2.05-.52 2.69-1.27Z"
          fill="currentColor"
        />
      </svg>
      {t("apple")}
    </a>
  );
}
