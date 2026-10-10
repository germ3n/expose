import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Photo } from "../Photo";
import { FactRow } from "../FactRow";
import { PriceBlock } from "../PriceBlock";
import { BrokerMark } from "../BrokerMark";
import { Heading } from "../Heading";
import { DesignCover } from "./DesignCover";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/** Cover page. Four distinct compositions, one per layout style. */
export function CoverPage({ model, pageNo, total, watermark }: Props) {
  if (model.design) return <DesignCover model={model} pageNo={pageNo} total={total} watermark={watermark} />;
  const { layout, brand, coverFacts } = model;
  const place = model.hideAddress ? model.cityLine : model.addressLine;
  const title = model.title || model.tx("misc.no_data");
  const frame = { model, kind: "cover" as const, pageNo, total, watermark, bare: true };

  if (layout === "luxury") {
    return (
      <ExposePage {...frame}>
        <div className="xp-cover">
          <div className="xp-cover-photo">
            <Photo src={model.coverUrl} />
          </div>
          <div className="xp-cover-top">
            <BrokerMark brand={brand} />
            <span className="xp-eyebrow">{model.marketingLabel}</span>
          </div>
          <div className="xp-cover-body">
            {place ? <span className="xp-eyebrow">{place}</span> : null}
            <Heading as="h1" className="xp-cover-title">{title}</Heading>
            <PriceBlock model={model} />
            <FactRow facts={coverFacts} />
          </div>
        </div>
      </ExposePage>
    );
  }

  if (layout === "modern") {
    return (
      <ExposePage {...frame}>
        <div className="xp-cover">
          <div className="xp-cover-block">
            <span className="xp-eyebrow">{model.marketingLabel}</span>
            <Heading as="h1" className="xp-cover-title">{title}</Heading>
          </div>
          <div className="xp-cover-photo">
            <Photo src={model.coverUrl} />
          </div>
          {model.price ? (
            <div className="xp-pricetag">
              <PriceBlock model={model} />
            </div>
          ) : null}
          <div className="xp-cover-body">
            <FactRow facts={coverFacts} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <span style={{ color: "var(--x-muted)" }}>{place}</span>
              <BrokerMark brand={brand} />
            </div>
          </div>
        </div>
      </ExposePage>
    );
  }

  if (layout === "elegant") {
    return (
      <ExposePage {...frame}>
        <div className="xp-cover">
          <div className="xp-cover-photo">
            <Photo src={model.coverUrl} />
          </div>
          <div className="xp-cover-body">
            <span className="xp-eyebrow">
              {model.marketingLabel}
              {place ? ` · ${place}` : ""}
            </span>
            <Heading as="h1" className="xp-cover-title">{title}</Heading>
            <div className="xp-rule" />
            <PriceBlock model={model} showLabel={false} />
            <FactRow facts={coverFacts} />
            <div style={{ marginTop: "auto" }}>
              <BrokerMark brand={brand} />
            </div>
          </div>
        </div>
      </ExposePage>
    );
  }

  // minimal
  return (
    <ExposePage {...frame}>
      <div className="xp-cover">
        <div className="xp-cover-photo">
          <Photo src={model.coverUrl} />
        </div>
        <div className="xp-cover-body">
          <div style={{ display: "flex", flexDirection: "column", gap: "3mm" }}>
            <span className="xp-eyebrow">
              {model.marketingLabel}
              {place ? ` · ${place}` : ""}
            </span>
            <Heading as="h1" className="xp-cover-title">{title}</Heading>
          </div>
          <div className="xp-cover-meta">
            <div style={{ display: "flex", flexDirection: "column", gap: "4mm" }}>
              <PriceBlock model={model} />
              <FactRow facts={coverFacts} />
            </div>
            <BrokerMark brand={brand} />
          </div>
        </div>
      </div>
    </ExposePage>
  );
}
