"use client";

import { motion, MotionConfig } from "motion/react";
import { Fragment, type ComponentProps, type ReactNode } from "react";
import { EASE_OUT, REVEAL, STAGGER } from "@/lib/motion";

/** Honors prefers-reduced-motion for every motion component below it. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

type Common = { delay?: number; index?: number };
const d = ({ delay = 0, index = 0 }: Common) => delay + index * STAGGER.card;

/** Fade + rise when scrolled into view (once). `index` staggers siblings. */
export function Reveal({ delay, index, ...props }: Common & ComponentProps<typeof motion.div>) {
  return <motion.div {...REVEAL} {...props} transition={{ ...REVEAL.transition, delay: d({ delay, index }) }} />;
}

export function RevealArticle({ delay, index, ...props }: Common & ComponentProps<typeof motion.article>) {
  return <motion.article {...REVEAL} {...props} transition={{ ...REVEAL.transition, delay: d({ delay, index }) }} />;
}

export function RevealItem({ delay, index, ...props }: Common & ComponentProps<typeof motion.li>) {
  return <motion.li {...REVEAL} {...props} transition={{ ...REVEAL.transition, delay: d({ delay, index }) }} />;
}

/**
 * Headline that reveals word by word. The full text stays in the DOM for screen readers and SEO
 * (sr-only), the animated words are aria-hidden.
 */
export function RevealWords({ text, delay = 0 }: { text: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <Fragment key={`${w}-${i}`}>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: "0.45em" }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.8 }}
              transition={{ duration: 0.55, ease: EASE_OUT, delay: delay + i * STAGGER.word }}
            >
              {w}
            </motion.span>
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </>
  );
}
