import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { SectionHead } from "./SectionHead";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
  text: string;
}

export function DescriptionPage({ model, pageNo, total, watermark, text }: Props) {
  const { tx } = model;
  const paragraphs = text.split(/\n+/).filter(Boolean);
  return (
    <ExposePage model={model} kind="description" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.description")}>
      <SectionHead eyebrow={model.marketingLabel} title={tx("sections.description")} />
      <div className="xp-text">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </ExposePage>
  );
}
