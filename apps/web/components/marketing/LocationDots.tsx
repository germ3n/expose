"use client";

import { motion } from "motion/react";
import { DEMO_LOCATION } from "@/lib/demo/sample";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { SPRING_POP, STAGGER } from "@/lib/motion";

/** Demo map: the home marker lands first, then every POI dot pops in one after another. */
export function LocationDots() {
  const dots = DEMO_LOCATION.categories.flatMap((c, ci) =>
    c.items.map((it, ii) => ({
      key: `${ci}-${ii}`,
      color: CATEGORY_COLOR_VAR[c.key],
      left: `${50 + ((it.lng ?? 0) - DEMO_LOCATION.lng) * 6000}%`,
      top: `${50 - ((it.lat ?? 0) - DEMO_LOCATION.lat) * 9000}%`,
    })),
  );
  const pop = (i: number) => ({
    initial: { scale: 0, opacity: 0 },
    whileInView: { scale: 1, opacity: 1 },
    viewport: { once: true, amount: 0.6 },
    transition: { ...SPRING_POP, delay: 0.2 + i * STAGGER.dot },
  });
  return (
    <div className="relative aspect-[16/11] overflow-hidden rounded-lg bg-sand-100 shadow-sm">
      <motion.span
        className="absolute top-1/2 left-1/2 z-[1] size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-background bg-neutral-950 shadow-md"
        {...pop(0)}
      />
      {dots.map((d, i) => (
        <motion.span
          key={d.key}
          className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-background shadow-sm"
          style={{ background: d.color, left: d.left, top: d.top }}
          {...pop(i + 1)}
        />
      ))}
    </div>
  );
}
