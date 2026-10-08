"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Expose, Profile, RegionConfig } from "@/lib/types";
import { buildExposeModel, type PageKind } from "@/lib/expose/model";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ExposeScope } from "./ExposeScope";
import { ScaledPage } from "./ScaledPage";
import { renderPage } from "./renderPage";

/**
 * Browser view of the exposé as A4 pages. ALWAYS watermarked: there is intentionally no
 * `watermark` prop. Paid, watermark-free output only exists as the backend-rendered PDF.
 *
 *  - layout "single": one page at a time with prev/next (wizard live preview)
 *  - layout "stack":  all pages below each other (review & buy step)
 */
export function PreviewViewer({
  expose,
  region,
  brand,
  layout = "single",
  focusKind,
  className,
}: {
  expose: Expose;
  region?: RegionConfig | null;
  brand?: Partial<Profile> | null;
  layout?: "single" | "stack";
  /** Jump to the first page of this kind when it changes (e.g. location page in step 2). */
  focusKind?: PageKind;
  className?: string;
}) {
  const t = useTranslations("preview");
  const model = useMemo(() => buildExposeModel(expose, { region, brand }), [expose, region, brand]);
  const total = model.pages.length;
  const [index, setIndex] = useState(0);

  const focusIndex = useMemo(
    () => (focusKind ? model.pages.findIndex((p) => p.kind === focusKind) : -1),
    [focusKind, model.pages],
  );

  const [seenFocus, setSeenFocus] = useState(focusKind);
  if (seenFocus !== focusKind) {
    // jump to the requested page only when the focus changes, not on every edit
    setSeenFocus(focusKind);
    if (focusKind) setIndex(Math.max(0, focusIndex));
  }

  const current = Math.min(index, total - 1);
  const opts = { watermark: true as const, region: expose.region };

  if (layout === "stack") {
    return (
      <ExposeScope model={model} mode="screen" className={cn("flex flex-col gap-6", className)} appChrome>
        {model.pages.map((spec, i) => (
          <figure
            key={i}
            className="m-0"
            aria-label={t("pageOf", { n: i + 1, total })}
            onContextMenu={(e) => e.preventDefault()}
          >
            <ScaledPage>{renderPage(model, spec, i, opts)}</ScaledPage>
            <figcaption className="mt-2 text-center font-mono text-xs text-muted-foreground">
              {t("pageOf", { n: i + 1, total })}
            </figcaption>
          </figure>
        ))}
      </ExposeScope>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)} data-app-chrome>
      <div className="w-full" onContextMenu={(e) => e.preventDefault()}>
        <ExposeScope model={model} mode="screen">
          <ScaledPage>{renderPage(model, model.pages[current], current, opts)}</ScaledPage>
        </ExposeScope>
      </div>
      <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setIndex(Math.max(0, current - 1))}
          disabled={current === 0}
          aria-label={t("previous")}
        >
          <ChevronLeft />
        </Button>
        <span aria-live="polite">{t("pageOf", { n: current + 1, total })}</span>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setIndex(Math.min(total - 1, current + 1))}
          disabled={current >= total - 1}
          aria-label={t("next")}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
