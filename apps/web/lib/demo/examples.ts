import manifest from "@/public/examples/examples.json";
import showcaseManifest from "@/public/examples/showcase.json";
import type { ShowcaseId } from "./showcase-designs";

/**
 * The example brochures on the website: real PDFs made with the app (`npm run e2e:examples` with
 * EXAMPLES_OUT=public/examples), from fictional properties in cypress/fixtures/examples/properties.json.
 * Paths are relative to /examples/.
 */
export type Example = (typeof manifest)[number];

export const EXAMPLES: Example[] = manifest;

/** One real brochure per design of the styles section (lib/demo/showcase-designs.ts), slug "showcase-<id>". */
export const SHOWCASE_BROCHURES: Example[] = showcaseManifest;

export const exampleUrl = (path: string) => `/examples/${path}`;

/** Examples in the visitor's language first, otherwise in the generator's order. */
export function examplesFor(locale: string): Example[] {
  return [...EXAMPLES].sort((a, b) => Number(b.language === locale) - Number(a.language === locale));
}

/** One pre-rendered page of an example (`page` counts from 1; pages 1 to 4 exist). */
export type ExamplePageRef = { slug: string; page: number };

export function examplePage({ slug, page }: ExamplePageRef): { src: string; example: Example } {
  const example = EXAMPLES.find((e) => e.slug === slug) ?? SHOWCASE_BROCHURES.find((e) => e.slug === slug) ?? EXAMPLES[0];
  return { src: exampleUrl(example.images[Math.min(page, example.images.length) - 1]), example };
}

const ref = (slug: string, page: number): ExamplePageRef => ({ slug, page });

/**
 * Which example pages the marketing sections show, per site language: the hero stage (front cover, page behind on
 * the left, cover behind on the right), the "after" side of the before/after slider (its data sheet in the
 * messages matches that example) and the live-preview cell (cover and key facts).
 */
export const SITE_PAGES: Record<string, { hero: ExamplePageRef[]; after: ExamplePageRef[]; live: ExamplePageRef[] }> = {
  de: {
    hero: [ref("dresden-villa-blasewitz", 1), ref("berlin-altbau-kreuzberg", 2), ref("sylt-reetdachhaus-keitum", 1)],
    after: [ref("dresden-villa-blasewitz", 1), ref("dresden-villa-blasewitz", 2)],
    live: [ref("hamburg-stadthaus-eimsbuettel", 1), ref("hamburg-stadthaus-eimsbuettel", 2)],
  },
  en: {
    hero: [ref("edinburgh-flat-stockbridge", 1), ref("london-terrace-islington", 3), ref("manchester-warehouse-ancoats", 1)],
    after: [ref("london-terrace-islington", 1), ref("london-terrace-islington", 3)],
    live: [ref("edinburgh-flat-stockbridge", 1), ref("edinburgh-flat-stockbridge", 3)],
  },
};

export const sitePages = (locale: string) => SITE_PAGES[locale] ?? SITE_PAGES.de;

/** The styles section: the pages shown of each design's brochure (cover, key facts, description). */
export const SHOWCASE_PAGES: Record<ShowcaseId, number[]> = {
  gallery: [1, 3, 4],
  slate: [1, 2, 3],
  editorial: [1, 2, 3],
  heritage: [1, 2, 3],
  nocturne: [1, 2, 3],
  graphic: [1, 2, 3],
};

/** "Graphic 2" -> "Graphic": the generator numbers the second variant of a design. */
export const designName = (e: Example) => e.design.replace(/\s+\d+$/, "");
