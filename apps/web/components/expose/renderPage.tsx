import type { ExposeModel, PageSpec } from "@/lib/expose/model";
import { renderPage2 } from "./d2/render";

/** Render one page of the planning packet from its spec (always the generated-design renderer). */
export function renderPage(
  model: ExposeModel,
  spec: PageSpec,
  index: number,
  opts: { watermark: boolean; region?: string },
) {
  return renderPage2(model, spec, index, opts);
}
