import type { CSSProperties, ReactNode } from "react";
import type { ExposeModel } from "@/lib/expose/model";
import { getFontPair } from "@/lib/expose/font-pairs";
import { designCssVars } from "@/lib/expose/design";
import "./expose.css";
import "./d2/d2.css";

/**
 * Wrapper that applies the exposé's palette and font pair as CSS variables.
 * Everything inside (pages, thumbnails) is styled from these variables only.
 */
export function ExposeScope({
  model,
  mode = "screen",
  className,
  appChrome,
  children,
}: {
  model: ExposeModel;
  mode?: "screen" | "print";
  className?: string;
  /** Hide from printing (in-app preview must never be printable). */
  appChrome?: boolean;
  children: ReactNode;
}) {
  const pair = getFontPair(model.style.fonts);
  const c = model.colors;
  const style = {
    "--x-primary": c.primary,
    "--x-secondary": c.secondary,
    "--x-accent": c.accent,
    "--x-surface": c.surface,
    "--x-ink": c.ink,
    "--x-on-primary": c.onPrimary,
    "--x-on-secondary": c.onSecondary,
    "--x-font-heading": `var(${pair.headingVar}), "${pair.heading}", ${pair.headingFallback}`,
    "--x-font-body": `var(${pair.bodyVar}), "${pair.body}", sans-serif`,
    ...(model.design ? designCssVars(model.design) : {}),
  } as CSSProperties;
  return (
    <div className={`xp-doc  ${className ?? ""}`} lang={model.tx.lang} data-mode={mode} style={style} {...(appChrome ? { "data-app-chrome": "" } : {})}>
      {children}
    </div>
  );
}
