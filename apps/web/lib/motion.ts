/** Shared motion presets (motion.dev). Keep durations/eases here so animations feel like one system. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const SPRING_POP = { type: "spring", stiffness: 420, damping: 16 } as const;

export const REVEAL = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, ease: EASE_OUT },
} as const;

/** Delay between siblings / words when staggering. */
export const STAGGER = { card: 0.07, word: 0.04, dot: 0.14 } as const;
