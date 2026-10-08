"use client";

import { useTranslations } from "next-intl";
import { useWizard } from "@/lib/wizard/context";
import { StepData } from "./StepData";
import { StepLocation } from "./StepLocation";
import { StepImages } from "./StepImages";
import { StepTexts } from "./StepTexts";
import { StepDesign } from "./StepDesign";
import { StepReview } from "./StepReview";
import { StepNav } from "./StepNav";

/** Title, intro and body of the current wizard step. */
export function StepContent({ step }: { step: number }) {
  const t = useTranslations("wizard");
  const { expose } = useWizard();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <p className="font-mono text-xs text-neutral-500">{t("stepOf", { n: step, total: 6 })}</p>
        <h1 className="text-[28px] leading-tight tracking-[-0.025em]">{t(`steps.${step}` as never)}</h1>
        <p className="text-muted-foreground">{t(`intro.${step}` as never)}</p>
      </div>
      {step === 1 ? <StepData /> : null}
      {step === 2 ? <StepLocation /> : null}
      {step === 3 ? <StepImages /> : null}
      {step === 4 ? <StepTexts /> : null}
      {step === 5 ? <StepDesign /> : null}
      {step === 6 ? <StepReview /> : null}
      <StepNav exposeId={expose.id} step={step} />
    </div>
  );
}
