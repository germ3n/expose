"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/i18n/navigation";
import { useProfile } from "@/lib/queries";
import { DesignPicker } from "@/components/wizard/DesignPicker";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { styleDefaults } from "@/lib/demo/sample";
import { showcaseDesign } from "@/lib/demo/showcase-designs";
import { LAYOUT_STYLES, type Expose, type Locale } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";

// Survives React StrictMode's double effect run so that only ONE draft is created.
let creating: Promise<Expose> | null = null;

/** Creates a fresh draft (POST /exposes) and continues in wizard step 1. */
export function NewDraft({ style, design }: { style?: string; design?: string }) {
  const t = useTranslations("wizard.new");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [created, setCreated] = useState<Expose | null>(null);
  const profile = useProfile();

  useEffect(() => {
    let active = true;
    if (!creating) {
      creating = (async () => {
        const created = await api.createExpose({ language: locale });
        // a design chosen on the marketing pages is applied to the fresh draft; the picker still lets the user change it
        const chosen = showcaseDesign(design);
        if (chosen) {
          const style = await api.selectDesign(created.id, chosen);
          return { ...created, style };
        }
        const preset = (LAYOUT_STYLES as string[]).includes(style ?? "") ? styleDefaults(style as never) : null;
        return preset ? await api.patchExpose(created.id, { style: preset }) : created;
      })();
    }
    creating
      .then((expose) => {
        qc.setQueryData(qk.expose(expose.id), expose);
        qc.invalidateQueries({ queryKey: qk.exposes });
        if (active) setCreated(expose);
      })
      .catch((e) => {
        creating = null;
        if (active) setError(errMsg(e));
      })
      .finally(() => {
        // allow creating another draft on the next visit
        setTimeout(() => {
          creating = null;
        }, 2000);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  if (error) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 p-10">
        <ErrorBanner title={t("failed")} message={error} />
        <Button
          onClick={() => {
            setError(null);
            setAttempt((a) => a + 1);
          }}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (created) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl tracking-[-0.02em]">{t("pickTitle")}</h1>
          <p className="max-w-2xl text-muted-foreground">{t("pickText")}</p>
        </div>
        <DesignPicker
          expose={created}
          brand={profile.data}
          current={created.style.design ?? null}
          onSelected={(style) => {
            const next = { ...created, style };
            setCreated(next);
            qc.setQueryData(qk.expose(created.id), next);
          }}
        />
        <div>
          <Button size="lg" onClick={() => router.replace(`/wizard/${created.id}/1`)}>
            {t("pickContinue")}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-[60dvh] items-center justify-center gap-3 text-muted-foreground" role="status">
      <Spinner className="size-5" />
      {t("creating")}
    </div>
  );
}
