import type { Expose } from "../types";
import type { PageKind } from "../expose/model";
import { AUTH_DESIGNS } from "./auth-designs";

/**
 * The exposés beside the sign-in / register form. Each card = one fixed-seed design (auth-designs.ts,
 * regenerate with apps/api/scripts/gen_auth_showcase.py) + a made-up property + the page to show.
 *
 * FILL IN IMAGES LATER: put the files in apps/web/public/auth/ and list their URLs in `photos`
 * (first one is the cover; 3 to 6 are plenty). Cards without `photos` show the neutral demo illustrations.
 */
export interface AuthCard {
  /** key of AUTH_DESIGNS (style family) */
  design: keyof typeof AUTH_DESIGNS;
  /** which page of the exposé is shown */
  kind: PageKind;
  /** property data of this card (everything else comes from the demo exposé) */
  data: Partial<Expose["data"]>;
  /** image URLs for this card, e.g. ["/auth/villa-1.webp", "/auth/villa-2.webp"]. Empty = demo illustrations. */
  photos: string[];
}

export const AUTH_CARDS: AuthCard[] = [
  {
    design: "gallery",
    kind: "cover",
    photos: [],
    data: {
      title: "Lichtdurchflutete Altbauwohnung am Park",
      price: 689000,
      area_living: 112,
      rooms: 4,
      bedrooms: 3,
      year_built: 1912,
      address: { street: "Parkallee", number: "7", zip: "20144", city: "Hamburg", country: "Deutschland" },
    },
  },
  {
    design: "nocturne",
    kind: "facts",
    photos: [],
    data: {
      title: "Penthouse mit Dachterrasse",
      price: 1495000,
      area_living: 168,
      rooms: 5,
      bedrooms: 3,
      bathrooms: 2,
      floor: 8,
      year_built: 2021,
      address: { street: "Hafenstraße", number: "3", zip: "60314", city: "Frankfurt am Main", country: "Deutschland" },
    },
  },
  {
    design: "heritage",
    kind: "cover",
    photos: [],
    data: {
      title: "Historische Stadtvilla mit Garten",
      property_type: "house",
      price: 1280000,
      area_living: 245,
      rooms: 8,
      bedrooms: 5,
      bathrooms: 3,
      year_built: 1898,
      address: { street: "Lindenweg", number: "14", zip: "01309", city: "Dresden", country: "Deutschland" },
    },
  },
  {
    design: "graphic",
    kind: "facts",
    photos: [],
    data: {
      title: "Loft in der ehemaligen Druckerei",
      price: 545000,
      area_living: 98,
      rooms: 2,
      bedrooms: 1,
      floor: 2,
      year_built: 1936,
      address: { street: "Werkstraße", number: "21", zip: "50823", city: "Köln", country: "Deutschland" },
    },
  },
  {
    design: "coastal",
    kind: "cover",
    photos: [],
    data: {
      title: "Reetdachhaus nur 200 m vom Strand",
      property_type: "house",
      price: 925000,
      area_living: 136,
      rooms: 5,
      bedrooms: 3,
      year_built: 2004,
      address: { street: "Dünenweg", number: "5", zip: "25980", city: "Sylt", country: "Deutschland" },
    },
  },
  {
    design: "swiss",
    kind: "features",
    photos: [],
    data: {
      title: "Moderne 2-Zimmer-Wohnung, erstbezug",
      price: 399000,
      area_living: 63,
      rooms: 2,
      bedrooms: 1,
      floor: 4,
      year_built: 2025,
      address: { street: "Europaplatz", number: "1", zip: "10557", city: "Berlin", country: "Deutschland" },
    },
  },
  {
    design: "editorial",
    kind: "cover",
    photos: [],
    data: {
      title: "Familienhaus mit Blick auf die Alpen",
      property_type: "house",
      price: 1190000,
      area_living: 205,
      rooms: 7,
      bedrooms: 4,
      bathrooms: 2,
      year_built: 2012,
      address: { street: "Bergblick", number: "9", zip: "83646", city: "Bad Tölz", country: "Deutschland" },
    },
  },
  {
    design: "botanic",
    kind: "facts",
    photos: [],
    data: {
      title: "Gartenwohnung mit Terrasse im Grünen",
      price: 575000,
      area_living: 104,
      rooms: 3,
      bedrooms: 2,
      floor: 0,
      year_built: 2016,
      address: { street: "Waldstraße", number: "30", zip: "79102", city: "Freiburg", country: "Deutschland" },
    },
  },
];
