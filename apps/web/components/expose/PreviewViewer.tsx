"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Expose, Profile, RegionConfig } from "@/lib/types";
import { buildExposeModel, type PageKind } from "@/lib/expose/model";
import { blockOf, editableKind } from "@/lib/expose/arrange";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMapsConsent } from "@/lib/maps-consent";
import { ExposeScope } from "./ExposeScope";
import { ExternalMaps } from "./ExternalMaps";
import { ScaledPage } from "./ScaledPage";
import { renderPage } from "./renderPage";

/**
 * Browser view of the exposé as A4 pages. Watermarked until the exposé is paid for (status purchased or
 * downloaded). There is intentionally no `watermark` prop: the state comes from the exposé itself.
 *
 *  - layout "single": one page at a time with prev/next (wizard live preview)
 *  - layout "stack":  all pages below each other (review & buy step)
 */
export function isPaid(expose: Pick<Expose, "status">): boolean {
  return expose.status === "purchased" || expose.status === "downloaded";
}

export function PreviewViewer({
  expose,
  region,
  brand,
  layout = "single",
  focusKind,
  jump,
  onArrange,
  onPick,
  picked,
  className,
}: {
  expose: Expose;
  region?: RegionConfig | null;
  brand?: Partial<Profile> | null;
  layout?: "single" | "stack";
  /** Jump to the first page of this kind when it changes (e.g. location page in step 2). */
  focusKind?: PageKind;
  /** Jump to the first page of `kind` every time `n` changes (e.g. to show where an uploaded logo is used). */
  jump?: { kind: PageKind; n: number };
  /** When set, text blocks of the current page can be dragged; called with the new offset in mm. */
  onArrange?: (pageId: string, block: string, x: number, y: number) => void;
  /** When set, a click on an element of the page picks it for editing (null: a click beside every element). */
  onPick?: (hit: { pageId: string; block: string; color: string | null } | null) => void;
  /** The picked element, "<page id>.<block>"; it is outlined while it is on the shown page. */
  picked?: string | null;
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

  const [seenJump, setSeenJump] = useState(jump?.n);
  if (jump && seenJump !== jump.n) {
    setSeenJump(jump.n);
    setIndex(Math.max(0, model.pages.findIndex((p) => p.kind === jump.kind)));
  }

  const current = Math.min(index, total - 1);
  const drag = useRef<{
    el: HTMLElement;
    pid: string;
    key: string;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    mm: number;
    x: number;
    y: number;
  } | null>(null);
  const offsets = model.design?.arrange?.offsets;

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!onArrange || !(e.target instanceof Element)) return;
    const hit = blockOf(e.target);
    const page = e.target.closest<HTMLElement>(".x2-page");
    if (!hit || !page?.dataset.pid) return;
    const o = offsets?.[`${page.dataset.pid}.${hit.key}`] ?? { x: 0, y: 0 };
    drag.current = {
      el: hit.el,
      pid: page.dataset.pid,
      key: hit.key,
      sx: e.clientX,
      sy: e.clientY,
      ox: o.x,
      oy: o.y,
      mm: 210 / page.getBoundingClientRect().width,
      x: o.x,
      y: o.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.x = Math.max(-70, Math.min(70, Math.round((d.ox + (e.clientX - d.sx) * d.mm) * 10) / 10));
    d.y = Math.max(-90, Math.min(90, Math.round((d.oy + (e.clientY - d.sy) * d.mm) * 10) / 10));
    d.el.style.translate = `${d.x}mm ${d.y}mm`;
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !onArrange) return;
    if (Math.abs(d.x - d.ox) >= 0.2 || Math.abs(d.y - d.oy) >= 0.2) onArrange(d.pid, d.key, d.x, d.y);
    window.setTimeout(() => {
      d.el.style.translate = "";
    }, 80);
  };
  const pick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!onPick || !(e.target instanceof Element)) return;
    const page = e.target.closest<HTMLElement>(".x2-page");
    // the innermost element that has properties to edit (pictures have none)
    let el: Element | null = e.target;
    let hit = blockOf(el);
    while (hit && editableKind(hit.key) === "none") {
      el = hit.el.parentElement;
      hit = el ? blockOf(el) : null;
    }
    if (!hit || !page?.dataset.pid) return onPick(null);
    // its current text colour as #rrggbb, so the editor starts from what is on the page
    const rgb = getComputedStyle(hit.el).color.match(/\d+/g)?.slice(0, 3).map(Number);
    const color = rgb?.length === 3 ? `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}` : null;
    onPick({ pageId: page.dataset.pid, block: hit.key, color });
  };
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // mark the picked element in the rendered page (the page markup itself knows nothing about editing)
    const root = stage.current;
    if (!root) return;
    root.querySelectorAll("[data-picked]").forEach((n) => n.removeAttribute("data-picked"));
    const [pid, block] = (picked ?? "").split(".");
    if (onPick && pid && block) root.querySelector(`.x2-page[data-pid="${pid}"] [data-b="${block}"]`)?.setAttribute("data-picked", "");
  });
  const opts = { watermark: !isPaid(expose), region: expose.region };
  const maps = useMapsConsent(); // the real map image comes from Google: only after the user allowed it

  if (layout === "stack") {
    return (
      <ExposeScope model={model} mode="screen" className={cn("flex flex-col gap-6", className)} appChrome>
        <ExternalMaps allowed={maps}>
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
        </ExternalMaps>
      </ExposeScope>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)} data-app-chrome>
      <div
        ref={stage}
        className={cn("w-full", onArrange && "xp-arranging", onPick && "xp-editing")}
        onClick={pick}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <ExposeScope model={model} mode="screen">
          <ExternalMaps allowed={maps}>
            <ScaledPage>{renderPage(model, model.pages[current], current, opts)}</ScaledPage>
          </ExternalMaps>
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
