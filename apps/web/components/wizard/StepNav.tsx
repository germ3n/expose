"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/common/LinkButton";

/** Back / next buttons at the end of a step. */
export function StepNav({ exposeId, step }: { exposeId: string; step: number }) {
  const t = useTranslations("wizard");
  return (
    <div className="mt-2 flex justify-between gap-3 border-t border-border pt-5">
      {step > 1 ? (
        <LinkButton href={`/wizard/${exposeId}/${step - 1}`} variant="outline">
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </LinkButton>
      ) : (
        <span />
      )}
      {step < 6 ? (
        <LinkButton href={`/wizard/${exposeId}/${step + 1}`}>
          {t("next")}
          <ArrowRight aria-hidden="true" />
        </LinkButton>
      ) : null}
    </div>
  );
}
