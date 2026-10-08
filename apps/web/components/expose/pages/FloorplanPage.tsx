import type { ExposeFile } from "@/lib/types";
import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { SectionHead } from "./SectionHead";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
  file: ExposeFile;
}

export function FloorplanPage({ model, pageNo, total, watermark, file }: Props) {
  const { tx } = model;
  return (
    <ExposePage model={model} kind="floorplan" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.floorplan")}>
      <SectionHead eyebrow={model.title} title={tx("sections.floorplan")} />
      <div className="xp-plan">
        <div className="xp-plan-frame">
          { }
          <img src={file.url} alt="" draggable={false} crossOrigin="anonymous" />
        </div>
        <p className="xp-note">{tx("misc.floorplan_note")}</p>
      </div>
    </ExposePage>
  );
}
