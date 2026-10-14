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
    },
    // read in the specs with cy.env(); sent as X-E2E-Token so the API lifts the bot check and sign-up limits
    env: { E2E_TEST_TOKEN: process.env.E2E_TEST_TOKEN ?? "" },

    setupNodeEvents(on) {
      on("task", {
        /** Page count, page size and text of a PDF. */
        pdfInfo(file: string) {
          return tool("pdf-info", file);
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
        clearDir(dir: string) {
          fs.rmSync(dir, { recursive: true, force: true });
          fs.mkdirSync(dir, { recursive: true });
          return null;
        },
      });
    },
  },
});
