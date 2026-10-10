"use client";

import { useMemo } from "react";
import type { Locale, Palette, LayoutStyle, DesignSpec } from "@/lib/types";
import { sampleExpose, styleDefaults, DEMO_BRAND } from "@/lib/demo/sample";
import { buildExposeModel, type PageKind } from "@/lib/expose/model";
import { ExposeScope } from "./ExposeScope";
import { DemoProvider } from "./Heading";
import { ScaledPage } from "./ScaledPage";
import { renderPage } from "./renderPage";

/**
 * One page of the demo exposé (sample data) rendered by the real template. Used for the
 * style picker, the landing page and the examples gallery. Never contains real user data.
 */
export function SamplePage({
  layout,
  kind = "cover",
  palette,
  fonts,
  language = "de",
  design,
  className,
  shadow,
}: {
  layout: LayoutStyle;
  kind?: PageKind;
  palette?: Palette;
  fonts?: string;
  language?: Locale;
  /** Render from a generated design instead of layout/palette/fonts. */
  design?: DesignSpec;
  className?: string;
  shadow?: boolean;
}) {
  const model = useMemo(() => {
    const base = styleDefaults(layout);
    const e = sampleExpose({ language }, layout);
    e.style = { layout, palette: palette ?? base.palette, fonts: fonts ?? base.fonts, design: design ?? null };
    return buildExposeModel(e, { brand: DEMO_BRAND });
  }, [layout, palette, fonts, language, design]);
  const index = Math.max(0, model.pages.findIndex((p) => p.kind === kind));
  return (
    <DemoProvider value>
      <ExposeScope model={model} mode="screen" className={className}>
        <ScaledPage shadow={shadow}>{renderPage(model, model.pages[index], index, { watermark: false })}</ScaledPage>
      </ExposeScope>
    </DemoProvider>
  );
}
