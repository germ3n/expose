"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { Locale } from "@/lib/types";
import { Spinner } from "@/components/common/Spinner";

/** Creates an application kit (from the CV in `?cv=`, else from the newest CV, else empty) and opens the editor. */
export function NewKit() {
  const router = useRouter();
  const locale = useLocale() as Locale;
  const params = useSearchParams();
  const t = useTranslations("kit");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const wanted = params.get("cv");
    (async () => {
      // the dashboard list is newest-first by update; without ?cv= the most recently edited CV is the natural source
      const cvId = wanted ?? (await api.exposes().catch(() => [])).find((e) => e.kind === "cv")?.id ?? null;
      const kit = await api.createKit({ cv_id: cvId, language: cvId ? undefined : locale });
      router.replace(`/kit/${kit.id}`);
    })().catch(() => router.replace("/dashboard"));
  }, [locale, params, router]);
  return (
    <div className="flex min-h-dvh items-center justify-center gap-3 text-muted-foreground">
      <Spinner className="size-5" /> {t("creating")}
    </div>
  );
}
