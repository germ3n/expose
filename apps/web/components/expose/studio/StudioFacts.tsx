import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Heading } from "../Heading";
import { PriceBlock } from "../PriceBlock";
import { FactList, Figure, StatRow, StudioChrome, composeOf, pickPhoto, pickStats } from "./parts";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/** Facts page. hero = photo on top with an overlapping title card, split = coloured column, statement = type-led. */
export function StudioFacts({ model, pageNo, total, watermark }: Props) {
  const { tx } = model;
  const photo = pickPhoto(model, pageNo);
  const variant = composeOf(model, !!photo);
  const { stats, rest } = pickStats(model);
  const place = model.addressLine ?? (model.hideAddress ? [model.cityLine, tx("misc.address_hidden")].filter(Boolean).join(" · ") : null);
  const head = (
    <div className="xs-head">
      <span className="xp-eyebrow">{model.marketingLabel}</span>
      <Heading as="h1" className="xs-title">
        {model.title || tx("sections.facts")}
      </Heading>
      {place ? <p className="xs-place">{place}</p> : null}
    </div>
  );
  return (
    <ExposePage model={model} kind="facts" pageNo={pageNo} total={total} watermark={watermark} bare shape>
      <div className="xs xs-facts" data-variant={variant} data-photo={photo ? "yes" : "no"}>
        {variant === "split" ? (
          <>
            <div className="xs-col">
              {head}
              <PriceBlock model={model} />
              <StatRow stats={stats} />
            </div>
            {photo ? <Figure src={photo} /> : null}
            <div className="xs-main">
              <FactList facts={rest} />
            </div>
          </>
        ) : (
          <>
            {variant === "hero" && photo ? <Figure src={photo} /> : null}
            {variant === "hero" ? head : null}
            <div className="xs-main">
              {variant === "statement" ? head : null}
              <PriceBlock model={model} />
              <StatRow stats={stats} />
              <FactList facts={rest} />
            </div>
            {variant === "statement" && photo ? <Figure src={photo} className="xs-foot-photo" /> : null}
          </>
        )}
        <StudioChrome model={model} pageNo={pageNo} total={total} label={tx("sections.facts")} head={variant === "statement"} light={variant === "split" || (variant === "statement" && !!photo)} />
      </div>
    </ExposePage>
  );
}
