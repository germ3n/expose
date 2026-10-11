"use client";

import { useTranslations } from "next-intl";
import { useWizard } from "@/lib/wizard/context";
import { PreviewViewer, isPaid } from "@/components/expose/PreviewViewer";
import { CompletenessList } from "./CompletenessList";
import { PurchasePanel } from "./PurchasePanel";

/** Step 6: all pages (watermarked until paid), completeness check and purchase / download. */
export function StepReview() {
  const t = useTranslations("wizard.review");
  const { expose, region, brand } = useWizard();
  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="order-2 min-w-0 xl:order-1">
        <h3 className="mb-1 text-lg">{t("previewTitle")}</h3>
        <p className="mb-4 text-sm text-muted-foreground">{t(isPaid(expose) ? "previewTextPaid" : "previewText")}</p>
        <div className="mx-auto max-w-[760px]">
          <PreviewViewer expose={expose} region={region} brand={brand} layout="stack" />
        </div>
      </div>
      <aside className="order-1 flex flex-col gap-8 self-start xl:sticky xl:top-24 xl:order-2">
        <CompletenessList />
        <PurchasePanel />
      </aside>
    </div>
  );
}
