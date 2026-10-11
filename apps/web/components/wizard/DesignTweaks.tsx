"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { DesignSpec } from "@/lib/types";
import { FONT_CATALOG, FONT_PAIRINGS, fontStack } from "@/lib/expose/font-catalog";
import { ColorField } from "@/components/common/ColorField";
import { FormField } from "@/components/common/FormField";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const COLOR_KEYS = ["accent", "ink", "paper", "panel", "dark"] as const;

/**
 * Hand-tweaks of a generated design: its five colours and the heading/body typefaces.
 * Everything else (composition, rhythm, shapes) stays as generated; the server repairs the result
 * (contrast, weights, pairing) so a tweak can never make the brochure unreadable.
 */
export function DesignTweaks({
  design,
  disabled,
  onChange,
}: {
  design: DesignSpec;
  disabled?: boolean;
  onChange: (next: DesignSpec) => void;
}) {
  const t = useTranslations("wizard.design.tweaks");
  // the design as it was generated, to offer a way back (only while this component is mounted)
  const [original] = useState(design);
  const bodies = (FONT_PAIRINGS[design.type.heading] ?? []).filter((id) => FONT_CATALOG[id]);
  const changed = JSON.stringify([design.palette, design.type.heading, design.type.body]) !==
    JSON.stringify([original.palette, original.type.heading, original.type.body]);

  const setHeading = (id: string) => {
    const allowed = FONT_PAIRINGS[id] ?? [];
    const body = allowed.includes(design.type.body) ? design.type.body : (allowed.find((b) => b === id) ?? allowed[0] ?? design.type.body);
    onChange({ ...design, type: { ...design.type, heading: id, body } });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COLOR_KEYS.map((k) => (
          <FormField key={k} label={t(`colors.${k}`)} htmlFor={`dz-${k}`}>
            <ColorField
              id={`dz-${k}`}
              value={design.palette[k]}
              disabled={disabled}
              aria-label={t(`colors.${k}`)}
              onChange={(hex) => onChange({ ...design, palette: { ...design.palette, [k]: hex } })}
            />
          </FormField>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t("heading")}</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={t("heading")}>
          {Object.entries(FONT_CATALOG).map(([id, f]) => {
            const active = id === design.type.heading;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => setHeading(id)}
                className={cn(
                  "truncate rounded-lg px-3 py-2 text-left text-lg leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
                )}
                style={{ fontFamily: fontStack(f) }}
              >
                {f.family}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t("body")}</span>
        <p className="text-xs text-muted-foreground">{t("bodyHint")}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={t("body")}>
          {bodies.map((id) => {
            const f = FONT_CATALOG[id];
            const active = id === design.type.body;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => onChange({ ...design, type: { ...design.type, body: id } })}
                className={cn(
                  "truncate rounded-lg px-3 py-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
                )}
                style={{ fontFamily: fontStack(f) }}
              >
                {f.family}
              </button>
            );
          })}
        </div>
      </div>

      {changed && !disabled ? (
        <div>
          <Button variant="ghost" onClick={() => onChange({ ...design, palette: original.palette, type: { ...design.type, heading: original.type.heading, body: original.type.body } })}>
            {t("reset")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
