import type { CSSProperties } from "react";
import type { DeckData } from "@/lib/deck/types";
import { themeById, themeVars } from "@/lib/deck/themes";
import { SlideView } from "./SlideView";
import "./deck.css";

/**
 * The whole deck as a stack of 16:9 slides. `mode="print"` lays one slide per page for the Chromium -> PDF render;
 * `mode="screen"` stacks them for the live preview. Each slide is a fixed 1280x720 canvas scaled to fit its column.
 */
export function DeckView({
  deck,
  themeId,
  mode = "screen",
  only,
}: {
  deck: DeckData;
  themeId?: string | null;
  mode?: "screen" | "print";
  /** Render just this slide index (keeps its real page number). */
  only?: number;
}) {
  const theme = themeById(themeId);
  return (
    <div className="d-deck" data-mode={mode} style={themeVars(theme) as CSSProperties}>
      {deck.slides.map((slide, i) => (only !== undefined && i !== only ? null : (
        <div className="d-slide-frame" key={`${slide.type}-${i}`}>
          <SlideView slide={slide} index={i} total={deck.slides.length} company={deck.company} />
        </div>
      )))}
    </div>
  );
}
