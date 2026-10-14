import { ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/common/LinkButton";
import { cn } from "@/lib/utils";

/**
 * The primary "Create a CV" button. Links to /start, which sends signed-in users to
 * the editor and everyone else to registration.
 */
export function StartCta({
  label,
  size = "lg",
  variant = "default",
  className,
  arrow = true,
}: {
  label: string;
  size?: "default" | "lg";
  variant?: "default" | "outline" | "secondary";
  className?: string;
  arrow?: boolean;
}) {
  return (
    <LinkButton
      href="/start"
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
