"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MousePointerClick, Move } from "lucide-react";
import { useWizard } from "@/lib/wizard/context";
import { usePreviewFlash, type FlashTarget } from "@/lib/preview-flash";
import type { PageKind } from "@/lib/expose/model";
import { PreviewViewer, isPaid } from "@/components/expose/PreviewViewer";
import type { ElementStyle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ElementEditor } from "./ElementEditor";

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
  // click-to-edit: on in the layout step, where the page is worked on like in a site builder
  const [editing, setEditing] = useState(step === 5);
  const [picked, setPicked] = useState<string | null>(null);
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  // an edit elsewhere (e.g. a logo upload) asks to be shown: jump to its page and outline it for a moment
  const [flash, setFlash] = useState<{ target: FlashTarget; n: number } | null>(null);
  usePreviewFlash(useCallback((target: FlashTarget) => setFlash((f) => ({ target, n: (f?.n ?? 0) + 1 })), []));
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 3200);
    return () => window.clearTimeout(timer);
  }, [flash]);
  const design = expose.style.design ?? null;
  const canMove = !!design && !readOnly;
  const moved = Object.keys(design?.arrange?.offsets ?? {}).length > 0;

  const onArrange = (pageId: string, block: string, x: number, y: number) => {
    if (!design) return;
    const prev = design.arrange ?? { order: [], offsets: {} };
    update({ style: { design: { ...design, arrange: { ...prev, offsets: { ...prev.offsets, [`${pageId}.${block}`]: { x, y } } } } } });
  };
  const setElement = (key: string, next: ElementStyle | null) => {
    if (!design) return;
    const prev = design.arrange ?? { order: [], offsets: {} };
    const styles = { ...prev.styles };
    if (next) styles[key] = next;
    else delete styles[key];
    update({ style: { design: { ...design, arrange: { ...prev, styles } } } });
  };
  const reset = () => {
    if (!design) return;
    update({ style: { design: { ...design, arrange: { order: design.arrange?.order ?? [], offsets: {} } } } });
  };

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3 p-4 sm:p-6 lg:py-8" data-flash={flash?.target}>
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{t("livePreview")}</h2>
        <span className="text-xs text-neutral-500">{t(isPaid(expose) ? "previewClean" : "previewWatermarked")}</span>
      </div>
      <PreviewViewer
        expose={expose}
        region={region}
        brand={brand}
        focusKind={FOCUS[step]}
        jump={flash ? { kind: flash.target === "logo-cover" ? "cover" : "facts", n: flash.n } : undefined}
        onArrange={canMove && moving ? onArrange : undefined}
        onPick={
          canMove && editing && !moving
            ? (hit) => {
                setPicked(hit ? `${hit.pageId}.${hit.block}` : null);
                setPickedColor(hit?.color ?? null);
              }
            : undefined
        }
        picked={picked}
      />
      {canMove ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Button
              variant={editing && !moving ? "default" : "outline"}
              size="sm"
              className="flex-1"
              aria-pressed={editing && !moving}
              onClick={() => {
                setEditing(moving ? true : !editing);
                setMoving(false);
                setPicked(null);
              }}
            >
              <MousePointerClick aria-hidden="true" />
              {t("element.edit")}
            </Button>
            <Button
              variant={moving ? "default" : "outline"}
              size="sm"
              className="flex-1"
              aria-pressed={moving}
              onClick={() => {
                setMoving((v) => !v);
                setPicked(null);
              }}
            >
              <Move aria-hidden="true" />
              {t("arrange.move")}
            </Button>
          </div>
          {moved ? (
            <Button variant="ghost" size="sm" className="w-full" onClick={reset}>
              {t("arrange.reset")}
            </Button>
          ) : null}
          {moving ? <p className="text-xs text-muted-foreground">{t("arrange.hint")}</p> : null}
          {editing && !moving && !picked ? <p className="text-xs text-muted-foreground">{t("element.hint")}</p> : null}
          {editing && !moving && picked && design ? (
            <ElementEditor
              key={picked}
              block={picked.split(".")[1]}
              value={design.arrange?.styles?.[picked] ?? {}}
              palette={design.palette}
              currentColor={pickedColor}
              onChange={(next) => setElement(picked, next)}
              onReset={() => setElement(picked, null)}
              onClose={() => setPicked(null)}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
