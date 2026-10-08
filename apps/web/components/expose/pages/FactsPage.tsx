import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { PriceBlock } from "../PriceBlock";
import { SectionHead } from "./SectionHead";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

export function FactsPage({ model, pageNo, total, watermark }: Props) {
  const { tx } = model;
  const place = model.addressLine ?? (model.hideAddress ? [model.cityLine, tx("misc.address_hidden")].filter(Boolean).join(" · ") : null);
  return (
    <ExposePage model={model} kind="facts" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.facts")}>
      <SectionHead eyebrow={model.marketingLabel} title={model.title || tx("sections.facts")} />
      <PriceBlock model={model} />
      {place ? (
        <p style={{ color: "var(--x-muted)", marginTop: "-3mm" }}>{place}</p>
      ) : null}
      {model.facts.length > 0 ? (
        <dl className="xp-facts" style={{ margin: 0 }}>
          {model.facts.map((f) => (
            <div key={f.key} className="xp-fact">
              <dt className="xp-fact-label">{f.label}</dt>
              <dd className="xp-fact-value" style={{ margin: 0 }}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="xp-note">{tx("misc.no_data")}</p>
      )}
    </ExposePage>
  );
}
