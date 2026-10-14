import type { DesignSpec } from "../types";
import { SHOWCASE_DESIGNS } from "../demo/showcase-designs";

/**
 * Design for a book stored without one. Every new book gets its own generated design (API: design.generate_procedural),
 * so this only covers rows from before that and hand-made test data.
 */
export const FALLBACK_DESIGN: DesignSpec = { ...SHOWCASE_DESIGNS[0].design, seed: "fallback", name: "Fallback" };
