"use client";

import { useTranslations } from "next-intl";
import type { LayoutStyle, Palette } from "@/lib/types";
import { SamplePage } from "@/components/expose/SamplePage";
import { cn } from "@/lib/utils";

/** Selectable layout style with a live miniature of the real template. */
export function StyleCard({
  layout,
  selected,
  suggested,
  disabled,
  palette,
  fonts,
  onSelect,
}: {
  layout: LayoutStyle;
  selected: boolean;
  suggested?: boolean;
  disabled?: boolean;
  palette?: Palette;
  fonts?: string;
  onSelect: () => void;
}) {
  const t = useTranslations("wizard.design");
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-2 rounded-xl p-2 text-left outline-none transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
        selected ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
      )}
    >
      <SamplePage layout={layout} palette={palette} fonts={fonts} shadow={false} />
      <div className="flex items-center justify-between gap-2 px-1 pb-1">
        <div>
          <div className="text-sm font-medium">{t(`layouts.${layout}.name`)}</div>
          <div className="text-xs text-muted-foreground">{t(`layouts.${layout}.text`)}</div>
        </div>
        {suggested ? (
          <span className="shrink-0 rounded-full bg-ziegel-100 px-2 py-0.5 text-[11px] font-medium text-ziegel-700">
            {t("suggested")}
          </span>
        ) : null}
      </div>
    </button>
  );
}
