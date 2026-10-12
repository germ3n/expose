import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks the chosen card: a white check on the brand colour. Place it in a `relative` card. */
export function SelectedMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("absolute top-2 right-2 z-10 grid size-6 place-items-center rounded-md bg-ziegel-500 text-white shadow-sm", className)}
      aria-hidden="true"
    >
      <Check className="size-4" strokeWidth={3} />
    </span>
  );
}

/** Border of a selectable card (2px in both states so nothing shifts on selection). */
export const cardBorder = (selected: boolean) =>
  cn("border-2 transition-shadow", selected ? "border-ziegel-500 shadow-md" : "border-border hover:shadow-md");
