"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { Spinner } from "@/components/common/Spinner";

/** Creates a fresh CV and sends the user into the editor. */
export function NewCv() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("cv.wizard");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api.createExpose({ language: locale }).then((e) => router.replace(`/cv/${e.id}`)).catch(() => router.replace("/dashboard"));
  }, [locale, router]);
  return (
    <div className="flex min-h-dvh items-center justify-center gap-3 text-muted-foreground">
      <Spinner className="size-5" /> {t("creating")}
    </div>
  );
}
