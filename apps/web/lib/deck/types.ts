/** Pitch-deck content types — mirror of apps/api/app/deck.py. The slide renderer and wizard both use these. */

export const SLIDE_TYPES = [
  "cover",
  "problem",
  "solution",
  "product",
  "market",
  "business_model",
  "traction",
  "competition",
  "gtm",
  "team",
  "financials",
  "ask",
] as const;

export type SlideType = (typeof SLIDE_TYPES)[number];

/** Short section label shown on each slide (kicker). */
export const SLIDE_LABEL: Record<SlideType, string> = {
  cover: "",
  problem: "Problem",
  solution: "Solution",
  product: "Product",
  market: "Market",
  business_model: "Business model",
  traction: "Traction",
  competition: "Competition",
  gtm: "Go-to-market",
  team: "Team",
  financials: "Financials",
  ask: "The ask",
};

export interface Metric {
  label: string;
  value: string;
}

export interface Slide {
  type: SlideType;
  headline?: string | null;
  subhead?: string | null;
  body?: string | null;
  bullets?: string[] | null;
  metrics?: Metric[] | null;
  note?: string | null;
}

export type DeckStage = "idea" | "pre_seed" | "seed" | "series_a" | "series_b" | "growth";

export interface DeckData {
  company?: string | null;
  tagline?: string | null;
  industry?: string | null;
  stage?: DeckStage | null;
  website?: string | null;
  raising?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  theme?: string | null;
  slides: Slide[];
}
