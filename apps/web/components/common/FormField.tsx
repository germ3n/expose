import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

/**
 * Label + control + hint + error. Pass the control as children and give it the same
 * `id` as `htmlFor`. `adornment` renders to the right of the label (e.g. a source badge).
 */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  adornment,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  adornment?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-[13px]">
          <span>
            {label}
            {required ? (
              <span className="ml-0.5 text-ziegel-600" aria-hidden="true">
                *
              </span>
            ) : null}
          </span>
        </Label>
        {adornment}
      </div>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs text-status-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
