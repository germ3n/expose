"use client";

import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import type { SaveState } from "@/lib/wizard/context";
import { cn } from "@/lib/utils";

/** Autosave status next to the stepper. */
export function SaveIndicator({ state, locked }: { state: SaveState; locked?: boolean }) {
  const t = useTranslations("wizard.save");
  const key = locked ? "locked" : state === "idle" ? "saved" : state;
  return (
    <span className="flex items-center gap-1.5 text-xs whitespace-nowrap text-neutral-500" role="status" aria-live="polite">
      {state === "error" ? (
        <AlertCircle className="size-3.5 text-status-error" aria-hidden="true" />
      ) : (
        <span
          className={cn(
            "size-1.5 rounded-full",
            state === "saving" || state === "dirty" ? "animate-pulse bg-status-warning" : "bg-status-success",
          )}
          aria-hidden="true"
        />
      )}
      {t(key)}
    </span>
  );
}
