"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Move } from "lucide-react";
import { useWizard } from "@/lib/wizard/context";
import type { PageKind } from "@/lib/expose/model";
import type { BlockKey } from "@/lib/expose/arrange";
import { PreviewViewer } from "@/components/expose/PreviewViewer";
import { Button } from "@/components/ui/button";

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
  const { expose, region, brand, readOnly, update } = useWizard();
  const [moving, setMoving] = useState(false);
  const design = expose.style.design ?? null;
  const canMove = !!design && !readOnly;
  const moved = Object.keys(design?.arrange?.offsets ?? {}).length > 0;

  const onArrange = (pageId: string, block: BlockKey, x: number, y: number) => {
    if (!design) return;
    const prev = design.arrange ?? { order: [], offsets: {} };
    update({ style: { design: { ...design, arrange: { ...prev, offsets: { ...prev.offsets, [`${pageId}.${block}`]: { x, y } } } } } });
  };
  const reset = () => {
    if (!design) return;
    update({ style: { design: { ...design, arrange: { order: design.arrange?.order ?? [], offsets: {} } } } });
  };

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3 p-4 sm:p-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{t("livePreview")}</h2>
        <span className="text-xs text-neutral-500">{t("previewWatermarked")}</span>
      </div>
      <PreviewViewer
        expose={expose}
        region={region}
        brand={brand}
        focusKind={FOCUS[step]}
        onArrange={canMove && moving ? onArrange : undefined}
      />
      {canMove ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant={moving ? "default" : "outline"} size="sm" onClick={() => setMoving((v) => !v)} aria-pressed={moving}>
              <Move aria-hidden="true" />
              {t("arrange.move")}
            </Button>
            {moved ? (
              <Button variant="ghost" size="sm" onClick={reset}>
                {t("arrange.reset")}
              </Button>
            ) : null}
          </div>
          {moving ? <p className="text-xs text-muted-foreground">{t("arrange.hint")}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
