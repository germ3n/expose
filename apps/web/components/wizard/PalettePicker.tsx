"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Palette } from "@/lib/types";
import {
  PALETTE_KEYS,
  PALETTE_PRESETS,
  generatePalette,
  palettesEqual,
  isHexColor,
} from "@/lib/expose/palette";
import { ColorField } from "@/components/common/ColorField";
import { FormField } from "@/components/common/FormField";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

type Mode = "preset" | "brand" | "custom";

function Swatches({ palette, className }: { palette: Palette; className?: string }) {
  return (
    <span className={cn("flex overflow-hidden rounded-md", className)} aria-hidden="true">
      {PALETTE_KEYS.map((k) => (
        <span key={k} className="h-full flex-1" style={{ background: palette[k] }} />
      ))}
    </span>
  );
}

/**
 * Three ways to set the exposé colors: preset palette, brand color (palette is generated),
 * or all five colors individually.
 */
export function PalettePicker({
  palette,
  brandColor,
  disabled,
  onChange,
}: {
  palette: Palette;
  /** Brand color from the profile (initial value of the brand mode). */
  brandColor?: string | null;
  disabled?: boolean;
  onChange: (p: Palette) => void;
}) {
  const t = useTranslations("wizard.design.colors");
  const [mode, setMode] = useState<Mode>(() =>
    PALETTE_PRESETS.some((p) => palettesEqual(p.palette, palette)) ? "preset" : "custom",
  );
  const [brand, setBrand] = useState(brandColor && isHexColor(brandColor) ? brandColor : palette.primary);

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        value={[mode]}
        onValueChange={(v) => v[0] && setMode(v[0] as Mode)}
        variant="outline"
        aria-label={t("mode")}
        className="flex-wrap"
      >
        {(["preset", "brand", "custom"] as const).map((m) => (
          <ToggleGroupItem key={m} value={m} disabled={disabled}>
            {t(m)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {mode === "preset" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label={t("preset")}>
          {PALETTE_PRESETS.map((p) => {
            const active = palettesEqual(p.palette, palette);
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => onChange(p.palette)}
                className={cn(
                  "flex flex-col gap-2 rounded-lg p-2 text-left text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
                )}
              >
                <Swatches palette={p.palette} className="h-8" />
                {t(`presets.${p.id}` as never)}
              </button>
            );
          })}
        </div>
      ) : null}

      {mode === "brand" ? (
        <div className="flex flex-col gap-3">
          <FormField label={t("brandColor")} htmlFor="brand-color" hint={t("brandHint")}>
            <ColorField
              id="brand-color"
              value={brand}
              disabled={disabled}
              aria-label={t("brandColor")}
              onChange={(hex) => {
                setBrand(hex);
                const gen = generatePalette(hex);
                if (gen) onChange(gen);
              }}
            />
          </FormField>
          <Swatches palette={palette} className="h-10" />
        </div>
      ) : null}

      {mode === "custom" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {PALETTE_KEYS.map((k) => (
            <FormField key={k} label={t(`keys.${k}`)} htmlFor={`pal-${k}`}>
              <ColorField
                id={`pal-${k}`}
                value={palette[k]}
                disabled={disabled}
                aria-label={t(`keys.${k}`)}
                onChange={(hex) => onChange({ ...palette, [k]: hex })}
              />
            </FormField>
          ))}
        </div>
      ) : null}
    </div>
  );
}
