/** Hand-written types following API.md (binding contract). */

export type Locale = "de" | "en" | "es";
export type RegionCode = "DE" | "ES" | "GB" | "US" | "AU";
export const REGION_CODES: RegionCode[] = ["DE", "ES", "GB", "US", "AU"];

export type PlanName = "starter" | "pro" | "ultra";
export type BillingInterval = "month" | "year";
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
  /** Lifetime free CVs left (used after plan quota, before paying). */
  free_exposes_remaining?: number;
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
  /** Covered by the user's free CV. */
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
  /** Referral rewards in free CVs (0 = none): per confirmed sign-up for the inviter / the new account. */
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

/** Account settings; company, name and address are printed on invoices. */
export interface Profile {
  locale: Locale;
  region: RegionCode;
  company: string | null;
  name: string | null;
  address: string | null;
}

export type ExposeStatus = "draft" | "purchased" | "downloaded";

/** One document in the list: a CV, or an application kit (the API calls documents "exposes", from the product's
 * first version). */
export interface ExposeSummary {
  id: string;
  /** The name on the CV; for a kit "Company · Role". */
  title: string | null;
  status: ExposeStatus;
  language: Locale;
  kind: "cv" | "kit";
  created_at: string;
  updated_at: string;
  /** Downloaded: final, no further edits. */
  locked: boolean;
}

export interface Expose extends ExposeSummary {
  /** Paid for, or an allowance (plan / free CV) covers it. */
  can_download: boolean;
}
