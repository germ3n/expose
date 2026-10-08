"use client";

import { useTranslations } from "next-intl";
import { useWizard } from "@/lib/wizard/context";
import type { PageKind } from "@/lib/expose/model";
import { PreviewViewer } from "@/components/expose/PreviewViewer";

const FOCUS: Record<number, PageKind> = {
  1: "facts",
  2: "location",
  3: "gallery",
  4: "description",
  5: "cover",
};

/** Permanent live preview next to the form (desktop) / in its own tab (mobile). */
export function PreviewPane({ step }: { step: number }) {
  const t = useTranslations("wizard");
  const { expose, region, brand } = useWizard();
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3 p-4 sm:p-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{t("livePreview")}</h2>
        <span className="text-xs text-neutral-500">{t("previewWatermarked")}</span>
      </div>
      <PreviewViewer expose={expose} region={region} brand={brand} focusKind={FOCUS[step]} />
    </div>
  );
}
