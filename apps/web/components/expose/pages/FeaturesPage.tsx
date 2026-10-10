import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { SectionHead } from "./SectionHead";
import { Heading } from "../Heading";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

export function FeaturesPage({ model, pageNo, total, watermark }: Props) {
  const { tx } = model;
  return (
    <ExposePage model={model} kind="features" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.features")}>
      <SectionHead eyebrow={model.title} title={tx("sections.features")} />
      {model.features.length > 0 ? (
        <ul className="xp-features">
          {model.features.map((f, i) => (
            <li key={`${f}-${i}`}>{f}</li>
          ))}
        </ul>
      ) : null}
      {model.extra.length > 0 ? (
        <div className="xp-block">
          <Heading as="h2">{tx("sections.details")}</Heading>
          <dl className="xp-facts" style={{ margin: 0 }}>
            {model.extra.map((f) => (
              <div key={f.key} className="xp-fact">
                <dt className="xp-fact-label">{f.label}</dt>
                <dd className="xp-fact-value" style={{ margin: 0 }}>
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </ExposePage>
  );
}
