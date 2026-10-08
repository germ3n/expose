import { ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/common/LinkButton";
import { cn } from "@/lib/utils";

/**
 * The primary "Jetzt Exposé erstellen" button. Links to /start, which sends signed-in users to
 * the wizard and everyone else to registration. `style` preselects a layout style.
 */
export function StartCta({
  label,
  style,
  size = "lg",
  variant = "default",
  className,
  arrow = true,
}: {
  label: string;
  style?: string;
  size?: "default" | "lg";
  variant?: "default" | "outline" | "secondary";
  className?: string;
  arrow?: boolean;
}) {
  return (
    <LinkButton
      href={style ? `/start?style=${style}` : "/start"}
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
