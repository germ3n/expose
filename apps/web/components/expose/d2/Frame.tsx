import type { CSSProperties, ReactNode } from "react";
import type { ExposeModel, PageKind } from "@/lib/expose/model";
import { designDataAttrs } from "@/lib/expose/design";
import { offsetCss, orderCss, styleCss } from "@/lib/expose/arrange";
import { Watermark } from "../Watermark";
import { pageDesign } from "./helpers";
import { siteConfig } from "@/lib/site-config";

/**
 * One A4 page of a generated design: running head, body (flex column), running foot and the repeating device.
 * Every inner page of every design goes through this component, which is what keeps them consistent.
 */
export function Frame({
  model,
  kind,
  pageNo,
  total,
  watermark,
  label,
  tone,
  side,
  backdrop,
  chrome = true,
  raw,
  extra,
  children,
}: {
  model: ExposeModel;
  kind: PageKind;
  pageNo: number;
  total: number;
  watermark: boolean;
  /** Right-hand running head text (the section name). */
  label?: string;
  /** Full-colour pages (statement, contact). */
  tone?: "dark";
  /** Photo column for the split page family. */
  side?: ReactNode;
  /** Full-bleed photo and panels behind the page (overlay page family). */
  backdrop?: ReactNode;
  /** false: no running head / foot / device (the cover). */
  chrome?: boolean;
  /** Children are placed directly on the page instead of in the body (full-bleed pages). */
  raw?: boolean;
  extra?: Record<string, string>;
  children: ReactNode;
}) {
  const d = model.design!;
  const { tx, brand } = model;
  const pageId = model.pageIds[pageNo - 1] ?? kind;
  const layout = d.arrange?.layouts?.[pageId];
  const moved = [offsetCss(pageId, d.arrange?.offsets), orderCss(pageId, layout?.order), styleCss(pageId, d.arrange?.styles)]
    .filter(Boolean)
    .join("\n");
  // a per-page layout stays within the design's vocabulary: only the page family and the list style change
  const styleAttr =
    kind === "facts" ? "data-facts" : kind === "features" ? "data-features" : kind === "gallery" ? "data-gallery" : null;
  const attrs: Record<string, string | undefined> = {
    ...designDataAttrs(d),
    "data-compose": pageDesign(model, pageNo).pages.compose,
    "data-kind": kind,
    "data-pid": pageId,
    "data-page": String(pageNo),
    "data-tone": tone,
    "data-side": side ? "yes" : undefined,
    ...(styleAttr && layout?.style ? { [styleAttr]: layout.style } : {}),
    ...extra,
  };
  return (
    <section className="x2-page" {...attrs} style={{ "--x-layout": "d2" } as CSSProperties}>
      {moved ? <style>{moved}</style> : null}
      {backdrop}
      {chrome ? <div className="x2-device" aria-hidden="true" /> : null}
      {side}
      {chrome ? (
        <div className="x2-head">
          <span>{brand.company || brand.name}</span>
          <span>{label}</span>
        </div>
      ) : null}
      {raw ? children : <div className="x2-body">{children}</div>}
      {chrome ? (
        <div className="x2-foot">
          {brand.footerLogoUrl ? (
            <img className="x2-foot-logo" src={brand.footerLogoUrl} alt={brand.company ?? ""} crossOrigin="anonymous" draggable={false} />
          ) : (
            <span>{model.title}</span>
          )}
          <span>{tx("misc.page_of", { n: pageNo, total })}</span>
        </div>
      ) : null}
      {watermark ? <Watermark text={tx("misc.watermark", { brand: siteConfig.name })} /> : null}
    </section>
  );
}
