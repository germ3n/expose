"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useErrorMessage } from "@/lib/queries";
import type { DesignSpec, Expose, Profile, Style } from "@/lib/types";
import { DesignThumb } from "@/components/expose/DesignThumb";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { cn } from "@/lib/utils";

const OTHERS = 9;

/**
 * Ten designs to choose from: the exposé's current design plus nine fresh procedural suggestions
 * (generating them takes about 50 ms). "New suggestions" replaces the nine; the pick is stored immediately.
 */
export function DesignPicker({
  expose,
  brand,
  current,
  disabled,
  onSelected,
  actions,
}: {
  expose: Expose;
  brand?: Profile | null;
  current: DesignSpec | null;
  disabled?: boolean;
  onSelected?: (style: Style) => void;
  /** Extra buttons shown on the same line as "New suggestions" (e.g. the wizard's continue button). */
  actions?: ReactNode;
}) {
  const t = useTranslations("wizard.design");
  const errMsg = useErrorMessage();
  // The cards on screen are a stable list: picking one only moves the highlight, it never reshuffles or drops cards.
  const [shown, setShown] = useState<DesignSpec[]>(current ? [current] : []);
  const [selected, setSelected] = useState<DesignSpec | null>(current);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  // the design that stays as first card when new suggestions replace the others
  const [keep, setKeep] = useState<DesignSpec | null>(current);

  // one request per "round"; the first round runs on mount, "New suggestions" starts the next
  useEffect(() => {
    let active = true;
    api
      .designOptions(expose.id, OTHERS)
      .then((opts) => {
        if (!active) return;
        // keep the selected design as the first card and fill the rest with the fresh suggestions
        const fresh = opts.filter((o) => o.seed !== keep?.seed);
        setShown((keep ? [keep, ...fresh] : fresh).slice(0, OTHERS + 1));
      })
      .catch((e) => active && toast.error(errMsg(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // errMsg is stable enough; the options only depend on the exposé id and the round
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expose.id, round]);

  const more = () => {
    setLoading(true);
    setKeep(selected);
    setRound((r) => r + 1);
  };

  const choose = async (spec: DesignSpec) => {
    if (disabled || saving || spec.seed === selected?.seed) return;
    setSaving(spec.seed);
    try {
      const style = await api.selectDesign(expose.id, spec);
      setSelected(style.design ?? spec);
      onSelected?.(style);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(null);
    }
  };

  const cards = shown;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label={t("pickerLabel")}>
        {cards.map((d) => {
          const isSelected = d.seed === selected?.seed;
          return (
            <button
              key={d.seed}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled || !!saving}
              onClick={() => void choose(d)}
              className={cn(
                "group flex flex-col gap-2 rounded-xl border bg-background p-2 text-left transition-shadow focus-visible:ring-2 focus-visible:ring-ring",
                isSelected ? "border-foreground shadow-md" : "border-border hover:shadow-md",
              )}
            >
              <div className="relative grid grid-cols-2 gap-1.5">
                <DesignThumb design={d} kind="cover" expose={expose} brand={brand} />
                <DesignThumb design={d} kind="facts" expose={expose} brand={brand} />
                {saving === d.seed ? (
                  <span className="absolute inset-0 grid place-items-center rounded bg-background/70">
                    <Spinner />
                  </span>
                ) : null}
              </div>
              <span className="flex items-center justify-between gap-2 px-1 pb-0.5 text-xs">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="flex overflow-hidden rounded-sm" aria-hidden="true">
                    {[d.palette.dark, d.palette.accent, d.palette.panel, d.palette.paper].map((c, i) => (
                      <span key={i} className="h-3.5 w-3.5 border-y border-black/5" style={{ background: c }} />
                    ))}
                  </span>
                  <span className="truncate font-medium">{d.name}</span>
                </span>
                {isSelected ? (
                  <span className="flex shrink-0 items-center gap-1 text-foreground">
                    <Check className="size-3.5" aria-hidden="true" />
                    {t("pickerSelected")}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
        {loading && cards.length < OTHERS + 1
          ? Array.from({ length: OTHERS + 1 - cards.length }).map((_, i) => (
              <div key={`sk-${i}`} className="aspect-[3/2.4] animate-pulse rounded-xl bg-neutral-100" aria-hidden="true" />
            ))
          : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={more} disabled={loading || disabled}>
          {loading ? <Spinner /> : <RefreshCw aria-hidden="true" />}
          {t("pickerMore")}
        </Button>
        {actions}
      </div>
    </div>
  );
}
