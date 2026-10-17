/**
 * Marketing switches. Sections that need REAL data (customer logos, numbers,
 * testimonials) stay hidden until true data exists (see LANDINGPAGE.md,
 * "Nur echte Zahlen"). Never fill them with made-up values.
 */
export const siteConfig = {
  /** Brand name shown everywhere (logo, titles, texts, structured data). Change it here or set NEXT_PUBLIC_APP_NAME
   *  at build time. A "." in the name is drawn in the accent colour in the logo. The domain is separate (`domain`). */
  name: process.env.NEXT_PUBLIC_APP_NAME || "exposé-ai.app",
  /** Public origin; set NEXT_PUBLIC_APP_URL at build time (deploy.sh passes the Terraform `domain`). */
  domain: process.env.NEXT_PUBLIC_APP_URL ?? "https://expose-ai.app",
  showTrustBar: false,
  showTestimonials: false,
  showAnnouncement: false,
  /** Net price of a single exposé in EUR (shown with VAT first, see grossPrice). */
  singlePriceNet: 30,
  vatPercent: 19,
  /** Free months on yearly billing. */
  yearlyFreeMonths: 2,
} as const;

export const isMockMode = process.env.NEXT_PUBLIC_MOCK_API === "1";
export const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";
/** Data backend for the exposé: "google" (static image) or "osm"/"geoapify"/anything else (tile mosaic); "" =
 *  auto (Google when a key is set). Only "google" vs not matters here; the tile source is mapTileUrl. Keep it in
 *  sync with the API's MAPS_PROVIDER so the pins and the base layer agree. */
export const mapsProvider = process.env.NEXT_PUBLIC_MAPS_PROVIDER ?? "";
/** `{z}/{x}/{y}` raster tile template used whenever the base layer is not Google. Defaults to the public OSM
 *  server (rate limited, not for heavy use); in production point it at MapTiler
 *  (`https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=KEY`), Geoapify
 *  (`https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=KEY`), Stadia, or your own. The key here
 *  is a public client key (restrict it by referrer at the provider). */
export const mapTileUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
/** Attribution shown on the tile map; required by every tile provider (set it to match whichever you use). */
export const mapTileAttribution = process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION || "© OpenStreetMap contributors";
/** "Continue with Apple" is shown when the API has Apple credentials (APPLE_* settings); set both together. */
export const appleSignIn = process.env.NEXT_PUBLIC_APPLE_SIGNIN === "1";
/** "Continue with Facebook" is shown when the API has the Meta app's id and secret (FACEBOOK_* settings). */
export const facebookSignIn = process.env.NEXT_PUBLIC_FACEBOOK_SIGNIN === "1";

/**
 * The price a customer pays (net plus German VAT, rounded to the cent). We sell to consumers too, so prices are shown
 * with VAT first (Preisangabenverordnung); the net price is shown next to it for business customers.
 */
export function grossPrice(net: number): number {
  return Math.round(net * (100 + siteConfig.vatPercent)) / 100;
}
