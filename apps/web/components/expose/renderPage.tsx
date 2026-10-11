import type { ExposeModel, PageSpec } from "@/lib/expose/model";
import { renderPage2 } from "./d2/render";
import { CoverPage } from "./pages/CoverPage";
import { FactsPage } from "./pages/FactsPage";
import { DescriptionPage } from "./pages/DescriptionPage";
import { FeaturesPage } from "./pages/FeaturesPage";
import { GalleryPage } from "./pages/GalleryPage";
import { FloorplanPage } from "./pages/FloorplanPage";
import { LocationPage } from "./pages/LocationPage";
import { LegalPage } from "./pages/LegalPage";
import { ContactPage } from "./pages/ContactPage";

/** Render one page of the exposé from its spec (generated designs use the d2 renderer, legacy styles the old pages). */
export function renderPage(
  model: ExposeModel,
  spec: PageSpec,
  index: number,
  opts: { watermark: boolean; region?: string },
) {
  if (model.design) return renderPage2(model, spec, index, opts);
  const common = { model, pageNo: index + 1, total: model.pages.length, watermark: opts.watermark };
  switch (spec.kind) {
    case "cover":
      return <CoverPage key={index} {...common} />;
    case "facts":
      return <FactsPage key={index} {...common} />;
    case "description":
      return <DescriptionPage key={index} {...common} text={spec.text} />;
    case "features":
      return <FeaturesPage key={index} {...common} />;
    case "gallery":
      return <GalleryPage key={index} {...common} files={spec.files} />;
    case "floorplan":
      return <FloorplanPage key={index} {...common} file={spec.file} />;
    case "location":
      return <LocationPage key={index} {...common} region={opts.region} />;
    case "legal":
      return <LegalPage key={index} {...common} />;
    case "contact":
      return <ContactPage key={index} {...common} />;
    default:
      return null; // statement / photo / opener exist only in generated designs
  }
}
