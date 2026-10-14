import type { ExposeModel, PageSpec } from "@/lib/expose/model";
import { Arrival, Contact, Cover, Description, Facts, Features, Floorplan, Gallery, Location, Opener, PhotoPage, Picks, Statement } from "./pages";

/** Render one page of the welcome book from its generated design (v2). */
export function renderPage2(
  model: ExposeModel,
  spec: PageSpec,
  index: number,
  opts: { watermark: boolean; region?: string },
) {
  const common = { model, pageNo: index + 1, total: model.pages.length, watermark: opts.watermark };
  switch (spec.kind) {
    case "cover":
      return <Cover key={index} {...common} />;
    case "facts":
      return <Facts key={index} {...common} />;
    case "description":
      return <Description key={index} {...common} text={spec.text} part={spec.part} />;
    case "features":
      return <Features key={index} {...common} features={spec.features} extra={spec.extra} />;
    case "statement":
      return <Statement key={index} {...common} text={spec.text} />;
    case "photo":
      return <PhotoPage key={index} {...common} url={spec.url} caption={spec.caption} />;
    case "opener":
      return <Opener key={index} {...common} title={spec.title} number={spec.number} url={spec.url} text={spec.text} />;
    case "gallery":
      return <Gallery key={index} {...common} files={spec.files} />;
    case "floorplan":
      return <Floorplan key={index} {...common} file={spec.file} />;
    case "location":
      return <Location key={index} {...common} region={opts.region} text={spec.text} part={spec.part} />;
    case "arrival":
      return <Arrival key={index} {...common} part={spec.part} />;
    case "picks":
      return <Picks key={index} {...common} range={spec.range} />;
    case "contact":
      return <Contact key={index} {...common} />;
  }
}
