/**
 * Marketing switches. Sections that need REAL data (customer logos, numbers,
 * testimonials) stay hidden until true data exists (see LANDINGPAGE.md,
 * "Nur echte Zahlen"). Never fill them with made-up values.
 */
export const siteConfig = {
  /** Brand name shown everywhere (logo, titles, texts, structured data). Change it here or set NEXT_PUBLIC_APP_NAME
   *  at build time. A "." in the name is drawn in the accent colour in the logo. The domain is separate (`domain`). */
  name: process.env.NEXT_PUBLIC_APP_NAME || "draftcv.app",
  /** Public origin; set NEXT_PUBLIC_APP_URL at build time (deploy.sh passes the Terraform `domain`). */
  domain: process.env.NEXT_PUBLIC_APP_URL ?? "https://draftcv.app",
  showTrustBar: false,
  showTestimonials: false,
  showAnnouncement: false,
  /** Net price of a single CV in EUR. */
  singlePriceNet: 30,
  /** Net price of one application kit in EUR (API: KIT_PRICE_CENTS; keep both in step). */
  kitPriceNet: 30,
  vatPercent: 19,
  /** Free months on yearly billing. */
  yearlyFreeMonths: 2,
} as const;

/** "Continue with Apple" is shown when the API has Apple credentials (APPLE_* settings); set both together. */
export const appleSignIn = process.env.NEXT_PUBLIC_APPLE_SIGNIN === "1";
/** "Continue with Facebook" is shown when the API has the Meta app's id and secret (FACEBOOK_* settings). */
export const facebookSignIn = process.env.NEXT_PUBLIC_FACEBOOK_SIGNIN === "1";
