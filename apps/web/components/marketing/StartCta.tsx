import { ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/common/LinkButton";
import { cn } from "@/lib/utils";

/**
 * The primary "Create planning packet" button. Links to /start, which sends signed-in users to
 * the wizard and everyone else to registration. `design` starts the draft with one of the showcase designs
 * (lib/demo/showcase-designs.ts); `style` is the legacy layout-style preselect.
 */
export function StartCta({
  label,
  style,
  design,
  size = "lg",
  variant = "default",
  className,
  arrow = true,
}: {
  label: string;
  style?: string;
  design?: string;
  size?: "default" | "lg";
  variant?: "default" | "outline" | "secondary";
  className?: string;
  arrow?: boolean;
}) {
  return (
    <LinkButton
      href={design ? `/start?design=${encodeURIComponent(design)}` : style ? `/start?style=${style}` : "/start"}
      size={size}
      variant={variant}
      className={cn("group", className)}
      prefetch={false}
    >
      {label}
      {arrow ? <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" /> : null}
    </LinkButton>
  );
}
