import type { Expose } from "../types";
import type { PageKind } from "../expose/model";
import { AUTH_DESIGNS } from "./auth-designs";

/**
 * The planning packets beside the sign-in / register form. Each card = one fixed-seed design (auth-designs.ts,
 * regenerate with apps/api/scripts/gen_auth_showcase.py) + a made-up event + the page to show.
 *
 * FILL IN IMAGES LATER: put the files in apps/web/public/auth/ and list their URLs in `photos`
 * (first one is the cover; 3 to 6 are plenty). Cards without `photos` show the neutral demo illustrations.
 */
export interface AuthCard {
  /** key of AUTH_DESIGNS (style family) */
  design: keyof typeof AUTH_DESIGNS;
  /** which page of the packet is shown */
  kind: PageKind;
  /** event data of this card (everything else comes from the demo packet) */
  data: Partial<Expose["data"]>;
  /** image URLs for this card, e.g. ["/auth/villa-1.webp", "/auth/villa-2.webp"]. Empty = demo illustrations. */
  photos: string[];
}

export const AUTH_CARDS: AuthCard[] = [
  {
    design: "gallery",
    kind: "cover",
    photos: [],
    data: { title: "Hochzeit Anna & Ben", event_type: "wedding", guests: 80, date: "2027-06-12", address: { city: "Potsdam", country: "DE" } },
  },
  {
    design: "nocturne",
    kind: "budget",
    photos: [],
    data: { title: "Jubiläumsgala 25 Jahre Nordlicht", event_type: "anniversary", guests: 150, date: "2027-09-18", address: { city: "Hamburg", country: "DE" } },
  },
  {
    design: "heritage",
    kind: "cover",
    photos: [],
    data: { title: "Goldene Hochzeit Inge & Karl", event_type: "anniversary", guests: 60, date: "2027-05-08", address: { city: "Dresden", country: "DE" } },
  },
  {
    design: "graphic",
    kind: "schedule",
    photos: [],
    data: { title: "Sommerfest der Werkstatt", event_type: "party", guests: 120, date: "2027-07-03", address: { city: "Köln", country: "DE" } },
  },
  {
    design: "coastal",
    kind: "cover",
    photos: [],
    data: { title: "Hochzeit am Strand", event_type: "wedding", guests: 50, date: "2027-08-21", address: { city: "Sylt", country: "DE" } },
  },
  {
    design: "swiss",
    kind: "schedule",
    photos: [],
    data: { title: "Produkttag 2027", event_type: "conference", guests: 200, date: "2027-04-15", address: { city: "Berlin", country: "DE" } },
  },
  {
    design: "editorial",
    kind: "cover",
    photos: [],
    data: { title: "Lenas 40. Geburtstag", event_type: "birthday", guests: 45, date: "2027-02-20", address: { city: "Bad Tölz", country: "DE" } },
  },
  {
    design: "slate",
    kind: "facts",
    photos: [],
    data: { title: "Kick-off Vertrieb", event_type: "corporate", guests: 90, date: "2027-01-28", address: { city: "Freiburg", country: "DE" } },
  },
];
