import type { Expose } from "../types";
import type { PageKind } from "../expose/model";
import { AUTH_DESIGNS } from "./auth-designs";

/**
 * The welcome books beside the sign-in / register form. Each card = one fixed-seed design (auth-designs.ts,
 * regenerate with apps/api/scripts/gen_auth_showcase.py) + a made-up rental + the page to show.
 *
 * FILL IN IMAGES LATER: put the files in apps/web/public/auth/ and list their URLs in `photos`
 * (first one is the cover; 3 to 6 are plenty). Cards without `photos` show the neutral demo illustrations.
 */
export interface AuthCard {
  /** key of AUTH_DESIGNS (style family) */
  design: keyof typeof AUTH_DESIGNS;
  /** which page of the book is shown */
  kind: PageKind;
  /** rental data of this card (everything else comes from the demo book) */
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
      title: "Altbauwohnung am Stadtpark",
      property_type: "apartment",
      guests: 4,
      checkin_from: "15:00",
      checkout_by: "11:00",
      address: { city: "München", country: "DE" },
    },
  },
  {
    design: "nocturne",
    kind: "facts",
    photos: [],
    data: {
      title: "Penthouse mit Dachterrasse",
      property_type: "apartment",
      guests: 4,
      checkin_from: "16:00",
      checkout_by: "10:00",
      address: { city: "Frankfurt am Main", country: "DE" },
      wifi_name: "Skyline-Gast",
      wifi_password: "willkommen-4",
    },
  },
  {
    design: "heritage",
    kind: "cover",
    photos: [],
    data: {
      title: "Historische Stadtvilla mit Garten",
      property_type: "villa",
      guests: 10,
      checkin_from: "16:00",
      checkout_by: "10:00",
      address: { city: "Dresden", country: "DE" },
    },
  },
  {
    design: "graphic",
    kind: "facts",
    photos: [],
    data: {
      title: "Loft in der alten Druckerei",
      property_type: "apartment",
      guests: 2,
      checkin_from: "15:00",
      checkout_by: "11:00",
      address: { city: "Köln", country: "DE" },
      wifi_name: "Druckerei-Loft",
      wifi_password: "willkommen-2",
    },
  },
  {
    design: "coastal",
    kind: "cover",
    photos: [],
    data: {
      title: "Reetdachhaus am Strand",
      property_type: "house",
      guests: 6,
      checkin_from: "16:00",
      checkout_by: "10:00",
      address: { city: "Sylt", country: "DE" },
    },
  },
  {
    design: "swiss",
    kind: "features",
    photos: [],
    data: {
      title: "Studio am Europaplatz",
      property_type: "apartment",
      guests: 2,
      checkin_from: "14:00",
      checkout_by: "11:00",
      address: { city: "Berlin", country: "DE" },
    },
  },
  {
    design: "editorial",
    kind: "cover",
    photos: [],
    data: {
      title: "Chalet mit Blick auf die Alpen",
      property_type: "cabin",
      guests: 8,
      checkin_from: "16:00",
      checkout_by: "10:00",
      address: { city: "Bad Tölz", country: "DE" },
    },
  },
  {
    design: "slate",
    kind: "facts",
    photos: [],
    data: {
      title: "Gartenwohnung im Grünen",
      property_type: "apartment",
      guests: 3,
      checkin_from: "15:00",
      checkout_by: "11:00",
      address: { city: "Freiburg", country: "DE" },
      wifi_name: "Garten-WLAN",
      wifi_password: "willkommen-3",
    },
  },
];
