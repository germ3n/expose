"use client";

import { useId } from "react";
import type { BillingInterval } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Monthly / yearly switch with a highlighted "2 months free" hint on the yearly option. */
export function BillingToggle({
  value,
  onChange,
  labels,
  className,
}: {
  value: BillingInterval;
  onChange: (v: BillingInterval) => void;
  labels: { month: string; year: string; yearHint: string; group: string };
  className?: string;
}) {
  const id = useId();
  const options: { v: BillingInterval; label: string }[] = [
    { v: "month", label: labels.month },
    { v: "year", label: labels.year },
  ];
  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3", className)}>
      <div role="radiogroup" aria-label={labels.group} className="flex rounded-full bg-neutral-100 p-1 sm:inline-flex">
        {options.map((o) => (
          <button
            key={o.v}
            id={`${id}-${o.v}`}
            type="button"
            role="radio"
            aria-checked={value === o.v}
            onClick={() => onChange(o.v)}
            className={cn(
              "h-9 flex-1 rounded-full px-4 text-sm font-medium transition-colors outline-none sm:flex-none focus-visible:ring-3 focus-visible:ring-ring/50",
              value === o.v ? "bg-background text-neutral-950 shadow-sm" : "text-neutral-600 hover:text-neutral-950",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <span className="rounded-full bg-ziegel-100 px-3 py-1 text-center text-xs font-medium text-ziegel-700">{labels.yearHint}</span>
    </div>
  );
}
