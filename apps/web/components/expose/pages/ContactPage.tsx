import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Photo } from "../Photo";
import { BrokerMark } from "../BrokerMark";
import { Heading } from "../Heading";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
}

export function ContactPage({ model, pageNo, total, watermark }: Props) {
  const { tx, brand } = model;
  const rows: [string, string | null][] = [
    [tx("misc.phone"), brand.phone],
    [tx("misc.email"), brand.email],
    [tx("misc.web"), brand.website],
    [tx("labels.address"), brand.address],
  ];
  return (
    <ExposePage model={model} kind="contact" pageNo={pageNo} total={total} watermark={watermark} bare>
      <div className="xp-inner" style={{ justifyContent: "center", gap: "10mm" }}>
        <span className="xp-eyebrow">{tx("sections.contact")}</span>
        <div style={{ display: "flex", gap: "10mm", alignItems: "center" }}>
          {brand.photoUrl ? (
            <div className="xp-avatar">
              <Photo src={brand.photoUrl} />
            </div>
          ) : null}
          <div style={{ display: "flex", flexDirection: "column", gap: "2mm" }}>
            <Heading as="h2" className="xp-title">{brand.name || brand.company || tx("misc.no_data")}</Heading>
            {brand.name && brand.company ? <p style={{ color: "var(--x-muted)", fontSize: "12pt" }}>{brand.company}</p> : null}
          </div>
        </div>
        <p style={{ maxWidth: "120mm", fontSize: "11pt" }}>{model.contactText ?? tx("misc.contact_intro")}</p>
        <dl className="xp-contact-list" style={{ margin: 0 }}>
          {rows
            .filter((r): r is [string, string] => !!r[1])
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <div style={{ marginTop: "auto" }}>
          <BrokerMark brand={brand} />
        </div>
      </div>
    </ExposePage>
  );
}
