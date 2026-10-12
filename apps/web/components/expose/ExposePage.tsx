import type { ReactNode } from "react";
import type { ExposeModel, PageKind } from "@/lib/expose/model";
import { siteConfig } from "@/lib/site-config";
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
      data-layout={model.layout}
      data-kind={kind}
      data-page={pageNo}
      data-parity={pageNo % 2 === 0 ? "even" : "odd"}
    >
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
      {watermark ? <Watermark text={tx("misc.watermark", { brand: siteConfig.name })} /> : null}
    </section>
  );
}
