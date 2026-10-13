import { cn } from "@/lib/utils";
import { Reveal, RevealWords } from "@/components/common/Reveal";

/** Landing page section wrapper: consistent spacing, container and tone. */
export function Section({
  id,
  tone = "default",
  className,
  innerClassName,
  children,
}: {
  id?: string;
  tone?: "default" | "subtle" | "dark";
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "py-14 sm:py-28 lg:py-36",
        tone === "subtle" && "bg-neutral-50",
        tone === "dark" && "band bg-emph text-emph-foreground",
        className,
      )}
    >
      <div className={cn("mx-auto w-full max-w-[var(--container-max)] px-5 sm:px-8 lg:px-10", innerClassName)}>{children}</div>
    </section>
  );
}

/** Eyebrow + headline + lead block at the top of a section. */
export function SectionHead({
  eyebrow,
  title,
  lead,
  center,
  inverse,
  className,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  center?: boolean;
  inverse?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex max-w-3xl flex-col gap-3 sm:mb-16 sm:gap-4", center && "mx-auto items-center text-center", className)}>
      {eyebrow ? (
        <span className={cn("inline-flex items-center gap-2 font-mono text-xs tracking-[0.08em] uppercase", inverse ? "text-neutral-400" : "text-neutral-500")}>
          <span className="size-1.5 rounded-[1px] bg-ziegel-500" aria-hidden="true" />
          {eyebrow}
        </span>
      ) : null}
      <h2 className="text-[clamp(30px,3.6vw,48px)] leading-[1.06] tracking-[-0.025em]">
        <RevealWords text={title} />
      </h2>
      {lead ? (
        <Reveal delay={0.25}>
          <p className={cn("max-w-[56ch] text-base sm:text-lg", inverse ? "text-emph-foreground/70" : "text-neutral-600")}>{lead}</p>
        </Reveal>
      ) : null}
    </div>
  );
}
