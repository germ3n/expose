import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A pricing column (single exposé or subscription plan). Pure presentation:
 * all texts are passed in. `featured` renders the dark, recommended variant.
 */
export function PlanCard({
  name,
  audience,
  price,
  priceNote,
  netNote,
  perExpose,
  features,
  badge,
  featured,
  cta,
  className,
}: {
  name: string;
  audience?: string;
  /** Main price text, e.g. "30 €" or "TBD". */
  price: string;
  /** Small text next to the price, e.g. "pro Exposé". */
  priceNote?: string;
  /** The net price for business customers, under the gross price, e.g. "30,00 € netto". */
  netNote?: string;
  perExpose?: string;
  features: string[];
  badge?: string;
  featured?: boolean;
  cta: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "relative flex flex-col gap-4 rounded-xl p-5 sm:gap-5 sm:p-7",
        featured ? "band bg-emph text-emph-foreground dark:ring-1 dark:ring-ziegel-500/60" : "bg-background shadow-sm",
        className,
      )}
    >
      {/* phones: name on the left, price on the right; from sm up everything is stacked */}
      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 sm:flex sm:flex-col sm:gap-5">
        <div className="flex flex-col gap-1">
          <h3 className="flex flex-wrap items-center gap-2 text-xl">
            {name}
            {badge ? (
              <span className="rounded-full bg-ziegel-500 px-2 py-0.5 font-mono text-[10px] tracking-wide text-neutral-950 uppercase sm:absolute sm:top-5 sm:right-5 sm:px-2.5 sm:py-1 sm:text-[11px]">
                {badge}
              </span>
            ) : null}
          </h3>
          {audience ? <p className={cn("text-sm", featured ? "text-emph-foreground/70" : "text-muted-foreground")}>{audience}</p> : null}
        </div>
        <div className="flex flex-col items-end gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
          <span className="font-heading text-4xl leading-none font-light tracking-[-0.04em] tabular-nums sm:text-5xl">{price}</span>
          {priceNote ? <span className={cn("text-xs sm:text-sm", featured ? "text-emph-foreground/70" : "text-muted-foreground")}>{priceNote}</span> : null}
        </div>
        {netNote ? <p className={cn("col-span-2 text-xs", featured ? "text-emph-foreground/60" : "text-muted-foreground")}>{netNote}</p> : null}
        {perExpose ? (
          <span className={cn("col-span-2 text-xs sm:-mt-4", featured ? "text-emph-foreground/70" : "text-muted-foreground")}>{perExpose}</span>
        ) : null}
      </div>
      <ul className={cn("flex flex-col gap-1.5 text-[13px] sm:gap-2.5 sm:text-sm", featured ? "text-emph-foreground/80" : "text-neutral-600")}>
        {features.map((f) => (
          <li key={f} className="flex gap-2 sm:gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-ziegel-500" aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
      <div className="mt-auto sm:pt-2 [&>*]:w-full">{cta}</div>
    </article>
  );
}
