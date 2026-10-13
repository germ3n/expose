import { defineConfig } from "cypress";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Started by cypress/stack.sh, which also sets these. Run the specs with `npm run e2e`.
const STACK = process.env.E2E_DIR ?? path.join(__dirname, "cypress/.stack");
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
    expose: { pdfRenderer: process.env.E2E_PDF_RENDERER ?? "fake", examplesOut: process.env.EXAMPLES_OUT },
    setupNodeEvents(on) {
      on("task", {
        /** Newest link of that kind in a mail to this address (mails go to the API log), or null. */
        mailLink({ email, kind }: { email: string; kind: "verify-email" | "reset-password" }) {
          const log = fs.readFileSync(path.join(STACK, "api.log"), "utf8");
          const at = log.lastIndexOf(`MAIL to=${email} `);
          if (at < 0) return null;
          const m = log.slice(at, at + 4000).match(new RegExp(`https?://[^\\s]+(/[a-z]{2}/${kind}\\?token=[^\\s]+)`));
          return m ? m[1] : null;
        },
        /** One SQL statement against the test database (only for state the API offers no way to reach). */
        sql({ query, params = [] }: { query: string; params?: (string | number)[] }) {
          return tool("sql", path.join(STACK, "e2e.db"), query, JSON.stringify(params));
        },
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
