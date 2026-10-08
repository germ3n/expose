import { cn } from "@/lib/utils";

/** Centered empty/placeholder block with optional icon and action. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-strong px-6 py-14 text-center",
        className,
      )}
    >
      {icon ? <div className="text-neutral-400">{icon}</div> : null}
      <h3 className="text-lg">{title}</h3>
      {description ? <p className="max-w-md text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}
