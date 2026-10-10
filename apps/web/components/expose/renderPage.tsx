import type { ExposeModel, PageSpec } from "@/lib/expose/model";
import { CoverPage } from "./pages/CoverPage";
import { FactsPage } from "./pages/FactsPage";
import { DescriptionPage } from "./pages/DescriptionPage";
import { FeaturesPage } from "./pages/FeaturesPage";
import { GalleryPage } from "./pages/GalleryPage";
import { FloorplanPage } from "./pages/FloorplanPage";
import { LocationPage } from "./pages/LocationPage";
import { LegalPage } from "./pages/LegalPage";
import { ContactPage } from "./pages/ContactPage";
import { StudioFacts } from "./studio/StudioFacts";
import { StudioDescription } from "./studio/StudioDescription";
import { StudioFeatures } from "./studio/StudioFeatures";
import { OpenerPage, PhotoPage, StatementPage } from "./studio/RhythmPages";

/** Render one page of the exposé from its spec. */
export function renderPage(
  model: ExposeModel,
  spec: PageSpec,
  index: number,
  opts: { watermark: boolean; region?: string },
) {
  const common = { model, pageNo: index + 1, total: model.pages.length, watermark: opts.watermark };
  // generated designs with a composition family use the studio pages for the three text-led kinds
  const studio = !!model.design && (model.design.pages?.compose ?? "classic") !== "classic";
  switch (spec.kind) {
    case "cover":
      return <CoverPage key={index} {...common} />;
    case "facts":
      return studio ? <StudioFacts key={index} {...common} /> : <FactsPage key={index} {...common} />;
    case "description":
      return studio ? (
        <StudioDescription key={index} {...common} text={spec.text} />
      ) : (
        <DescriptionPage key={index} {...common} text={spec.text} />
      );
    case "features":
      return studio ? <StudioFeatures key={index} {...common} /> : <FeaturesPage key={index} {...common} />;
    case "statement":
      return <StatementPage key={index} {...common} text={spec.text} />;
    case "photo":
      return <PhotoPage key={index} {...common} url={spec.url} caption={spec.caption} />;
    case "opener":
      return <OpenerPage key={index} {...common} title={spec.title} number={spec.number} url={spec.url} text={spec.text} />;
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
  }
}
