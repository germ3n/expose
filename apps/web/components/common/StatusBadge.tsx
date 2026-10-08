import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const statusBadge = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-neutral-100 text-neutral-700",
        info: "bg-status-info-bg text-status-info",
        success: "bg-status-success-bg text-status-success",
        warning: "bg-status-warning-bg text-status-warning",
        error: "bg-status-error-bg text-status-error",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

const dot = cva("size-1.5 rounded-full", {
  variants: {
    tone: {
      neutral: "bg-neutral-500",
      info: "bg-status-info",
      success: "bg-status-success",
      warning: "bg-status-warning",
      error: "bg-status-error",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export type StatusTone = NonNullable<VariantProps<typeof statusBadge>["tone"]>;

/** Small pill with a status dot. The label comes from the caller (translated). */
export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone?: StatusTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn(statusBadge({ tone }), className)}>
      <span className={dot({ tone })} aria-hidden="true" />
      {children}
    </span>
  );
}

export const EXPOSE_STATUS_TONE: Record<"draft" | "purchased" | "downloaded", StatusTone> = {
  draft: "warning",
  purchased: "info",
  downloaded: "success",
};
