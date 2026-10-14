import type { Expose, ExposeFile, Guest, LocationResult, Profile, Style } from "../types";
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
  lat: 52.3906,
  lng: 13.0645,
  categories: [
    { key: "lodging", items: [{ name: "Hotel am Park", distance_m: 650, lat: 52.3941, lng: 13.0612 }, { name: "Landhaus Linde", distance_m: 1400, lat: 52.3851, lng: 13.0721 }] },
    { key: "florists", items: [{ name: "Blumen Mira", distance_m: 900, lat: 52.3928, lng: 13.0702 }] },
    { key: "bakeries", items: [{ name: "Tortenatelier", distance_m: 1200, lat: 52.3866, lng: 13.0583 }] },
    { key: "beauty", items: [{ name: "Salon Belle", distance_m: 800, lat: 52.3889, lng: 13.0688 }] },
    { key: "restaurants", items: [{ name: "Trattoria Roma", distance_m: 450, lat: 52.3915, lng: 13.0661 }] },
    { key: "transit", items: [{ name: "Bahnhof Potsdam", distance_m: 2100, lat: 52.3912, lng: 13.0669 }, { name: "Taxistand Markt", distance_m: 700, lat: 52.3899, lng: 13.0633 }] },
    { key: "parking", items: [{ name: "Parkplatz Lindenweg", distance_m: 150, lat: 52.3902, lng: 13.0651 }] },
  ],
};

export const DEMO_TEXT_WELCOME =
  "Willkommen zur Planung der Hochzeit von Anna und Ben am Samstag, dem 12. Juni 2027, auf Gut Lindenhof bei Potsdam. Gewünscht ist ein entspanntes Gartenfest in Salbeigrün und Creme, mit langen Tafeln, vielen Kerzen und Musik bis spät in die Nacht.\n\nIn dieser Mappe finden Sie den Zeitplan bis zum großen Tag, die Aufteilung des Budgets, den Ablauf des Tages, Anfragen an die Dienstleister, die noch fehlen, und einen ersten Sitzplan.";
export const DEMO_TEXT_LOCATION =
  "Gut Lindenhof liegt am Rand von Potsdam. Für Gäste, die übernachten, ist das Hotel am Park nur 650 m entfernt, das Landhaus Linde etwa 1,4 km. Direkt am Gut gibt es einen Parkplatz, ein Taxistand ist rund 700 m entfernt, der Bahnhof Potsdam etwa 2 km.\n\nFür die Vorbereitungen sind Blumen Mira, das Tortenatelier und der Salon Belle in der Nähe.";

export const DEMO_BRAND: Partial<Profile> = {
  company: null,
  name: "Anna Weber",
  phone: "+49 30 000000",
  email_public: "anna@example.com",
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

const DEMO_GUESTS: Guest[] = [
  ["Inge Weber", "Familie Braut", 1, "yes", null], ["Peter Weber", "Familie Braut", 0, "yes", null], ["Lena Weber", "Familie Braut", 1, "yes", "vegetarisch"],
  ["Karl Brandt", "Familie Bräutigam", 1, "yes", null], ["Sophie Brandt", "Familie Bräutigam", 0, "pending", null], ["Max Brandt", "Familie Bräutigam", 1, "yes", null],
  ["Mia Koch", "Freunde", 1, "yes", "vegan"], ["Jonas Hahn", "Freunde", 0, "yes", null], ["Clara Wolf", "Freunde", 1, "pending", null], ["Tom Berg", "Freunde", 0, "no", null],
  ["Julia Klein", "Kollegen", 0, "yes", null], ["David Roth", "Kollegen", 1, "yes", "glutenfrei"], ["Nora Fuchs", "Kollegen", 0, "yes", null],
].map(([name, group, plus_ones, rsvp, dietary], i) => ({
  id: `demo-guest-${i + 1}`,
  name: name as string,
  group: group as string,
  plus_ones: plus_ones as number,
  rsvp: rsvp as Guest["rsvp"],
  dietary: dietary as string | null,
  email: null,
  note: null,
  source: "manual",
  updated_at: "2026-10-08T10:00:00Z",
}));

/** A full demo planning packet (status draft). */
export function sampleExpose(overrides: Partial<Expose> = {}, layout: Style["layout"] = "elegant"): Expose {
  const region = overrides.region ?? "DE";
  const data: Expose["data"] = {
    title: "Hochzeit Anna & Ben",
    event_type: "wedding",
    hosts: "Anna Weber & Ben Brandt",
    date: "2027-06-12",
    start_time: "14:00",
    end_time: "01:00",
    guests: 80,
    budget: 25000,
    currency: "EUR",
    vibe: "Entspanntes Gartenfest in Salbeigrün und Creme, lange Tafeln, viele Kerzen",
    venue_name: "Gut Lindenhof",
    address: { street: "Lindenweg", number: "3", zip: "14469", city: "Potsdam", country: "DE" },
    table_size: 8,
    key_dates: [
      { date: "2026-12-01", label: "Save-the-Date verschicken" },
      { date: "2027-03-01", label: "Rückmeldefrist der Gäste" },
      { date: "2027-05-15", label: "Finale Gästezahl an das Catering" },
    ],
    vendors: [
      { category: "venue", name: "Gut Lindenhof", note: "Garten und Scheune, bis 1 Uhr", booked: true },
      { category: "photo", name: "", note: "Reportagestil, keine gestellten Gruppenfotos", booked: false },
      { category: "music", name: "", note: "DJ, ab 21 Uhr", booked: false },
      { category: "flowers", name: "Blumen Mira", note: "Wiesenblumen, Salbei", booked: true },
    ],
    timeline: [
      { when: "12 Monate vorher", task: "Budget und Gästeliste festlegen", done: true },
      { when: "10 Monate vorher", task: "Location und Catering buchen", done: true },
      { when: "8 Monate vorher", task: "Fotograf und Musik buchen", done: false },
      { when: "6 Monate vorher", task: "Save-the-Date verschicken", done: false },
      { when: "4 Monate vorher", task: "Einladungen verschicken", done: false },
      { when: "6 Wochen vorher", task: "Finale Gästezahl an das Catering", done: false },
      { when: "2 Wochen vorher", task: "Sitzplan festlegen", done: false },
      { when: "1 Woche vorher", task: "Ablauf mit allen Dienstleistern bestätigen", done: false },
    ],
    schedule: [
      { time: "13:00", item: "Aufbau, Dekoration", who: "Location" },
      { time: "14:00", item: "Ankunft der Gäste, Empfang", who: "Location" },
      { time: "14:30", item: "Freie Trauung im Garten", who: "Trauredner" },
      { time: "15:15", item: "Sektempfang, Gruppenfotos", who: "Fotograf" },
      { time: "18:00", item: "Abendessen an langen Tafeln", who: "Catering" },
      { time: "20:30", item: "Reden und Torte", who: "Trauzeugen" },
      { time: "21:00", item: "Eröffnungstanz, Party", who: "DJ" },
      { time: "01:00", item: "Ende", who: "Location" },
    ],
    budget_split: [
      { category: "Location & Catering", percent: 45, note: "Essen, Getränke, Service" },
      { category: "Foto & Video", percent: 12, note: null },
      { category: "Musik", percent: 8, note: null },
      { category: "Blumen & Deko", percent: 10, note: null },
      { category: "Kleidung & Styling", percent: 10, note: null },
      { category: "Papeterie & Sonstiges", percent: 5, note: null },
      { category: "Puffer", percent: 10, note: "Für Unvorhergesehenes" },
    ],
    inquiries: [
      {
        category: "photo",
        subject: "Hochzeitsreportage am 12. Juni 2027",
        body: "Guten Tag,\n\nwir heiraten am 12. Juni 2027 auf Gut Lindenhof bei Potsdam, mit etwa 80 Gästen, und suchen eine Fotografin oder einen Fotografen im Reportagestil, von der Trauung um 14:30 Uhr bis zum Eröffnungstanz. Haben Sie an diesem Tag Zeit, und was würde es kosten?\n\nViele Grüße",
      },
      {
        category: "music",
        subject: "DJ für unsere Hochzeit am 12. Juni 2027",
        body: "Guten Tag,\n\nfür unsere Hochzeit am 12. Juni 2027 auf Gut Lindenhof suchen wir einen DJ für die Party ab 21 Uhr bis 1 Uhr, für etwa 80 Gäste. Sind Sie verfügbar, und mit welchem Preis dürfen wir rechnen?\n\nViele Grüße",
      },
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
    guest_list: DEMO_GUESTS,
    rsvp_link: null,
    ...overrides,
  };
}
