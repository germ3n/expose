import type { ExposeModel } from "@/lib/expose/model";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { ExposePage } from "../ExposePage";
import { ExposeMap } from "../ExposeMap";
import { SectionHead } from "./SectionHead";
import { Heading } from "../Heading";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
  region?: string;
}

export function LocationPage({ model, pageNo, total, watermark, region }: Props) {
  const { tx, location } = model;
  const place = model.hideAddress ? model.cityLine : model.addressLine;
  return (
    <ExposePage model={model} kind="location" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.location")}>
      <SectionHead eyebrow={place ?? undefined} title={tx("sections.location")} />
      {location ? (
        <div className="xp-map">
          <ExposeMap
            location={location}
            hideAddress={model.hideAddress}
            language={tx.lang}
            region={region}
            credit={tx("misc.map_attribution")}
            approxLabel={tx("misc.map_approx")}
          />
        </div>
      ) : null}
      {model.locationText ? (
        <p style={{ fontSize: "10pt", lineHeight: 1.65, maxHeight: "34mm", overflow: "hidden" }}>{model.locationText}</p>
      ) : null}
      {model.locationGroups.length > 0 ? (
        <div className="xp-cats">
          {model.locationGroups.map((g) => (
            <div key={g.key} className="xp-cat">
              <Heading as="h3">
                <span className="xp-dot" style={{ background: CATEGORY_COLOR_VAR[g.key] }} />
                {g.label}
              </Heading>
              <ul>
                {g.items.map((i, idx) => (
                  <li key={idx}>
                    <span>{i.name}</span>
                    <span>{i.distance}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </ExposePage>
  );
}
