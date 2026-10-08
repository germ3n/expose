import type { LocationCategoryKey } from "./types";

/** CSS variable (from brand tokens) per location category: used for pins and chips. */
export const CATEGORY_COLOR_VAR: Record<LocationCategoryKey, string> = {
  shopping: "var(--cat-einkaufen)",
  transit: "var(--cat-oepnv)",
  sport: "var(--cat-sport)",
  education: "var(--cat-bildung)",
  health: "var(--cat-gesundheit)",
  food: "var(--cat-gastronomie)",
  nature: "var(--cat-natur)",
};

/** Token names (without var()) for reading the computed value, e.g. for Google Maps markers. */
export const CATEGORY_TOKEN: Record<LocationCategoryKey, string> = {
  shopping: "--cat-einkaufen",
  transit: "--cat-oepnv",
  sport: "--cat-sport",
  education: "--cat-bildung",
  health: "--cat-gesundheit",
  food: "--cat-gastronomie",
  nature: "--cat-natur",
};
