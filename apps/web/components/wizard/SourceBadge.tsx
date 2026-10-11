"use client";

import { useTranslations } from "next-intl";
import type { FieldSource } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Marks where a value came from (PDF / listing page / AI). Manual input shows no badge. */
export function SourceBadge({ source, className }: { source: FieldSource | undefined; className?: string }) {
  const t = useTranslations("wizard.source");
  if (!source || source === "manual") return null;
  return (
    <span
      title={t(`${source}Hint`)}
      className={cn(
        "rounded-full px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase",
        source === "pdf" || source === "web" ? "bg-status-info-bg text-status-info" : "bg-ziegel-100 text-ziegel-700",
        className,
      )}
    >
      {t(source)}
    </span>
  );
}
