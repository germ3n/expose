"use client";

import { useSyncExternalStore } from "react";

/** True from Tailwind's `sm` breakpoint up. On the server (and before hydration) it counts as desktop. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(min-width: 640px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => true,
  );
}
