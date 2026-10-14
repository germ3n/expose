import type { Expose, ExposeFile, LocationResult, Profile, Style } from "../types";
import { DEFAULT_PALETTE, PALETTE_PRESETS } from "../expose/palette";
import { computeMissing } from "../expose/fields";
import { regionConfigFor } from "./regions";

/**
 * Clearly fake demo data: used by the landing page, the examples gallery and the sign-in showcase.
 */

export const DEMO_PHOTOS = [
  "/demo/house.svg",
  "/demo/room.svg",
  "/demo/kitchen.svg",
  "/demo/room.svg",
  "/demo/kitchen.svg",
];

export function demoFiles(): ExposeFile[] {
  const photos: ExposeFile[] = DEMO_PHOTOS.map((url, i) => ({
    id: `demo-photo-${i + 1}`,
    kind: "photo",
    url,
    position: i,
    is_cover: i === 0,
  }));
  return [...photos, { id: "demo-plan-1", kind: "floorplan", url: "/demo/floorplan.svg", position: 10, is_cover: false }];
}

export const DEMO_LOCATION: LocationResult = {
  lat: 48.1351,
  lng: 11.582,
  categories: [
    {
      key: "groceries",
      items: [
        { name: "Supermarkt Mitte", distance_m: 220, lat: 48.1366, lng: 11.5846 },
        { name: "Bäckerei Sonnenschein", distance_m: 140, lat: 48.1338, lng: 11.5791 },
      ],
    },
    { key: "food", items: [{ name: "Café Lindenhof", distance_m: 180, lat: 48.1347, lng: 11.5838 }, { name: "Trattoria Roma", distance_m: 350, lat: 48.1359, lng: 11.5869 }] },
    {
      key: "transit",
      items: [
        { name: "U-Bahn Hauptplatz", distance_m: 450, lat: 48.1389, lng: 11.5801 },
        { name: "Bushaltestelle Mitte", distance_m: 120, lat: 48.1356, lng: 11.5833 },
      ],
    },
    { key: "health", items: [{ name: "Apotheke Mitte", distance_m: 310, lat: 48.1372, lng: 11.5788 }, { name: "Klinikum Zentrum", distance_m: 1200, lat: 48.1301, lng: 11.5899 }] },
    { key: "sights", items: [{ name: "Altes Rathaus", distance_m: 640, lat: 48.1311, lng: 11.5868 }] },
    { key: "nature", items: [{ name: "Stadtpark", distance_m: 700, lat: 48.1398, lng: 11.5872 }] },
    { key: "nightlife", items: [{ name: "Laternen-Bar", distance_m: 520, lat: 48.1325, lng: 11.5776 }] },
  ],
};

export const DEMO_TEXT_WELCOME =
  "Herzlich willkommen in der Altbauwohnung am Stadtpark! Wir freuen uns, dass Sie Ihre Tage in München bei uns verbringen.\n\nDie Wohnung liegt im dritten Stock eines ruhigen Altbaus, mit hohen Decken, einem sonnigen Balkon und einer voll ausgestatteten Küche. Alles Wichtige für Ihre Ankunft, das WLAN und die Hausregeln finden Sie auf den nächsten Seiten.\n\nWir wünschen Ihnen eine schöne Zeit.";
export const DEMO_TEXT_LOCATION =
  "Für den ersten Einkauf liegt der Supermarkt Mitte nur 220 m entfernt, die Bäckerei Sonnenschein öffnet direkt an der Ecke. Die Apotheke Mitte erreichen Sie in fünf Gehminuten, die U-Bahn am Hauptplatz in etwa 450 m.\n\nUnser Lieblingsfrühstück gibt es im Café Lindenhof. Abends lohnt der Spaziergang zum Alten Rathaus und durch den Stadtpark, und wer danach noch ausgehen möchte, ist in der Laternen-Bar richtig.";

export const DEMO_BRAND: Partial<Profile> = {
  company: null,
  name: "Alex & Sam",
  phone: "+49 89 000000",
  email_public: "hallo@staydraft.app",
  website: null,
  address: null,
  logo_url: null,
  photo_url: null,
  brand_color: null,
};

export function demoStyle(layout: Style["layout"] = "elegant", palette = DEFAULT_PALETTE, fonts = "classic"): Style {
  return { layout, palette, fonts };
}

const LAYOUT_DEFAULTS: Record<Style["layout"], { palette: number; fonts: string }> = {
  minimal: { palette: 0, fonts: "modern" },
  elegant: { palette: 1, fonts: "elegant" },
  luxury: { palette: 3, fonts: "luxury" },
  modern: { palette: 5, fonts: "editorial" },
};

/** Recommended palette and fonts for a layout style (used by the gallery and style picker). */
export function styleDefaults(layout: Style["layout"]): Style {
  const d = LAYOUT_DEFAULTS[layout];
  return { layout, palette: PALETTE_PRESETS[d.palette].palette, fonts: d.fonts };
}

/** A full demo welcome book (status draft). */
export function sampleExpose(overrides: Partial<Expose> = {}, layout: Style["layout"] = "elegant"): Expose {
  const region = overrides.region ?? "DE";
  const data: Expose["data"] = {
    title: "Altbauwohnung am Stadtpark",
    property_type: "apartment",
    guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    address: { street: "Beispielstraße", number: "12", zip: "80331", city: "München", country: "DE" },
    checkin_from: "15:00",
    checkin_until: "22:00",
    checkout_by: "11:00",
    wifi_name: "Stadtpark-Gast",
    wifi_password: "sonnenbalkon24",
    parking: "Kostenlos in der Seitenstraße, Anwohnerzone beachten",
    checkin_notes:
      "Der Schlüsselkasten hängt rechts neben der Haustür. Den Code schicken wir Ihnen am Anreisetag.\nDie Wohnung liegt im dritten Stock links, einen Aufzug gibt es nicht.",
    checkout_notes: "Bitte schalten Sie die Spülmaschine ein, bringen Sie den Müll in den Hof und legen Sie den Schlüssel zurück in den Kasten.",
    rules: ["no_smoking", "quiet_hours", "no_parties", "recycling"],
    extra: { Heizung: "Thermostat im Flur, bitte nicht über 22 °C", Waschmaschine: "Im Bad, Waschmittel unter dem Waschbecken" },
    favourites: [
      { name: "Café Lindenhof", category: "cafe", note: "Das beste Frühstück der Straße, am Wochenende früh kommen." },
      { name: "Viktualienmarkt", category: "shop", note: "Samstags für Käse, Obst und eine Weißwurst." },
      { name: "Englischer Garten", category: "nature", note: "Mit dem Rad in zehn Minuten, im Sommer zum Eisbach." },
    ],
    ...(overrides.data ?? {}),
  };
  const required = regionConfigFor(region).required_fields;
  return {
    id: "demo",
    title: data.title ?? null,
    status: "draft",
    language: "de",
    region,
    cover_url: DEMO_PHOTOS[0],
    created_at: "2026-10-08T10:00:00Z",
    updated_at: "2026-10-08T10:00:00Z",
    locked: false,
    data,
    field_sources: {},
    missing_required: computeMissing(data, required),
    style: styleDefaults(layout),
    texts: { welcome: DEMO_TEXT_WELCOME, location: DEMO_TEXT_LOCATION },
    hide_address: false,
    files: demoFiles(),
    location: DEMO_LOCATION,
    location_analyses_left: 2,
    can_download: false,
    ...overrides,
  };
}
