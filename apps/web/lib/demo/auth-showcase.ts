import type { Expose } from "../types";
import type { PageKind } from "../expose/model";
import { AUTH_DESIGNS } from "./auth-designs";

/**
 * The travel guides beside the sign-in / register form. Each card = one fixed-seed design (auth-designs.ts,
 * regenerate with apps/api/scripts/gen_auth_showcase.py) + a made-up trip + the page to show.
 *
 * FILL IN IMAGES LATER: put the files in apps/web/public/auth/ and list their URLs in `photos`
 * (first one is the cover; 3 to 6 are plenty). Cards without `photos` show the neutral demo illustrations.
 */
export interface AuthCard {
  /** key of AUTH_DESIGNS (style family) */
  design: keyof typeof AUTH_DESIGNS;
  /** which page of the guide is shown */
  kind: PageKind;
  /** trip data of this card (everything else comes from the demo guide) */
  data: Partial<Expose["data"]>;
  /** image URLs for this card, e.g. ["/auth/villa-1.webp", "/auth/villa-2.webp"]. Empty = demo illustrations. */
  photos: string[];
}

export const AUTH_CARDS: AuthCard[] = [
  {
    design: "gallery",
    kind: "cover",
    photos: [],
    data: { title: "Fünf Tage Lissabon", destination: "Lissabon", style: "culture", days: 5, start_date: "2027-05-10" },
  },
  {
    design: "nocturne",
    kind: "day",
    photos: [],
    data: { title: "Wochenende in Wien", destination: "Wien", style: "luxury", days: 3, start_date: "2027-03-12" },
  },
  {
    design: "heritage",
    kind: "cover",
    photos: [],
    data: { title: "Toskana mit Kindern", destination: "Florenz", style: "family", days: 8, start_date: "2027-07-20" },
  },
  {
    design: "graphic",
    kind: "places",
    photos: [],
    data: { title: "Roadtrip Norwegen", destination: "Bergen", style: "adventure", days: 10, start_date: "2027-06-02" },
  },
  {
    design: "coastal",
    kind: "cover",
    photos: [],
    data: { title: "Sommer auf Mallorca", destination: "Palma", style: "relax", days: 7, start_date: "2027-08-14" },
  },
  {
    design: "swiss",
    kind: "day",
    photos: [],
    data: { title: "Messe und Stadt: Mailand", destination: "Mailand", style: "comfort", days: 4, start_date: "2027-04-08" },
  },
  {
    design: "editorial",
    kind: "cover",
    photos: [],
    data: { title: "Kyoto im Herbst", destination: "Kyoto", style: "culture", days: 12, start_date: "2027-11-03" },
  },
  {
    design: "slate",
    kind: "phrases",
    photos: [],
    data: { title: "Barcelona mit Freunden", destination: "Barcelona", style: "budget", days: 4, start_date: "2027-05-27" },
  },
];
