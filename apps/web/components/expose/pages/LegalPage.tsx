import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { EnergyScale } from "../EnergyScale";
import { SectionHead } from "./SectionHead";
import { Heading } from "../Heading";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

/** Energy data, commission and the region's legal notes. */
export function LegalPage({ model, pageNo, total, watermark }: Props) {
  const { tx, energy } = model;
  const rows = energy
    ? [
        [tx("labels.energy_certificate_type"), energy.certificateType],
        [tx("labels.energy_value"), energy.value],
        [tx("labels.energy_carrier"), energy.carrier],
        [tx("labels.energy_class"), energy.cls],
      ].filter((r): r is [string, string] => !!r[1])
    : [];
  return (
    <ExposePage model={model} kind="legal" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.legal")}>
      <SectionHead eyebrow={model.title} title={tx("sections.legal")} />
      {energy ? (
        <div className="xp-block">
          <Heading as="h2">{tx("sections.energy")}</Heading>
          {model.energyClasses.length > 0 && energy.cls ? (
            <EnergyScale classes={model.energyClasses} active={energy.cls} label={tx("misc.energy_scale")} />
          ) : null}
          <dl className="xp-facts" style={{ margin: 0 }}>
            {rows.map(([label, value]) => (
              <div key={label} className="xp-fact">
                <dt className="xp-fact-label">{label}</dt>
                <dd className="xp-fact-value" style={{ margin: 0 }}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      {model.commission ? (
        <div className="xp-block">
          <Heading as="h2">{tx("sections.commission")}</Heading>
          <p style={{ fontSize: "10.5pt" }}>{model.commission}</p>
        </div>
      ) : null}
      {model.legalNote ? <p className="xp-legal">{model.legalNote}</p> : null}
      {model.brand.imprint ? <p className="xp-legal">{model.brand.imprint}</p> : null}
    </ExposePage>
  );
}
