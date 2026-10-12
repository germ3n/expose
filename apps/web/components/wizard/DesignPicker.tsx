"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useErrorMessage } from "@/lib/queries";
import { useIsDesktop } from "@/lib/use-media";
import type { DesignPalette, DesignSpec, Expose, Profile, Style } from "@/lib/types";
import { DesignThumb } from "@/components/expose/DesignThumb";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { cn } from "@/lib/utils";
import { SelectedMark, cardBorder } from "./SelectedMark";

const COUNT = 6;
const samePalette = (a: DesignPalette, b: DesignPalette) => JSON.stringify(a).toLowerCase() === JSON.stringify(b).toLowerCase();

function Pages({ design, expose, brand, busy }: { design: DesignSpec; expose: Expose; brand?: Profile | null; busy: boolean }) {
  return (
    <div className="relative grid grid-cols-2 gap-1.5">
      <DesignThumb design={design} kind="cover" expose={expose} brand={brand} />
      <DesignThumb design={design} kind="facts" expose={expose} brand={brand} />
      {busy ? (
        <span className="absolute inset-0 grid place-items-center rounded bg-background/70">
          <Spinner />
        </span>
      ) : null}
    </div>
  );
}

function Caption({ design }: { design: DesignSpec }) {
  const p = design.palette;
  return (
    <span className="flex min-w-0 items-center gap-1.5 px-1 pb-0.5 text-xs">
      <span className="flex shrink-0 overflow-hidden rounded-sm" aria-hidden="true">
        {[p.dark, p.accent, p.panel, p.paper].map((c, i) => (
          <span key={i} className="h-3.5 w-3.5 border-y border-black/5" style={{ background: c }} />
        ))}
      </span>
      <span className="truncate font-medium">{design.name}</span>
    </span>
  );
}

/**
 * The designs to choose from, all in the client's palette and each with a different cover and page structure.
 * Desktop: a grid, a click selects. Phone: one design per slide with a "Use this design" button, so swiping
 * through them never changes the exposé by accident. The pick is stored immediately.
 */
export function DesignPicker({
  expose,
  brand,
  palette,
  current,
  onSelected,
}: {
  expose: Expose;
  brand?: Profile | null;
  palette: DesignPalette;
  current: DesignSpec | null;
  onSelected: (style: Style) => void;
}) {
  const t = useTranslations("wizard.new");
  const errMsg = useErrorMessage();
  const desktop = useIsDesktop();
  const [options, setOptions] = useState<DesignSpec[] | null>(null);
  const [selected, setSelected] = useState<DesignSpec | null>(current);
  const [saving, setSaving] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  // "New suggestions": every round is another set of six; the chosen design stays as the first card
  const [round, setRound] = useState(0);
  const [loading, setLoading] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(palette);

  const store = async (spec: DesignSpec) => {
    setSaving(spec.seed);
    try {
      const style = await api.selectDesign(expose.id, spec);
      setSelected(style.design ?? spec);
      onSelected(style);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(null);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .designOptions(expose.id, COUNT, palette, round)
      .then((fresh) => {
        if (!active) return;
        // the chosen design is always among the cards, also when it comes from an earlier round
        const kept = selected && !fresh.some((o) => o.seed === selected.seed) ? [{ ...selected, palette }] : [];
        const opts = [...kept, ...fresh].slice(0, COUNT);
        setOptions(opts);
        track.current?.scrollTo({ left: 0 });
        // the colours were changed after a design had been picked: keep the pick, in the new colours
        const again = opts.find((o) => o.seed === selected?.seed);
        if (again && selected && !samePalette(again.palette, selected.palette)) void store(again);
      })
      .catch((e) => active && toast.error(errMsg(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // the options depend on the exposé, the palette and the round only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expose.id, key, round]);

  const more = (
    <div>
      <Button
        variant="outline"
        disabled={loading || !!saving}
        onClick={() => {
          setLoading(true);
          setRound((r) => r + 1);
        }}
      >
        {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
        {t("moreDesigns")}
      </Button>
    </div>
  );

  const choose = (spec: DesignSpec) => {
    if (saving || spec.seed === selected?.seed) return;
    void store(spec);
  };

  if (!options) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: desktop ? COUNT : 1 }).map((_, i) => (
          <div key={i} className="aspect-[3/2.3] animate-pulse rounded-xl bg-neutral-100" />
        ))}
      </div>
    );
  }

  if (desktop) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" role="radiogroup" aria-label={t("layoutTitle")}>
          {options.map((d) => {
            const isSelected = d.seed === selected?.seed;
            return (
              <button
                key={d.seed}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={d.name}
                disabled={!!saving}
                onClick={() => choose(d)}
                className={cn(
                  "relative flex flex-col gap-2 rounded-xl bg-background p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  cardBorder(isSelected),
                )}
              >
                {isSelected ? <SelectedMark /> : null}
                <Pages design={d} expose={expose} brand={brand} busy={saving === d.seed} />
                <Caption design={d} />
              </button>
            );
          })}
        </div>
        {more}
      </div>
    );
  }

  const onScroll = () => {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    setSlide(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
  };
  const goTo = (i: number) =>
    (track.current?.children[i] as HTMLElement | undefined)?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={track}
        onScroll={onScroll}
        className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-roledescription="carousel"
        aria-label={t("layoutTitle")}
      >
        {options.map((d, i) => {
          const isSelected = d.seed === selected?.seed;
          return (
            <div
              key={d.seed}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${options.length}: ${d.name}`}
              className={cn(
                "relative flex w-[86%] shrink-0 snap-center flex-col gap-3 rounded-xl bg-background p-3",
                cardBorder(isSelected),
              )}
            >
              {isSelected ? <SelectedMark /> : null}
              <Pages design={d} expose={expose} brand={brand} busy={saving === d.seed} />
              <Caption design={d} />
              {isSelected ? null : (
                <Button className="mt-auto" disabled={!!saving} onClick={() => choose(d)}>
                  {t("useDesign")}
                </Button>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {options.map((d, i) => (
          <button
            key={d.seed}
            type="button"
            aria-label={`${i + 1} / ${options.length}`}
            aria-current={i === slide}
            onClick={() => goTo(i)}
            className={cn("size-2 rounded-full transition-colors", i === slide ? "bg-ziegel-500" : "bg-neutral-300")}
          />
        ))}
      </div>
      {more}
    </div>
  );
}
