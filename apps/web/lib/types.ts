/** Hand-written types following API.md (binding contract). */

export type Locale = "de" | "en" | "es";
export type RegionCode = "DE" | "ES" | "GB" | "US" | "AU";
export const REGION_CODES: RegionCode[] = ["DE", "ES", "GB", "US", "AU"];

export type PlanName = "starter" | "pro" | "ultra";
export type BillingInterval = "month" | "year";
export type LayoutStyle = "minimal" | "elegant" | "luxury" | "modern";
export const LAYOUT_STYLES: LayoutStyle[] = ["minimal", "elegant", "luxury", "modern"];

export interface UserPlan {
  name: PlanName;
  interval: BillingInterval;
  status: string;
  current_period_end: string;
  quota_total: number;
  quota_used: number;
  /** Plan that replaces this one when the current period ends (scheduled downgrade). */
  pending?: { name: PlanName; interval: BillingInterval } | null;
  /** The subscription ends at current_period_end. */
  cancel_at_period_end?: boolean;
}

export interface User {
  id: string;
  email: string;
  locale: Locale;
  region: RegionCode;
  has_password: boolean;
  email_verified: boolean;
  plan: UserPlan | null;
  /** Lifetime free exposés left (used after plan quota, before paying). */
  free_exposes_remaining?: number;
}

export interface Palette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
}

/** A generated, parametric design (API: DesignSpec). When present the exposé renders from it, not from layout/palette/fonts. */
export interface DesignSpec {
  version: 1;
  seed: string;
  name: string;
  concept?: string;
  palette: { ink: string; paper: string; panel: string; accent: string; dark: string };
  type: {
    heading: string;
    body: string;
    scale: number;
    heading_weight: 300 | 400 | 500 | 600 | 700;
    heading_case: "none" | "upper";
    tracking: number;
    body_pt: number;
    leading: number;
    heading_italic?: boolean;
    numerals?: "lining" | "oldstyle";
    drop_cap?: boolean;
  };
  shape: {
    device: "diagonal" | "overlap" | "band" | "corner" | "frame" | "stripe" | "circle" | "slab" | "arc" | "dots" | "none";
    angle: number;
    size: number;
    tone: "panel" | "dark" | "accent";
  };
  grid: { margin_mm: number; columns: 1 | 2; gutter_mm: number };
  cover: {
    variant: "bleed" | "diagonal" | "overlap" | "split" | "frame" | "band" | "masthead" | "quarter" | "poster" | "window" | "tiles" | "typeset";
    align: "left" | "center";
    tone: "dark" | "paper" | "accent" | "panel";
    photo_ratio: number;
  };
  furniture: { head: "caps" | "rule" | "minimal" | "none"; foot: "line" | "number" | "none"; section: "numbered" | "ghost" | "rule" | "plain" | "tab" | "stack" | "bar" | "boxed" };
  facts: "table" | "columns" | "cards" | "sidebar" | "ledger" | "zebra";
  gallery: "grid" | "stagger" | "feature" | "mosaic" | "strip" | "stack";
  radius_mm: number;
  /** How inner pages are composed (older designs have none: plain defaults). */
  pages?: {
    compose?: "classic" | "hero" | "split" | "statement";
    rhythm?: "dense" | "paced" | "editorial";
    band: "none" | "photo" | "color" | "tint";
    background: "paper" | "tint" | "alternate";
    text: "plain" | "lead" | "quote" | "sidebar";
    features: "list" | "chips" | "columns" | "numbered";
    contact: "minimal" | "panel" | "split";
    rule: "hairline" | "thick" | "double" | "none";
    image: "flush" | "inset" | "offset";
    density: "airy" | "regular" | "tight";
  };
  /** Hand edits on top of the generated design (page order, moved text blocks). */
  arrange?: { order: string[]; offsets: Record<string, { x: number; y: number }> } | null;
}

export interface Style {
  layout: LayoutStyle;
  palette: Palette;
  /** font pair id, see lib/expose/font-pairs.ts */
  fonts: string;
  /** Generated design; takes precedence over layout/palette/fonts when set. */
  design?: DesignSpec | null;
}

export interface Profile {
  locale: Locale;
  region: RegionCode;
  company: string | null;
  name: string | null;
  phone: string | null;
  email_public: string | null;
  website: string | null;
  address: string | null;
  imprint: string | null;
  brand_color: string | null;
  logo_url: string | null;
  photo_url: string | null;
  house_style: Style | null;
}

export type ExposeStatus = "draft" | "purchased" | "downloaded";

export interface ExposeSummary {
  id: string;
  title: string | null;
  status: ExposeStatus;
  language: Locale;
  region: RegionCode;
  cover_url: string | null;
  created_at: string;
  updated_at: string;
  locked: boolean;
  property_type?: string | null;
  marketing_type?: MarketingType | null;
  city?: string | null;
}

export type MarketingType = "sale" | "rent";

export interface Address {
  street?: string | null;
  number?: string | null;
  zip?: string | null;
  city?: string | null;
  country?: string | null;
}

export interface Energy {
  certificate_type?: string | null;
  value?: number | null;
  carrier?: string | null;
  class?: string | null;
}

export interface ExposeData {
  title?: string | null;
  property_type?: string | null;
  marketing_type?: MarketingType | null;
  price?: number | null;
  area_living?: number | null;
  area_plot?: number | null;
  rooms?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floor?: number | null;
  year_built?: number | null;
  condition?: string | null;
  heating?: string | null;
  features?: string[] | null;
  address?: Address | null;
  energy?: Energy | null;
  commission?: string | null;
  additional_costs?: number | null;
  service_charge?: number | null;
  available_from?: string | null;
  extra?: Record<string, string | number> | null;
}

export type FieldSource = "pdf" | "manual" | "ai";

export interface ExposeFile {
  id: string;
  kind: "photo" | "floorplan";
  url: string;
  position: number;
  is_cover: boolean;
}

export type LocationCategoryKey =
  | "shopping"
  | "transit"
  | "sport"
  | "education"
  | "health"
  | "food"
  | "nature";

export const LOCATION_CATEGORY_KEYS: LocationCategoryKey[] = [
  "shopping",
  "transit",
  "sport",
  "education",
  "health",
  "food",
  "nature",
];

export interface LocationItem {
  name: string;
  distance_m: number;
  /** null when the address is hidden (backend strips coordinates of facilities). */
  lat: number | null;
  lng: number | null;
}

export interface LocationCategory {
  key: LocationCategoryKey;
  items: LocationItem[];
}

export interface LocationResult {
  lat: number;
  lng: number;
  categories: LocationCategory[];
}

export interface ExposeTexts {
  object: string | null;
  location: string | null;
}

export interface Expose extends ExposeSummary {
  data: ExposeData;
  /** Keys are dotted field paths (e.g. "price", "energy.class"). */
  field_sources: Record<string, FieldSource>;
  missing_required: string[];
  style: Style;
  texts: ExposeTexts;
  hide_address: boolean;
  files: ExposeFile[];
  location: LocationResult | null;
  location_analyses_left: number;
  can_download: boolean;
}

export interface ExposePatch {
  data?: DeepPartialNullable<ExposeData>;
  style?: Partial<Style>;
  texts?: Partial<ExposeTexts>;
  hide_address?: boolean;
  language?: Locale;
}

export type DeepPartialNullable<T> = {
  [K in keyof T]?: T[K] extends object | null | undefined
    ? T[K] extends Array<infer U>
      ? U[] | null
      : DeepPartialNullable<NonNullable<T[K]>> | null
    : T[K] | null;
};

export type JobStatus = "pending" | "running" | "done" | "failed";

export interface Job {
  status: JobStatus;
  error_code?: string;
}

export interface PreviewResponse {
  expose: Expose;
  /** Always true for the browser preview. */
  watermark: boolean;
  brand: Partial<Profile> | null;
}

export interface RegionConfig {
  code: RegionCode;
  currency: string;
  area_unit: string;
  required_fields: string[];
  optional_fields: string[];
  energy_classes: string[];
  legal_notes: Record<Locale, string>;
  /** true when the region rules are only placeholders (not legally reviewed). */
  todo_legal_review?: boolean;
}

export interface PlanPrice {
  /** net amount in cents; null = TBD */
  amount: number | null;
  currency: string;
}

export interface BillingPlan {
  name: PlanName;
  prices: { month: PlanPrice | null; year: PlanPrice | null };
  monthly_quota: number | null;
}

export interface Invoice {
  id: string;
  number: string;
  /** All amounts in cents, like the API. */
  amount_net: number;
  tax: number;
  amount_gross: number;
  currency: string;
  issued_at: string;
  pdf_url: string;
}

export interface CheckoutResult {
  url: string | null;
  paid_with_plan?: boolean;
  /** Covered by the user's free exposé. */
  free?: boolean;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message?: string;
    fields?: Record<string, string>;
  };
}
