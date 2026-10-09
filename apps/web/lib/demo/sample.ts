import type { Expose, ExposeFile, LocationResult, Profile, Style } from "../types";
import { DEFAULT_PALETTE, PALETTE_PRESETS } from "../expose/palette";
import { computeMissing } from "../expose/fields";
import { regionConfigFor } from "./regions";

/**
 * Clearly fake demo data: used by the landing page, the examples gallery,
 * the template preview in the style picker and the mock API.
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
      key: "shopping",
      items: [
        { name: "Supermarkt Mitte", distance_m: 220, lat: 48.1366, lng: 11.5846 },
        { name: "Drogerie am Platz", distance_m: 380, lat: 48.1338, lng: 11.5791 },
      ],
    },
    {
      key: "transit",
      items: [
        { name: "U-Bahn Hauptplatz", distance_m: 450, lat: 48.1389, lng: 11.5801 },
        { name: "Bushaltestelle Mitte", distance_m: 120, lat: 48.1356, lng: 11.5833 },
      ],
    },
    { key: "education", items: [{ name: "Grundschule am Park", distance_m: 640, lat: 48.1311, lng: 11.5868 }] },
    { key: "health", items: [{ name: "Apotheke Mitte", distance_m: 310, lat: 48.1372, lng: 11.5788 }] },
    { key: "food", items: [{ name: "Café Lindenhof", distance_m: 180, lat: 48.1347, lng: 11.5838 }] },
    { key: "sport", items: [{ name: "Fitnessstudio Zentrum", distance_m: 520, lat: 48.1325, lng: 11.5776 }] },
    { key: "nature", items: [{ name: "Stadtpark", distance_m: 700, lat: 48.1398, lng: 11.5872 }] },
  ],
};

export const DEMO_TEXT_OBJECT =
  "Diese helle 3-Zimmer-Wohnung in zentraler Lage überzeugt durch ihren durchdachten Grundriss und die hochwertige Ausstattung. Große Fensterflächen sorgen für viel Tageslicht, der offene Wohn- und Essbereich bildet das Herzstück der Wohnung.\n\nDie moderne Einbauküche, das Parkett in allen Wohnräumen und der sonnige Balkon machen das Objekt zu einem Zuhause, in dem man sich sofort wohlfühlt.";
export const DEMO_TEXT_LOCATION =
  "Die Wohnung liegt in einer ruhigen Seitenstraße im Zentrum. Einkaufsmöglichkeiten, Cafés und die U-Bahn erreichen Sie in wenigen Gehminuten. Der Stadtpark lädt zu Spaziergängen und Sport im Grünen ein.";

export const DEMO_BRAND: Partial<Profile> = {
  company: "Muster Immobilien",
  name: "Alex Beispiel",
  phone: "+49 89 000000",
  email_public: "kontakt@example-expose.tld",
  website: "www.example-expose.tld",
  address: "Musterstraße 1, 80331 München",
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

/** A full demo exposé (status draft). */
export function sampleExpose(overrides: Partial<Expose> = {}, layout: Style["layout"] = "elegant"): Expose {
  const region = overrides.region ?? "DE";
  const data: Expose["data"] = {
    title: "Helle 3-Zimmer-Wohnung im Zentrum",
    property_type: "apartment",
    marketing_type: "sale",
    price: 489000,
    area_living: 94.5,
    rooms: 3,
    bedrooms: 2,
    bathrooms: 1,
    floor: 3,
    year_built: 1998,
    condition: "well_kept",
    heating: "district_heating",
    features: ["balcony", "elevator", "cellar", "parking", "fitted_kitchen", "parquet"],
    address: { street: "Beispielstraße", number: "12", zip: "80331", city: "München", country: "Deutschland" },
    energy: { certificate_type: "demand", value: 78, carrier: "district_heating", class: "C" },
    commission: "3,57 % inkl. MwSt. vom Kaufpreis",
    additional_costs: 280,
    service_charge: 310,
    available_from: "2026-12-01",
    extra: {},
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
    texts: { object: DEMO_TEXT_OBJECT, location: DEMO_TEXT_LOCATION },
    hide_address: false,
    files: demoFiles(),
    location: DEMO_LOCATION,
    location_analyses_left: 2,
    can_download: false,
    ...overrides,
  };
}
