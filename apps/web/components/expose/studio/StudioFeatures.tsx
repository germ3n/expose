import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Heading } from "../Heading";
import { FactList, Figure, StudioChrome, composeOf, pickPhoto } from "./parts";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/** Features page: the amenities as a considered list, with a photo and (optionally) the extra details. */
export function StudioFeatures({ model, pageNo, total, watermark }: Props) {
  const { tx } = model;
  const photo = pickPhoto(model, pageNo + 2);
  const variant = composeOf(model, !!photo);
  const count = model.features.length;
  return (
    <ExposePage model={model} kind="features" pageNo={pageNo} total={total} watermark={watermark} bare shape>
      <div className="xs xs-features" data-variant={variant} data-photo={photo ? "yes" : "no"} data-few={count <= 7 ? "yes" : "no"}>
        {photo ? <Figure src={photo} /> : null}
        <div className="xs-main">
          <div className="xs-head">
            <span className="xp-eyebrow">{model.title}</span>
            {variant === "statement" && count > 0 ? <span className="xs-count">{String(count).padStart(2, "0")}</span> : null}
            <Heading as="h2" className="xs-title">
              {tx("sections.features")}
            </Heading>
          </div>
          {count > 0 ? (
            <ul className="xp-features xs-feature-list">
              {model.features.map((f, i) => (
                <li key={`${f}-${i}`}>{f}</li>
              ))}
            </ul>
          ) : null}
          {model.extra.length > 0 ? (
            <div className="xs-extra">
              <Heading as="h3" className="xs-sub">
                {tx("sections.details")}
              </Heading>
              <FactList facts={model.extra} />
            </div>
          ) : null}
        </div>
        <StudioChrome model={model} pageNo={pageNo} total={total} label={tx("sections.features")} head={variant === "statement"} light={false} />
      </div>
    </ExposePage>
  );
}
