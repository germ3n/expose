"use client";

import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { StepState } from "@/lib/expose/fields";
import { cn } from "@/lib/utils";

/**
 * Numbered step circles (1-6) with labels. Every step is a plain link: free navigation.
 * Markers: check = complete, amber dot = missing required data, plain number = still open.
 */
export function Stepper({
  exposeId,
  current,
  states,
}: {
  exposeId: string;
  current: number;
  states: Record<number, StepState>;
}) {
  const t = useTranslations("wizard");
  return (
    <nav aria-label={t("stepsLabel")} className="min-w-0 overflow-x-auto">
      <ol className="flex items-center gap-1 px-1 py-1">
        {[1, 2, 3, 4, 5, 6].map((n, i) => {
          const state = states[n];
          const isCurrent = n === current;
          return (
            <li key={n} className="flex items-center gap-1">
              {i > 0 ? <span className="hidden h-px w-4 bg-border-strong sm:block" aria-hidden="true" /> : null}
              <Link
                href={`/wizard/${exposeId}/${n}`}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full py-1 pr-2 pl-1 text-[13px] font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isCurrent ? "text-neutral-950" : "text-neutral-500 hover:text-neutral-950",
                )}
              >
                <span
                  className={cn(
                    "relative grid size-7 place-items-center rounded-full text-[13px] transition-colors",
                    isCurrent
                      ? "bg-neutral-950 text-neutral-0 shadow-[0_0_0_2px_var(--surface-page),0_0_0_3.5px_var(--ziegel-500)]"
                      : state === "done"
                        ? "bg-neutral-950 text-neutral-0"
                        : "bg-background text-neutral-950 shadow-[inset_0_0_0_1px_var(--neutral-300)]",
                  )}
                >
                  {state === "done" && !isCurrent ? <Check className="size-3.5" aria-hidden="true" /> : n}
                  {state === "warn" ? (
                    <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-status-warning" />
                  ) : null}
                </span>
                <span className="hidden xl:inline">{t(`steps.${n}` as never)}</span>
                <span className="sr-only">
                  {t(`steps.${n}` as never)}
                  {state === "warn" ? `, ${t("stepMissing")}` : state === "done" ? `, ${t("stepDone")}` : ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
