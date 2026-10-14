import type { LocationCategoryKey } from "./types";

/*
 * Colour per neighbourhood category, used for pins and chips. The brand tokens still carry the names of the
 * brochure's categories; the mapping below reuses them (amber, pink, blue, red, violet, green, teal).
 */
export const CATEGORY_TOKEN: Record<LocationCategoryKey, string> = {
  groceries: "--cat-einkaufen",
  food: "--cat-gastronomie",
  transit: "--cat-oepnv",
  health: "--cat-gesundheit",
  sights: "--cat-bildung",
  nature: "--cat-natur",
  nightlife: "--cat-sport",
};

/** CSS variable per category (var(--token)). */
export const CATEGORY_COLOR_VAR = Object.fromEntries(
  Object.entries(CATEGORY_TOKEN).map(([k, token]) => [k, `var(${token})`]),
) as Record<LocationCategoryKey, string>;
