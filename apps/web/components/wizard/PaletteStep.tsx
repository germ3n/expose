"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import type { DesignPalette, DesignPalettes } from "@/lib/types";
import { ColorField } from "@/components/common/ColorField";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SelectedMark, cardBorder } from "./SelectedMark";

const KEYS = ["accent", "dark", "paper", "panel", "ink"] as const;
const same = (a: DesignPalette, b: DesignPalette) => KEYS.every((k) => a[k].toLowerCase() === b[k].toLowerCase());

/** A small page in the palette's colours, so the choice is judged as a brochure and not as five squares. */
function Swatch({ p }: { p: DesignPalette }) {
  return (
    <span className="flex aspect-[5/3] w-full overflow-hidden rounded-md border border-black/5" aria-hidden="true">
      <span className="flex w-2/5 flex-col justify-end p-2" style={{ background: p.dark }}>
        <span className="h-1 w-6 rounded-full" style={{ background: p.accent }} />
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-2" style={{ background: p.paper }}>
        <span className="h-1.5 w-3/4 rounded-full" style={{ background: p.ink }} />
        <span className="h-1 w-1/2 rounded-full" style={{ background: p.accent }} />
        <span className="mt-auto h-4 w-full rounded-sm" style={{ background: p.panel }} />
      </span>
    </span>
  );
}

/**
 * First step of a new exposé: the client's colours. Ready-made palettes (the broker's own colours first), each
 * colour adjustable. The designs offered afterwards are all in this palette.
 */
export function PaletteStep({
  options,
  value,
  onChange,
}: {
  options: DesignPalettes;
  value: DesignPalette;
  onChange: (p: DesignPalette) => void;
}) {
  const t = useTranslations("wizard.new");
  const tc = useTranslations("wizard.design.tweaks.colors");
  const [editing, setEditing] = useState(false);
  const cards = [
    ...(options.own ? [{ name: t("paletteOwn"), palette: options.own }] : []),
    ...options.palettes.map((p) => ({ name: p.name, palette: p.palette })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={t("paletteTitle")}>
        {cards.map((c) => {
          const selected = same(c.palette, value);
          return (
            <button
              key={c.name}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(c.palette)}
              className={cn(
                "relative flex flex-col gap-2 rounded-xl bg-background p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                cardBorder(selected),
              )}
            >
              {selected ? <SelectedMark /> : null}
              <Swatch p={c.palette} />
              <span className="truncate px-1 pb-0.5 text-xs font-medium">{c.name}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="outline" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            <SlidersHorizontal aria-hidden="true" />
            {t("paletteAdjust")}
          </Button>
        </div>
        {editing ? (
          <div className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-2 lg:grid-cols-5">
            {KEYS.map((k) => (
              <div key={k} className="flex flex-col gap-1.5">
                <label htmlFor={`np-${k}`} className="text-[13px] font-medium">
                  {tc(k)}
                </label>
                <ColorField id={`np-${k}`} value={value[k]} aria-label={tc(k)} onChange={(hex) => onChange({ ...value, [k]: hex })} />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
