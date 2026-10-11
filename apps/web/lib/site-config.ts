/**
 * Marketing switches. Sections that need REAL data (customer logos, numbers,
 * testimonials) stay hidden until true data exists (see LANDINGPAGE.md,
 * "Nur echte Zahlen"). Never fill them with made-up values.
 */
export const siteConfig = {
  name: "expose.ai",
  /** Public origin; set NEXT_PUBLIC_APP_URL at build time (deploy.sh passes the Terraform `domain`). */
  domain: process.env.NEXT_PUBLIC_APP_URL ?? "https://expose-ai.app",
  showTrustBar: false,
  showTestimonials: false,
  showAnnouncement: false,
  /** Net price of a single exposé in EUR. */
  singlePriceNet: 30,
  vatPercent: 19,
  /** Free months on yearly billing. */
  yearlyFreeMonths: 2,
} as const;

export const isMockMode = process.env.NEXT_PUBLIC_MOCK_API === "1";
export const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";
