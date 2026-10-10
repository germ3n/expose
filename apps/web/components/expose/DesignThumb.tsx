"use client";

import { useMemo } from "react";
import type { DesignSpec, Expose, Profile } from "@/lib/types";
import { DEMO_BRAND, sampleExpose } from "@/lib/demo/sample";
import { buildExposeModel, type PageKind } from "@/lib/expose/model";
import { ExposeScope } from "./ExposeScope";
import { ScaledPage } from "./ScaledPage";
import { DemoProvider } from "./Heading";
import { renderPage } from "./renderPage";

/**
 * One page of an exposé rendered with a candidate design. Uses the real exposé when given
 * (so the user sees their own title, price and photos), otherwise the demo data.
 */
export function DesignThumb({
  design,
  kind,
  expose,
  brand,
}: {
  design: DesignSpec;
  kind: PageKind;
  expose?: Expose;
  brand?: Profile | null;
}) {
  const model = useMemo(() => {
    // a brand-new draft has no data yet: show the demo exposé so the design is judged on real-looking content
    const hasContent = !!expose && (!!expose.data.title || expose.files.length > 0);
    const base = hasContent && expose ? expose : sampleExpose({ language: "de" }, "elegant");
    const e = { ...base, style: { ...base.style, design } };
    return buildExposeModel(e, { brand: hasContent ? (brand ?? undefined) : DEMO_BRAND });
  }, [design, expose, brand]);
  const index = Math.max(0, model.pages.findIndex((p) => p.kind === kind));
  return (
    <DemoProvider value>
      <ExposeScope model={model} mode="screen">
        <ScaledPage shadow={false}>{renderPage(model, model.pages[index], index, { watermark: false })}</ScaledPage>
      </ExposeScope>
    </DemoProvider>
  );
}
