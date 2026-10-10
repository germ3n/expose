"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";

const IMAGES = [
  "/brochures/rathaus-cover.webp",
  "/brochures/villa-cover.webp",
  "/brochures/rathaus-highlights.webp",
  "/brochures/villa-entrance.webp",
  "/brochures/villa-keyfacts.webp",
];
const VISIBLE = 3;
const INTERVAL_MS = 3500;

/** depth 0 = front card; deeper cards sit lower, smaller and slightly rotated. */
const POSE = [
  { scale: 1, y: 0, rotate: 0, opacity: 1 },
  { scale: 0.94, y: 22, rotate: 2.5, opacity: 1 },
  { scale: 0.88, y: 44, rotate: -2.5, opacity: 1 },
];

/**
 * Stack of real brochure pages. Every few seconds the front card fades out to the left, the next
 * one comes forward and the exited card goes to the back (endless loop). Pauses on hover and when
 * the user prefers reduced motion.
 */
export function BrochureStack({ images = IMAGES }: { images?: string[] }) {
  const [order, setOrder] = useState(() => images.map((_, i) => i));
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (paused || reduced || images.length <= VISIBLE) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setOrder((o) => [...o.slice(1), o[0]]);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, reduced, images.length]);

  const visible = order.slice(0, VISIBLE);
  return (
    <div
      className="relative mx-auto h-[min(46dvh,460px)] aspect-[210/297]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-hidden="true"
    >
      <AnimatePresence initial={false}>
        {visible.map((imgIdx, depth) => (
          <motion.div
            key={imgIdx}
            className="absolute inset-0 overflow-hidden rounded-lg bg-background shadow-lg ring-1 ring-black/5"
            style={{ zIndex: VISIBLE - depth, transformOrigin: "50% 100%" }}
            initial={{ scale: 0.82, y: 66, rotate: 0, opacity: 0 }}
            animate={POSE[depth]}
            exit={{ x: -160, rotate: -8, opacity: 0, transition: { duration: 0.6, ease: EASE_OUT } }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
          >
            <Image
              src={images[imgIdx]}
              alt=""
              fill
              sizes="(min-width: 1024px) 340px, 0px"
              className="object-cover"
              priority={imgIdx === 0}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
