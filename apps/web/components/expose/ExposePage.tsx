import type { ReactNode } from "react";
import type { ExposeModel, PageKind } from "@/lib/expose/model";
import { designDataAttrs } from "@/lib/expose/design";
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
  headLabel,
  children,
}: {
  model: ExposeModel;
  kind: PageKind;
  pageNo: number;
  total: number;
  watermark: boolean;
  bare?: boolean;
  headLabel?: string;
  children: ReactNode;
}) {
  const { tx, brand } = model;
  const brandName = brand.company || brand.name;
  return (
    <section
      className="xp-page"
      data-layout={model.design ? "studio" : model.layout}
      data-kind={kind}
      data-page={pageNo}
      {...(model.design ? designDataAttrs(model.design) : {})}
    >
      {model.design && !bare ? <div className="xd-shape" aria-hidden="true" /> : null}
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
