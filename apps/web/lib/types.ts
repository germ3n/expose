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

/** Layout change of one page, within the document's own design vocabulary. */
export interface PageLayout {
  compose?: "hero" | "split" | "statement" | "overlay" | null;
  style?: "list" | "cards" | "columns" | "chips" | "grid" | "mosaic" | "strip" | null;
  /** Block keys, top to bottom. */
  order?: string[];
}

/** Hand-set properties of one element (a block of one page). Unset = what the design gives it. */
export interface ElementStyle {
  /** Scale of the whole element, 0.6 to 1.8. */
  size?: number | null;
  weight?: number | null;
  color?: string | null;
  align?: "left" | "center" | "right" | null;
  case?: "none" | "upper" | null;
  /** Background and corner radius (mm) of the items of a list-like element: chips, cards, figures. */
  bg?: string | null;
  radius?: number | null;
}

export interface DesignArrange {
  order: string[];
  offsets: Record<string, { x: number; y: number }>;
  /** "<page id>.<block>" -> properties of that one element. */
  styles?: Record<string, ElementStyle>;
  /** Page ids left out of the brochure. */
  hidden?: string[];
  layouts?: Record<string, PageLayout>;
}

export type DesignPalette = DesignSpec["palette"];
export interface DesignPalettes {
  /** The broker's own colours: the saved house style, else a palette keyed to the brand colour. */
  own: DesignPalette | null;
  palettes: { name: string; night: boolean; palette: DesignPalette }[];
}

/** A generated, parametric design (API: DesignSpec, version 2). When present the exposé renders from it, not from layout/palette/fonts. */
export interface DesignSpec {
  version: 2;
  seed: string;
  name: string;
  concept?: string;
  palette: { ink: string; paper: string; panel: string; accent: string; dark: string };
  type: {
    heading: string;
    body: string;
    scale: number;
    weight: number;
    case: "none" | "upper";
    tracking: number;
    body_pt: number;
    leading: number;
    italic: boolean;
  };
  frame: {
    margin_mm: number;
    head: "none" | "minimal" | "rule";
    foot: "none" | "number" | "rule";
    title: "plain" | "rule" | "tag" | "number" | "bar";
    device: "none" | "bar" | "edge" | "corner" | "frame" | "dots";
    device_tone: "accent" | "dark" | "panel";
    device_size: number;
    background: "paper" | "panel";
    density: "airy" | "regular" | "tight";
    image: "flush" | "inset";
    radius_mm: number;
  };
  cover: {
    variant: "bleed" | "split" | "band" | "frame" | "type";
    tone: "dark" | "paper" | "accent" | "panel";
    align: "left" | "center";
    /** Show the broker's logo / name on the cover. */
    mark: boolean;
  };
  pages: {
    compose: "hero" | "split" | "statement" | "overlay";
    rhythm: "dense" | "paced" | "editorial";
    facts: "list" | "cards" | "columns";
    features: "list" | "chips" | "columns";
    gallery: "grid" | "mosaic" | "strip";
  };
  /** Hand edits on top of the generated design (page order, moved text blocks). */
  arrange?: DesignArrange | null;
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
  event_type?: EventType | null;
  /** The day of the event (ISO date from the form, or free text from an import). */
  date?: string | null;
  city?: string | null;
  guests?: number | null;
  /** For the dashboard card preview (rendered cover page when there is no cover photo). */
  design?: DesignSpec | null;
}

export type EventType = "wedding" | "birthday" | "anniversary" | "corporate" | "conference" | "party" | "other";
export const EVENT_TYPES: EventType[] = ["wedding", "birthday", "anniversary", "corporate", "conference", "party", "other"];

export type VendorCategory =
  | "venue" | "catering" | "photo" | "video" | "music" | "flowers" | "cake" | "attire" | "beauty" | "decor"
  | "transport" | "stationery" | "rentals" | "officiant" | "lodging" | "other";
export const VENDOR_CATEGORIES: VendorCategory[] = [
  "venue", "catering", "photo", "video", "music", "flowers", "cake", "attire", "beauty", "decor", "transport",
  "stationery", "rentals", "officiant", "lodging", "other",
];

export interface Address {
  street?: string | null;
  number?: string | null;
  zip?: string | null;
  city?: string | null;
  country?: string | null;
}

export interface KeyDate {
  date: string;
  label: string;
}

/** A vendor the organiser has in mind or has booked. */
export interface VendorPref {
  category: VendorCategory;
  name: string;
  note?: string | null;
  booked: boolean;
}

export interface TimelineItem {
  /** "12 months before", "6 weeks before", or a date. */
  when: string;
  task: string;
  done: boolean;
}

export interface ScheduleItem {
  time: string;
  item: string;
  who?: string | null;
}

export interface BudgetLine {
  category: string;
  percent: number;
  note?: string | null;
}

export interface Inquiry {
  category: string;
  subject: string;
  body: string;
}

/** The planning packet of one event. The guest list lives apart (Expose.guest_list). */
export interface ExposeData {
  title?: string | null;
  event_type?: EventType | null;
  hosts?: string | null;
  /** ISO yyyy-mm-dd from the form. */
  date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  /** Expected guests (the guest list may not be complete yet). */
  guests?: number | null;
  budget?: number | null;
  currency?: Currency | null;
  vibe?: string | null;
  venue_name?: string | null;
  address?: Address | null;
  /** Seats per table for the seating chart (unset: 8). */
  table_size?: number | null;
  key_dates?: KeyDate[] | null;
  vendors?: VendorPref[] | null;
  /* written by the AI plan, then edited by hand */
  timeline?: TimelineItem[] | null;
  schedule?: ScheduleItem[] | null;
  budget_split?: BudgetLine[] | null;
  inquiries?: Inquiry[] | null;
}

export type Currency = "EUR" | "GBP" | "USD" | "CHF";
export const CURRENCIES: Currency[] = ["EUR", "GBP", "USD", "CHF"];

export type Rsvp = "pending" | "yes" | "no";

export interface Guest {
  id: string;
  name: string;
  /** null in the render payload (never printed). */
  email?: string | null;
  group?: string | null;
  plus_ones: number;
  dietary?: string | null;
  rsvp: Rsvp;
  note?: string | null;
  /** "rsvp": added by the guest through the RSVP link. */
  source: "manual" | "rsvp";
  /** The guest consented on the RSVP page to storing their dietary needs (health / religious data). */
  dietary_consent?: boolean;
  updated_at: string;
}

export type GuestInput = Omit<Guest, "id" | "source" | "updated_at" | "dietary_consent">;

/** What the public RSVP page shows about the event. */
export interface RsvpEvent {
  title: string | null;
  event_type: EventType | null;
  hosts: string | null;
  date: string | null;
  start_time: string | null;
  venue_name: string | null;
  city: string | null;
  language: Locale;
  /** Accent colour of the packet's design. */
  accent: string | null;
}

export interface RsvpAnswer {
  name: string;
  email?: string | null;
  attending: boolean;
  plus_ones: number;
  dietary?: string | null;
  /** Explicit consent (Art. 9 GDPR); required when `dietary` is given. */
  dietary_consent: boolean;
  note?: string | null;
  captcha?: string | null;
}

export type FieldSource = "pdf" | "web" | "manual" | "ai";

export interface ExposeFile {
  id: string;
  kind: "photo" | "floorplan";
  url: string;
  position: number;
  is_cover: boolean;
}

export type LocationCategoryKey = "lodging" | "florists" | "bakeries" | "beauty" | "restaurants" | "transit" | "parking";

export const LOCATION_CATEGORY_KEYS: LocationCategoryKey[] = [
  "lodging",
  "florists",
  "bakeries",
  "beauty",
  "restaurants",
  "transit",
  "parking",
];

export interface LocationItem {
  /** Row id (remove by it). Demo data has none. */
  id?: string;
  /** Added by hand instead of found by the analysis; has no map pin. */
  custom?: boolean;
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
  /** Introduction at the start of the packet. */
  welcome: string | null;
  /** The venue and its surroundings. */
  location: string | null;
  /** The organiser's note on the last page; empty = the standard sentence. */
  contact?: string | null;
}

export interface Expose extends ExposeSummary {
  data: ExposeData;
  /** Keys are dotted field paths (e.g. "date", "address.city"). */
  field_sources: Record<string, FieldSource>;
  missing_required: string[];
  style: Style;
  texts: ExposeTexts;
  hide_address: boolean;
  files: ExposeFile[];
  /** This exposé's own logo for the page footers; null = the profile logo is used there too. */
  footer_logo_url?: string | null;
  location: LocationResult | null;
  location_analyses_left: number;
  can_download: boolean;
  /** The guest list (editable after the download too). */
  guest_list: Guest[];
  /** "/rsvp/<token>" while guests can answer online (premium); null otherwise. */
  rsvp_link?: string | null;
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
  required_fields: string[];
  optional_fields: string[];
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

/** Affiliate programme: personal code/link (null until created) and what it brought in. */
export interface Affiliate {
  code: string | null;
  link: string | null;
  signups: number;
  customers: number;
  /** Referral rewards in free brochures (0 = none): per confirmed sign-up for the inviter / the new account. */
  reward_inviter: number;
  reward_invitee: number;
  /** Granted once the invited account has confirmed its e-mail address, or only once it has paid. */
  reward_after: "signup" | "payment";
  /** How many sign-ups can earn the inviter a reward (0 = no cap) and how many already did. */
  reward_cap: number;
  rewarded_signups: number;
}

export type SupportTopic = "general" | "billing" | "technical" | "privacy" | "feedback";
export const SUPPORT_TOPICS: SupportTopic[] = ["general", "billing", "technical", "privacy", "feedback"];
