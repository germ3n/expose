import type { ReactNode } from "react";
import type { ExposeModel, PageKind } from "@/lib/expose/model";
import { designDataAttrs, pagesOf } from "@/lib/expose/design";
import { offsetCss } from "@/lib/expose/arrange";
import { Photo } from "./Photo";
import { Watermark } from "./Watermark";

/**
 * One A4 page (210 x 297 mm) of the exposé: frame, running head/foot and (preview only)
 * the watermark. `bare` pages (cover) bring their own layout.
 */
export function ExposePage({
  model,
  kind,
  pageNo,
  total,
  watermark,
  bare,
  shape,
  headLabel,
  children,
}: {
  model: ExposeModel;
  kind: PageKind;
  pageNo: number;
  total: number;
  watermark: boolean;
  bare?: boolean;
  /** Show the design's repeating shape device even on a bare (self-composed) page. */
  shape?: boolean;
  headLabel?: string;
  children: ReactNode;
}) {
  const { tx, brand } = model;
  const brandName = brand.company || brand.name;
  const pageId = model.pageIds[pageNo - 1] ?? kind;
  const moved = model.design ? offsetCss(pageId, model.design.arrange?.offsets) : "";
  return (
    <section
      className="xp-page"
      data-layout={model.design ? "studio" : model.layout}
      data-kind={kind}
      data-page={pageNo}
      data-pid={pageId}
      data-parity={pageNo % 2 === 0 ? "even" : "odd"}
      {...(model.design ? designDataAttrs(model.design) : {})}
    >
      {moved ? <style>{moved}</style> : null}
      {model.design && (!bare || shape) ? <div className="xd-shape" aria-hidden="true" /> : null}
      {model.design && !bare && pagesOf(model.design).band !== "none" ? (
        <div className="xd-band" aria-hidden="true">
          {pagesOf(model.design).band === "photo" ? (
            <Photo src={model.photoUrls.length ? model.photoUrls[pageNo % model.photoUrls.length] : null} />
          ) : null}
        </div>
      ) : null}
      {bare ? (
        children
      ) : (
        <>
          <div className="xp-head">
            <span>{brandName}</span>
            <span>{headLabel}</span>
          </div>
          <div className="xp-inner">{children}</div>
          <div className="xp-foot">
            <span>{model.title}</span>
            <span>{tx("misc.page_of", { n: pageNo, total })}</span>
          </div>
        </>
      )}
      {watermark ? <Watermark text={tx("misc.watermark")} /> : null}
    </section>
  );
}
