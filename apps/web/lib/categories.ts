import type { LocationCategoryKey } from "./types";

/*
 * Colour per category of places around where the travellers stay, used for pins and chips. The brand tokens still
 * carry the names of the brochure's categories; the mapping below reuses them (violet, pink, amber, red, teal, blue,
 * green).
 */
export const CATEGORY_TOKEN: Record<LocationCategoryKey, string> = {
  sights: "--cat-bildung",
  museums: "--cat-gastronomie",
  food: "--cat-einkaufen",
  cafes: "--cat-sport",
  nature: "--cat-natur",
  transit: "--cat-oepnv",
  pharmacy: "--cat-gesundheit",
};

/** CSS variable per category (var(--token)). */
export const CATEGORY_COLOR_VAR = Object.fromEntries(
  Object.entries(CATEGORY_TOKEN).map(([k, token]) => [k, `var(${token})`]),
) as Record<LocationCategoryKey, string>;
