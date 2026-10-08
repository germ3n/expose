"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A4 width in CSS pixels (210 mm at 96 dpi). */
export const A4_WIDTH_PX = 793.7;

/**
 * Scales a 210 x 297 mm page to the width of its container (CSS transform), keeping
 * the A4 aspect ratio. The page itself is never re-laid out, so the preview stays
 * pixel-identical to the PDF.
 */
export function ScaledPage({
  children,
  className,
  shadow = true,
}: {
  children: ReactNode;
  className?: string;
  shadow?: boolean;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = outer.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / A4_WIDTH_PX);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={outer}
      className={cn("relative w-full overflow-hidden bg-neutral-0", shadow && "shadow-[var(--shadow-page)]", className)}
      style={{ aspectRatio: "210 / 297" }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "210mm",
          height: "297mm",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          visibility: scale === 0 ? "hidden" : "visible",
        }}
      >
        {children}
      </div>
    </div>
  );
}
