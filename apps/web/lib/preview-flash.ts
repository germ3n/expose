"use client";

import { useEffect } from "react";

/** Something in the live preview that an edit just changed; the preview jumps to it and highlights it briefly. */
export type FlashTarget = "logo-cover" | "logo-footer";

const EVENT = "xp-preview-flash";

export function flashPreview(target: FlashTarget) {
  window.dispatchEvent(new CustomEvent<FlashTarget>(EVENT, { detail: target }));
}

export function usePreviewFlash(onFlash: (target: FlashTarget) => void) {
  useEffect(() => {
    const handler = (e: Event) => onFlash((e as CustomEvent<FlashTarget>).detail);
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, [onFlash]);
}
