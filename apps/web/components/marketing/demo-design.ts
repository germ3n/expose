import { SHOWCASE_DESIGNS, showcaseDesign, type ShowcaseId } from "@/lib/demo/showcase-designs";

/** A showcase design by id (never null), so each marketing visual can show the demo packet in a distinct look. */
export function demoDesign(id: ShowcaseId) {
  return showcaseDesign(id) ?? SHOWCASE_DESIGNS[0].design;
}
