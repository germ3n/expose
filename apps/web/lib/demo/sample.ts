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
  lat: 38.7139,
  lng: -9.1334,
  categories: [
    { key: "sights", items: [{ name: "Miradouro de Santa Luzia", distance_m: 350, lat: 38.7118, lng: -9.1303 }, { name: "Castelo de São Jorge", distance_m: 600, lat: 38.7139, lng: -9.1335 }] },
    { key: "museums", items: [{ name: "Museu do Fado", distance_m: 450, lat: 38.7108, lng: -9.1279 }] },
    { key: "food", items: [{ name: "Tasca do Chico", distance_m: 900, lat: 38.7116, lng: -9.1446 }, { name: "Time Out Market", distance_m: 1800, lat: 38.7069, lng: -9.1459 }] },
    { key: "cafes", items: [{ name: "Pastelaria Santo António", distance_m: 300, lat: 38.7123, lng: -9.1317 }] },
    { key: "nature", items: [{ name: "Jardim do Torel", distance_m: 1300, lat: 38.7186, lng: -9.1428 }] },
    { key: "transit", items: [{ name: "Tram 28 · Largo Portas do Sol", distance_m: 250, lat: 38.7121, lng: -9.1308 }, { name: "Metro Santa Apolónia", distance_m: 700, lat: 38.7137, lng: -9.1225 }] },
    { key: "pharmacy", items: [{ name: "Farmácia Alfama", distance_m: 400, lat: 38.7114, lng: -9.1296 }] },
  ],
};

export const DEMO_TEXT_WELCOME =
  "Willkommen zu fünf Tagen in Lissabon, vom 10. bis 14. Mai 2027. Sie reisen zu zweit, mit Lust auf Architektur, gutes Essen und Aussichtspunkte, in einem entspannten Tempo mit Zeit für lange Mittagspausen.\n\nIn diesem Reiseführer finden Sie einen Plan für jeden Tag mit Kartenlinks zu allen Orten, die wichtigsten Sätze auf Portugiesisch, Tipps zur Sicherheit, eine Packliste und die Aufteilung Ihres Budgets.";
export const DEMO_TEXT_LOCATION =
  "Ihre Unterkunft, die Casa do Rio, liegt mitten in der Alfama. Der Aussichtspunkt Santa Luzia ist nur 350 m entfernt, die Burg São Jorge etwa 600 m. Die Straßenbahn 28 hält 250 m entfernt, die Metro Santa Apolónia ist in rund zehn Minuten zu Fuß erreichbar.\n\nFrühstück gibt es in der Pastelaria Santo António gleich um die Ecke, eine Apotheke ist 400 m entfernt.";

export const DEMO_BRAND: Partial<Profile> = {
  company: null,
  name: "Mara Silva",
  phone: "+351 21 000 0000",
  email_public: "mara@example.com",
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

/** A full demo travel guide (status draft). */
export function sampleExpose(overrides: Partial<Expose> = {}, layout: Style["layout"] = "elegant"): Expose {
  const region = overrides.region ?? "DE";
  const data: Expose["data"] = {
    title: "Fünf Tage Lissabon",
    destination: "Lissabon & Sintra",
    start_date: "2027-05-10",
    days: 5,
    travellers: 2,
    style: "culture",
    pace: "relaxed",
    interests: "Architektur, Essen, Aussichtspunkte, Fado",
    budget: 2500,
    currency: "EUR",
    stay_name: "Casa do Rio",
    address: { street: "Rua dos Remédios", number: "12", zip: "1100-441", city: "Lissabon", country: "PT" },
    key_dates: [
      { date: "2027-05-10", label: "Flug TP 553 nach Lissabon, 10:15" },
      { date: "2027-05-12", label: "Pena-Palast, Zeitfenster 10:00" },
      { date: "2027-05-14", label: "Rückflug TP 556, 18:40" },
    ],
    day_plans: [
      { title: "Ankunft und Alfama", date: "2027-05-10", plan: "Nachmittag: Ankommen in der Casa do Rio\n17:00 Spaziergang zum Miradouro de Santa Luzia\n19:30 Abendessen in der Alfama", tip: "Schuhe mit gutem Profil: Die Gassen sind steil und glatt." },
      { title: "Belém", date: "2027-05-11", plan: "09:30 Mosteiro dos Jerónimos\n11:30 Torre de Belém\nMittag: Pastéis de Belém\n15:00 MAAT am Fluss", tip: "Tickets für das Kloster online kaufen, das spart die Schlange." },
      { title: "Sintra", date: "2027-05-12", plan: "08:30 Zug ab Rossio\n10:00 Palácio da Pena\n13:00 Mittagessen in der Altstadt\n15:00 Quinta da Regaleira", tip: "Früh losfahren: Sintra ist ab Mittag voll." },
      { title: "Baixa und Chiado", date: "2027-05-13", plan: "10:00 Praça do Comércio\n11:30 Elevador de Santa Justa\n14:00 Cafés im Chiado\nAbend: Fado im Bairro Alto", tip: "Die 28 ist oft voll, zu Fuß ist man meist schneller." },
      { title: "Abreise", date: "2027-05-14", plan: "Vormittag: LX Factory\n12:30 Mittagessen\n15:30 Metro zum Flughafen", tip: "Eine Stunde für Metro und Sicherheitskontrolle einplanen." },
    ],
    places: [
      { name: "Miradouro de Santa Luzia", day: 1, note: "Aussicht über die Alfama" },
      { name: "Mosteiro dos Jerónimos", day: 2, note: "Manuelinischer Klosterbau" },
      { name: "Torre de Belém", day: 2, note: "Wahrzeichen am Tejo" },
      { name: "Palácio da Pena", day: 3, note: "Romantischer Palast auf dem Hügel" },
      { name: "Quinta da Regaleira", day: 3, note: "Garten mit Initiationsbrunnen" },
      { name: "Praça do Comércio", day: 4, note: "Großer Platz am Fluss" },
      { name: "LX Factory", day: 5, note: "Läden und Cafés in alter Fabrik" },
    ],
    phrases: [
      { phrase: "Olá", translation: "Hallo", pronunciation: "o-LA" },
      { phrase: "Obrigado / Obrigada", translation: "Danke", pronunciation: "o-bri-GA-du" },
      { phrase: "Por favor", translation: "Bitte", pronunciation: "pur fa-VOR" },
      { phrase: "A conta, por favor", translation: "Die Rechnung, bitte", pronunciation: "a KON-ta" },
      { phrase: "Onde fica…?", translation: "Wo ist …?", pronunciation: "ON-de FI-ka" },
      { phrase: "Fala inglês?", translation: "Sprechen Sie Englisch?", pronunciation: "FA-la in-GLESCH" },
    ],
    safety: [
      "In der Straßenbahn 28 und an Aussichtspunkten auf Taschendiebe achten.",
      "Leitungswasser ist trinkbar.",
      "Die europäische Notrufnummer 112 gilt auch hier.",
      "Im Mai ist die Sonne schon stark: Sonnencreme und Wasser mitnehmen.",
    ],
    packing: [
      { item: "Personalausweis", category: "documents", packed: true },
      { item: "Flugtickets", category: "documents", packed: false },
      { item: "Bequeme Laufschuhe", category: "clothes", packed: false },
      { item: "Leichte Jacke für den Abend", category: "clothes", packed: false },
      { item: "Sonnencreme", category: "toiletries", packed: false },
      { item: "Ladegerät", category: "tech", packed: false },
    ],
    budget_split: [
      { category: "Unterkunft", percent: 40, note: null },
      { category: "Essen", percent: 25, note: "Cafés und Abendessen" },
      { category: "Verkehr", percent: 10, note: "Metro, Züge, Tram" },
      { category: "Eintritte", percent: 15, note: "Kloster, Palast, Fado" },
      { category: "Puffer", percent: 10, note: "Für Unvorhergesehenes" },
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
