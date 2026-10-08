import type { ExposeFile } from "@/lib/types";
import type { ExposeModel } from "@/lib/expose/model";
import { ExposePage } from "../ExposePage";
import { Photo } from "../Photo";
import { SectionHead } from "./SectionHead";

interface Props {
  model: ExposeModel;
  pageNo: number;
  total: number;
  watermark: boolean;
  files: ExposeFile[];
}

export function GalleryPage({ model, pageNo, total, watermark, files }: Props) {
  const { tx } = model;
  return (
    <ExposePage model={model} kind="gallery" pageNo={pageNo} total={total} watermark={watermark} headLabel={tx("sections.gallery")}>
      <SectionHead eyebrow={model.title} title={tx("sections.gallery")} />
      <div className="xp-gallery" data-count={files.length}>
        {files.map((f) => (
          <figure key={f.id}>
            <Photo src={f.url} />
          </figure>
        ))}
      </div>
    </ExposePage>
  );
}
