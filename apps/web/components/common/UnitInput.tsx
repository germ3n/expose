import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Text input with a unit/currency suffix inside the field (e.g. "EUR", "m²"). */
export const UnitInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<"input"> & { unit?: string; wrapperClassName?: string }
>(function UnitInput({ unit, className, wrapperClassName, ...props }, ref) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <Input ref={ref} className={cn(unit ? "pr-12" : undefined, className)} {...props} />
      {unit ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
        >
          {unit}
        </span>
      ) : null}
    </div>
  );
});
