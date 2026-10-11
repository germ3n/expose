import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";

/** Brand mark (page with a folded corner in Ziegel). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 32" aria-hidden="true" className={cn("h-[22px] w-auto", className)}>
      <path
        d="M3 0H15L24 9V29A3 3 0 0 1 21 32H3A3 3 0 0 1 0 29V3A3 3 0 0 1 3 0Z"
        className="fill-neutral-950"
      />
      <path d="M15 0V6A3 3 0 0 0 18 9H24Z" className="fill-ziegel-500" />
    </svg>
  );
}

/** Logo with link to the start page. `inverse` renders light text for dark surfaces. */
export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="expose.ai"
      className={cn(
        "inline-flex items-center gap-2 font-heading text-xl font-semibold tracking-[-0.035em]",
        inverse ? "text-emph-foreground" : "text-neutral-950",
        className,
      )}
    >
      <LogoMark className={inverse ? "[&_path:first-child]:fill-emph-foreground" : undefined} />
      <span>
        expose<span className="text-ziegel-500">.</span>ai
      </span>
    </Link>
  );
}
