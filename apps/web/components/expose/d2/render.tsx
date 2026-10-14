import type { ExposeModel, PageSpec } from "@/lib/expose/model";
import { BudgetPage, Contact, Cover, Day, Description, Facts, Floorplan, Gallery, Location, Opener, Packing, PhotoPage, Phrases, Places, Safety, Statement } from "./pages";

/** Render one page of the travel guide from its generated design (v2). */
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
    case "day":
      return <Day key={index} {...common} range={spec.range} />;
    case "budget":
      return <BudgetPage key={index} {...common} />;
    case "places":
      return <Places key={index} {...common} range={spec.range} />;
    case "phrases":
      return <Phrases key={index} {...common} />;
    case "safety":
      return <Safety key={index} {...common} />;
    case "packing":
      return <Packing key={index} {...common} range={spec.range} />;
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
    case "contact":
      return <Contact key={index} {...common} />;
  }
}
