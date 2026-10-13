import { defineConfig } from "cypress";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// `npm run e2e` starts a local stack (cypress/stack.sh) and points this at it; `npm run e2e:live` runs the same
// specs against a deployed site (CYPRESS_BASE_URL) whose API has the same E2E_TEST_TOKEN configured.
const LIVE = !!process.env.E2E_LIVE;
if (LIVE && !(process.env.CYPRESS_BASE_URL && process.env.E2E_TEST_TOKEN)) {
  throw new Error("e2e:live needs CYPRESS_BASE_URL (e.g. https://homepage.gs) and E2E_TEST_TOKEN");
}
const PY = path.join(__dirname, "../api/.venv/bin/python");
const tool = (...args: string[]) =>
  JSON.parse(execFileSync(PY, [path.join(__dirname, "cypress/tools.py"), ...args], { encoding: "utf8", maxBuffer: 1 << 26 }));

const PHOTO_EXT = /\.(jpe?g|png|webp)$/i;
const listPhotos = (dir: string) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => PHOTO_EXT.test(f)).sort().map((f) => path.join(dir, f)) : [];

export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? "http://localhost:3100",
    // `npm run e2e:examples` runs the brochure generator instead of the test suite
    specPattern: process.env.E2E_EXAMPLES ? "cypress/examples/**/*.cy.ts" : "cypress/e2e/**/*.cy.ts",
    supportFile: "cypress/support/e2e.ts",
    downloadsFolder: "cypress/downloads",
    viewportWidth: 1400,
    viewportHeight: 900,
    video: false,
    defaultCommandTimeout: 15000,
    pageLoadTimeout: 120000, // the dev server compiles a page on its first visit
    requestTimeout: 30000,
    responseTimeout: 60000,
    retries: { runMode: 1, openMode: 0 },
    expose: {
      live: LIVE,
      // "playwright" = the PDFs are real (always on a deployment), "fake" = placeholders of the local stack
      pdfRenderer: LIVE ? "playwright" : (process.env.E2E_PDF_RENDERER ?? "fake"),
      // "real" = Stripe's hosted checkout page has to be filled in, "fake" = the local stand-in confirms by itself
      stripe: LIVE ? "real" : "fake",
      emailDomain: process.env.E2E_EMAIL_DOMAIN ?? "e2e.example.com",
      examplesOut: process.env.EXAMPLES_OUT,
    },
    // read in the specs with cy.env(); sent as X-E2E-Token so the API lifts the bot check and sign-up limits
    env: { E2E_TEST_TOKEN: process.env.E2E_TEST_TOKEN ?? "" },
    chromeWebSecurity: false, // the Stripe checkout frames its card fields

    setupNodeEvents(on) {
      on("task", {
        /** Page count, page size and text of a PDF. */
        pdfInfo(file: string) {
          return tool("pdf-info", file);
        },
        /** Renders pages of a PDF as WebP images next to it; returns their file names. */
        pdfImages({ file, outDir, pages, width }: { file: string; outDir: string; pages: number; width: number }) {
          return tool("pdf-images", file, outDir, String(pages), String(width));
        },
        /**
         * Photos for one example brochure: your own from cypress/fixtures/examples/photos/<slug>/ (a file whose name
         * starts with "floorplan" is used as the floor plan), else the shared ones in .../photos/, else the four
         * demo illustrations.
         */
        examplePhotos(slug: string) {
          const root = path.join(__dirname, "cypress/fixtures/examples/photos");
          const own = listPhotos(path.join(root, slug));
          const pool = own.length ? own : listPhotos(root);
          const fx = (n: string) => path.join(__dirname, "cypress/fixtures", n);
          const all = pool.length ? pool : [fx("house.jpg"), fx("room.jpg"), fx("kitchen.jpg"), fx("floorplan.jpg")];
          const isPlan = (f: string) => path.basename(f).toLowerCase().startsWith("floorplan");
          return { photos: all.filter((f) => !isPlan(f)), floorplans: all.filter(isPlan), real: pool.length > 0 };
        },
        /** Files in a folder (e.g. the downloads) whose name ends with `ext`, newest first. */
        listFiles({ dir, ext }: { dir: string; ext: string }) {
          if (!fs.existsSync(dir)) return [];
          return fs
            .readdirSync(dir)
            .filter((f) => f.endsWith(ext))
            .map((f) => path.join(dir, f))
            .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
        },
        move({ from, to }: { from: string; to: string }) {
          fs.mkdirSync(path.dirname(to), { recursive: true });
          fs.copyFileSync(from, to);
          fs.rmSync(from);
          return null;
        },
        writeJson({ file, data }: { file: string; data: unknown }) {
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
          return null;
        },
        clearDir(dir: string) {
          fs.rmSync(dir, { recursive: true, force: true });
          fs.mkdirSync(dir, { recursive: true });
          return null;
        },
      });
    },
  },
});
