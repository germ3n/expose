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
  /** Small text next to the price, e.g. "netto pro Exposé". */
  priceNote?: string;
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
      {badge ? (
        <span className="absolute top-5 right-5 rounded-full bg-ziegel-500 px-2.5 py-1 font-mono text-[11px] tracking-wide text-neutral-950 uppercase">
          {badge}
        </span>
      ) : null}
      <div className="flex flex-col gap-1">
        <h3 className="text-xl">{name}</h3>
        {audience ? <p className={cn("text-sm", featured ? "text-emph-foreground/70" : "text-muted-foreground")}>{audience}</p> : null}
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-2">
          <span className="font-heading text-5xl leading-none font-light tracking-[-0.04em] tabular-nums">{price}</span>
          {priceNote ? <span className={cn("text-sm", featured ? "text-emph-foreground/70" : "text-muted-foreground")}>{priceNote}</span> : null}
        </div>
        {perExpose ? (
          <span className={cn("text-xs", featured ? "text-emph-foreground/70" : "text-muted-foreground")}>{perExpose}</span>
        ) : null}
      </div>
      <ul className={cn("flex flex-col gap-2 text-sm sm:gap-2.5", featured ? "text-emph-foreground/80" : "text-neutral-600")}>
        {features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-ziegel-500" aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-2 [&>*]:w-full">{cta}</div>
    </article>
  );
}
