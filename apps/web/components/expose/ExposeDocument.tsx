import type { Expose, Profile, RegionConfig } from "@/lib/types";
import { buildExposeModel } from "@/lib/expose/model";
import { ExposeScope } from "./ExposeScope";
import { renderPage } from "./renderPage";

/**
 * The complete exposé as a stack of A4 pages. This is THE template: the live preview,
 * the browser view and the PDF render route (/render/[id]) all use these components.
 *
 * `watermark` is the value the API reports (always true for the browser preview). Do not
 * add UI that lets users change it; the wizard uses <PreviewViewer>, which hard-codes true.
 */
export function ExposeDocument({
  expose,
  region,
  brand,
  watermark,
  mode = "print",
}: {
  expose: Expose;
  region?: RegionConfig | null;
  brand?: Partial<Profile> | null;
  watermark: boolean;
  mode?: "screen" | "print";
}) {
  const model = buildExposeModel(expose, { region, brand });
  return (
    <ExposeScope model={model} mode={mode}>
      {model.pages.map((spec, i) => renderPage(model, spec, i, { watermark, region: expose.region }))}
    </ExposeScope>
  );
}
