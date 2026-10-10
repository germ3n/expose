import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Photo } from "../Photo";
import { FactRow } from "../FactRow";
import { PriceBlock } from "../PriceBlock";
import { BrokerMark } from "../BrokerMark";
import { Heading } from "../Heading";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/**
 * Cover of a generated design. One DOM structure with named slots; the seven cover variants
 * (bleed, diagonal, overlap, split, frame, band, masthead) only differ in how expose.css positions them,
 * driven by the design's parameters (angle, photo ratio, tone, margins).
 */
export function DesignCover({ model, pageNo, total, watermark }: Props) {
  const d = model.design!;
  const place = model.hideAddress ? model.cityLine : model.addressLine;
  const title = model.title || model.tx("misc.no_data");
  return (
    <ExposePage model={model} kind="cover" pageNo={pageNo} total={total} watermark={watermark} bare>
      <div className="xd-cover" data-variant={d.cover.variant} data-tone={d.cover.tone} data-align={d.cover.align}>
        <div className="xd-c-back" />
        <div className="xd-c-photo">
          <Photo src={model.coverUrl} />
        </div>
        {d.cover.variant === "tiles" ? (
          <>
            <div className="xd-c-photo xd-c-photo2">
              <Photo src={model.photoUrls[1] ?? model.coverUrl} />
            </div>
            <div className="xd-c-photo xd-c-photo3">
              <Photo src={model.photoUrls[2] ?? model.photoUrls[1] ?? model.coverUrl} />
            </div>
          </>
        ) : null}
        <div className="xd-c-wedge" />
        <div className="xd-c-panel">
          <span className="xp-eyebrow">
            {model.marketingLabel}
            {place ? ` · ${place}` : ""}
          </span>
          <Heading as="h1" className="xd-c-title">
            {title}
          </Heading>
          <div className="xd-c-rule" />
          <PriceBlock model={model} showLabel={false} />
          <FactRow facts={model.coverFacts} />
        </div>
        <div className="xd-c-mark">
          <BrokerMark brand={model.brand} />
        </div>
      </div>
    </ExposePage>
  );
}
