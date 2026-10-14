import properties from "../fixtures/examples/properties.json";
import { until } from "../support/commands";
import { SHOWCASE_DESIGNS, type ShowcaseId } from "../../lib/demo/showcase-designs";

/**
 * Not a test of one feature but a production run: builds every property of fixtures/examples/properties.json as a
 * real brochure (own palette and design each), downloads the PDF and renders its first pages as images.
 *
 *   npm run e2e:examples                 ->  cypress/output/examples/<slug>/{brochure.pdf,page-1.webp,…} + examples.json
 *   EXAMPLES_OUT=public/examples npm run e2e:examples      to write straight into the website's public folder
 *
 * Photos: put your own into cypress/fixtures/examples/photos/<slug>/ (or shared ones into .../photos/); without
 * them the four demo illustrations are used. Texts and data come from the fixture, not from the AI.
 */
type Property = (typeof properties)[number];
type Palette = Record<"ink" | "paper" | "panel" | "accent" | "dark", string>;
type Design = { name: string; concept: string; palette: Palette };
type Photos = { photos: string[]; floorplans: string[]; real: boolean };

const OUT = (Cypress.expose("examplesOut") as string | undefined) ?? "cypress/output/examples";
const PAGES = 4; // pages rendered as images per brochure
const BROKER = {
  company: "Nordlicht Immobilien GmbH",
  name: "Jana Petersen",
  phone: "+49 30 1234567",
  email_public: "kontakt@nordlicht-immobilien.example",
  website: "www.nordlicht-immobilien.example",
  address: "Musterstraße 1\n10115 Berlin",
};
// what is around the corner, per brochure language (the fake location analysis only knows English names)
const NEARBY: Record<string, [string, string, number][]> = {
  de: [["transit", "U-Bahn-Station", 350], ["shopping", "Supermarkt", 200], ["shopping", "Wochenmarkt", 450], ["education", "Grundschule", 600], ["education", "Kindertagesstätte", 300], ["health", "Apotheke", 250], ["health", "Hausarztpraxis", 500], ["food", "Bäckerei", 120], ["food", "Restaurant", 280], ["nature", "Stadtpark", 700], ["sport", "Sportverein", 900]],
  en: [["transit", "Underground station", 350], ["shopping", "Supermarket", 200], ["shopping", "Farmers' market", 450], ["education", "Primary school", 600], ["education", "Nursery", 300], ["health", "Pharmacy", 250], ["health", "GP surgery", 500], ["food", "Bakery", 120], ["food", "Restaurant", 280], ["nature", "Park", 700], ["sport", "Sports club", 900]],
  es: [["transit", "Estación de metro", 350], ["shopping", "Supermercado", 200], ["shopping", "Mercado municipal", 450], ["education", "Colegio", 600], ["education", "Escuela infantil", 300], ["health", "Farmacia", 250], ["health", "Centro de salud", 500], ["food", "Panadería", 120], ["food", "Restaurante", 280], ["nature", "Parque", 700], ["sport", "Polideportivo", 900]],
};

const origin = () => Cypress.config("baseUrl") as string;
const manifest: Record<string, unknown>[] = [];
const showcase: Record<string, unknown>[] = [];
/** Which property shows which design of the landing page's styles section (lib/demo/showcase-designs.ts). */
const SHOWCASE: { id: ShowcaseId; slug: string }[] = [
  { id: "gallery", slug: "leipzig-gruenderzeit-suedvorstadt" },
  { id: "slate", slug: "muenchen-neubau-schwabing" },
  { id: "editorial", slug: "koeln-loft-ehrenfeld" },
  { id: "heritage", slug: "dresden-villa-blasewitz" },
  { id: "nocturne", slug: "duesseldorf-penthouse-medienhafen" },
  { id: "graphic", slug: "hamburg-stadthaus-eimsbuettel" },
];

describe("example brochures", () => {
  before(() => {
    expect(Cypress.expose("pdfRenderer"), "real PDFs need Chromium for Playwright (see cypress/README.md)").to.eq("playwright");
    cy.task("clearDir", OUT);
    cy.signUp().then((account) => {
      cy.grantFreeExposes(account.email, properties.length + SHOWCASE.length + 5);
      cy.api("PATCH", "/api/profile", BROKER);
      Cypress.expose("examplesAccount", account);
    });
  });

  // every test starts without cookies, so sign in again
  beforeEach(() => cy.login(Cypress.expose("examplesAccount") as { email: string; password: string }));

  after(() => {
    cy.task("writeJson", { file: `${OUT}/examples.json`, data: manifest });
    cy.task("writeJson", { file: `${OUT}/showcase.json`, data: showcase });
  });

  properties.forEach((property: Property, index: number) => {
    it(`${String(index + 1).padStart(2, "0")} ${property.slug}`, () => build(property, index, property.slug, paletteDesign(property, index), manifest));
  });

  // the six designs of the styles section on the landing page, each as a real brochure
  SHOWCASE.forEach(({ id, slug }, index) => {
    const property = properties.find((p) => p.slug === slug)!;
    it(`showcase ${id}`, () =>
      build(
        property,
        index,
        `showcase-${id}`,
        (url) => {
          const design = SHOWCASE_DESIGNS.find((s) => s.id === id)!.design;
          cy.api("POST", `${url}/design/select`, design);
          cy.wrap({ ...design, showcase: id }, { log: false }).as("design");
        },
        showcase,
      ),
    );
  });
});

/** The named palette, then one of the six designs offered in it (a different one for each neighbour). */
function paletteDesign(property: Property, index: number) {
  return (url: string) => {
    cy.api<{ palettes: { name: string; palette: Palette }[] }>("GET", "/api/design/palettes").then(({ palettes }) => {
      const palette = palettes.find((p) => p.name === property.palette);
      expect(palette, `palette "${property.palette}"`).to.not.eq(undefined);
      cy.api<Design[]>("POST", `${url}/design/options`, { palette: palette!.palette, round: Math.floor(index / 6) }).then((options) => {
        expect(options).to.have.length(6);
        const design = options[index % options.length];
        cy.api("POST", `${url}/design/select`, design);
        cy.wrap(design, { log: false }).as("design");
      });
    });

  
  };
}

/**
 * Builds one brochure end to end (design, data, photos, location, purchase, download) and adds it to `list`:
 * `slug` names its folder (and photo folder), `pickDesign` selects its design and aliases it as "@design".
 */
function build(property: Property, index: number, slug: string, pickDesign: (url: string) => void, list: Record<string, unknown>[]) {
  const dir = `${OUT}/${slug}`;
  cy.api<{ id: string }>("POST", "/api/exposes", { language: property.language }).then(({ id }) => {
    const url = `/api/exposes/${id}`;

    pickDesign(url);

  cy.api("PATCH", url, { data: property.data, texts: { object: property.object, location: property.location } });

    cy.task<Photos>("examplePhotos", slug).then(({ photos, floorplans, real }) => {
      // start at a different picture each time so the covers of neighbouring examples differ
      const order = real ? photos : photos.map((_, i) => photos[(i + index) % photos.length]);
      order.slice(0, 12).forEach((file) => cy.uploadFile(id, file, "photo"));
      floorplans.slice(0, 2).forEach((file) => cy.uploadFile(id, file, "floorplan"));
      cy.wrap(real, { log: false }).as("realPhotos");
    });

    // location page: position from the (fake) analysis, places in the brochure's language
    cy.api<{ job_id: string }>("POST", `${url}/location/analyze`).then(({ job_id }) => cy.waitForJob(job_id));
    cy.api<{ location: { categories: { items: { id: string }[] }[] } | null }>("GET", url).then((expose) => {
      for (const category of expose.location?.categories ?? []) {
        for (const item of category.items) cy.api("DELETE", `${url}/location/items/${item.id}`);
      }
    });
    const nearby = NEARBY[property.language];
    Array.from({ length: 7 }, (_, i) => nearby[(index + i * 3) % nearby.length])
      .filter((place, i, all) => all.indexOf(place) === i)
      .forEach(([category, name, distance]) => cy.api("POST", `${url}/location/items`, { category, name, distance_m: distance + ((index * 37) % 150) }));

    cy.api<{ missing_required: string[] }>("GET", url).its("missing_required").should("deep.eq", []);
    cy.api<{ free: boolean }>("POST", `${url}/checkout`).its("free").should("eq", true);
    until(() => cy.api<{ can_download: boolean }>("GET", url), (e) => e.can_download);

    cy.request({ method: "POST", url: `${url}/download`, headers: { Origin: origin() }, encoding: "binary", timeout: 120000 }).then((res) => {
      expect(res.headers["content-type"]).to.contain("application/pdf");
      cy.writeFile(`${dir}/brochure.pdf`, res.body, "binary");
    });
    cy.task<{ pages: number; text: string }>("pdfInfo", `${dir}/brochure.pdf`).then((pdf) => {
      expect(pdf.pages, "pages").to.be.at.least(5);
      // headings may be letter-spaced, upper case or hyphenated across lines
      const flat = (text: string) => text.replace(/[\s\-\u00ad]/g, "").toLowerCase();
      expect(flat(pdf.text)).to.contain(flat(property.data.address.city));
    });
    cy.task<{ images: string[]; pages: number }>("pdfImages", { file: `${dir}/brochure.pdf`, outDir: dir, pages: PAGES, width: 1200 }).then(({ images, pages }) => {
      cy.get<Design>("@design").then((design) => {
        cy.get<boolean>("@realPhotos").then((realPhotos) => {
          list.push({
            slug,
            language: property.language,
            title: property.data.title,
            city: property.data.address.city,
            property_type: property.data.property_type,
            marketing_type: property.data.marketing_type,
            price: property.data.price,
            currency: (property.data as { currency?: string }).currency ?? "EUR",
            design: design.name,
            concept: design.concept,
            palette: property.palette,
            colors: design.palette,
            pages,
            pdf: `${slug}/brochure.pdf`,
            images: images.map((name) => `${slug}/${name}`),
            demo_photos: !realPhotos,
          });
        });
      });
    });
  });
}
