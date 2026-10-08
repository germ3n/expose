"use client";

import { useEffect } from "react";

/**
 * Marks the render route as ready for the PDF worker once fonts and images have loaded:
 * wait for `body[data-ready="1"]` before calling page.pdf().
 */
export function RenderReady() {
  useEffect(() => {
    let cancelled = false;
    const imgs = Array.from(document.images).map((img) =>
      img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = img.onerror = () => r(); }),
    );
    Promise.all([document.fonts.ready, ...imgs]).then(() => {
      if (!cancelled) document.body.dataset.ready = "1";
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
