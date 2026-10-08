import type { ExposeData, LayoutStyle } from "../types";

/** Suggest a layout style that fits the property (user can always change it). */
export function suggestStyle(data: ExposeData | null | undefined): LayoutStyle {
  const d = data ?? {};
  const price = d.price ?? 0;
  const highPrice = d.marketing_type === "rent" ? price >= 3500 : price >= 1_000_000;
  if (highPrice) return "luxury";
  if (typeof d.year_built === "number" && d.year_built >= 2012) return "modern";
  if (typeof d.year_built === "number" && d.year_built < 1950) return "elegant";
  if ((d.rooms ?? 0) <= 2 && price > 0) return "minimal";
  return "elegant";
}
