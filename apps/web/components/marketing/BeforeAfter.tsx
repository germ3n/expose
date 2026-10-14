"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { MoveHorizontal } from "lucide-react";
import { sitePages } from "@/lib/demo/examples";
import { ExamplePage } from "./ExamplePage";
import { Section, SectionHead } from "./Section";

const ROWS = ["r1", "r2", "r3", "r4", "r5", "r6"] as const;

/** Draggable before/after comparison: plain data sheet vs. the finished exposé. */
export function BeforeAfter() {
  const t = useTranslations("landing.beforeAfter");
  const after = sitePages(useLocale()).after; // the data sheet in the messages is this example's data
  const [pos, setPos] = useState(50);
  const stageRef = useRef<HTMLDivElement>(null);
  const autoplay = useRef<ReturnType<typeof animate> | null>(null);
  const inView = useInView(stageRef, { amount: 0.5, once: true });

  /** Once the section is on screen the divider sweeps right, left, back to the middle (~3 s). */
  useEffect(() => {
    if (!inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    autoplay.current = animate(0, 1, {
      duration: 3,
      delay: 0.5,
      ease: "easeInOut",
      onUpdate: (v) => setPos(50 + 30 * Math.sin(v * Math.PI * 2)),
    });
    return () => autoplay.current?.stop();
  }, [inView]);
  const stopAutoplay = () => autoplay.current?.stop();

  return (
    <Section id="vergleich" tone="subtle">
      <SectionHead title={t("title")} center />
      <div
        ref={stageRef}
        onPointerDown={stopAutoplay}
        onKeyDown={stopAutoplay}
        className="relative mx-auto aspect-[3/4] max-w-[1180px] overflow-hidden rounded-xl bg-background shadow-md select-none sm:aspect-[16/10]"
        style={{ ["--pos" as string]: `${pos}%` }}
      >
        {/* before: plain data sheet */}
        <div className="absolute inset-0 grid place-items-center bg-neutral-200 p-[4%]">
          <div className="h-full w-full max-w-[420px] bg-background p-5 font-serif text-[13px] text-neutral-800 shadow-sm">
            <p className="mb-3 text-base font-bold">{t("sheetTitle")}</p>
            <table className="w-full border-collapse">
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r}>
                    <td className="border border-neutral-400 px-2 py-1">{t(`rows.${r}.k`)}</td>
                    <td className="border border-neutral-400 px-2 py-1">{t(`rows.${r}.v`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {/* after: the finished brochure */}
        <div className="absolute inset-0 grid place-items-center bg-sand-100 p-[3%]" style={{ clipPath: "inset(0 0 0 var(--pos))" }}>
          <div className="grid h-full w-full max-w-[640px] grid-cols-2 items-center gap-[3%]">
            {after.map((p) => (
              <ExamplePage key={`${p.slug}-${p.page}`} page={p} />
            ))}
          </div>
        </div>
        <span className="absolute top-4 left-4 z-[3] rounded-full bg-background/90 px-2.5 py-1.5 font-mono text-[11px] tracking-wide text-neutral-600 uppercase shadow-sm">
          {t("before")}
        </span>
        <span className="absolute top-4 right-4 z-[3] rounded-full bg-emph px-2.5 py-1.5 font-mono text-[11px] tracking-wide text-emph-foreground uppercase">
          {t("after")}
        </span>
        <div className="pointer-events-none absolute inset-y-0 z-[4] w-0.5 -translate-x-1/2 bg-ziegel-500" style={{ left: "var(--pos)" }} />
        <div
          className="pointer-events-none absolute top-1/2 z-[5] grid size-[52px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ziegel-500 text-neutral-950"
          style={{ left: "var(--pos)" }}
        >
          <MoveHorizontal aria-hidden="true" />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={t("slider")}
          className="absolute inset-0 z-[6] size-full cursor-ew-resize opacity-0"
        />
      </div>
      <p className="mx-auto mt-5 max-w-[1180px] text-sm text-neutral-600">{t("caption")}</p>
    </Section>
  );
}
