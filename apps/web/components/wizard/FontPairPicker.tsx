"use client";

import { useTranslations } from "next-intl";
import { FONT_PAIRS } from "@/lib/expose/font-pairs";
import { cn } from "@/lib/utils";

/** Curated heading + body font pairs (professional typefaces only), shown in their own fonts. */
export function FontPairPicker({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (id: string) => void;
}) {
  const t = useTranslations("wizard.design.fonts");
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("label")}>
      {FONT_PAIRS.map((p) => {
        const active = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(p.id)}
            className={cn(
              "flex flex-col gap-1 rounded-lg p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
            )}
          >
            <span className="text-2xl leading-tight" style={{ fontFamily: `var(${p.headingVar}), ${p.headingFallback}` }}>
              {t("sampleHeading")}
            </span>
            <span className="text-sm text-muted-foreground" style={{ fontFamily: `var(${p.bodyVar}), sans-serif` }}>
              {t("sampleBody")}
            </span>
            <span className="mt-1 font-mono text-[11px] text-neutral-500">
              {p.heading} + {p.body}
            </span>
          </button>
        );
      })}
    </div>
  );
}
