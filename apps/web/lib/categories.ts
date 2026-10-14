import type { LocationCategoryKey } from "./types";

/*
 * Colour per category of places around the venue, used for pins and chips. The brand tokens still carry the names
 * of the brochure's categories; the mapping below reuses them (violet, pink, amber, red, teal, blue, green).
 */
export const CATEGORY_TOKEN: Record<LocationCategoryKey, string> = {
  lodging: "--cat-bildung",
  florists: "--cat-gastronomie",
  bakeries: "--cat-einkaufen",
  beauty: "--cat-gesundheit",
  restaurants: "--cat-sport",
  transit: "--cat-oepnv",
  parking: "--cat-natur",
};

/** CSS variable per category (var(--token)). */
export const CATEGORY_COLOR_VAR = Object.fromEntries(
  Object.entries(CATEGORY_TOKEN).map(([k, token]) => [k, `var(${token})`]),
) as Record<LocationCategoryKey, string>;
