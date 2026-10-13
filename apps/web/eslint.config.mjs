import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // User-supplied images (uploads, logos, generated maps) cannot use next/image optimisation:
    // the exposé template must render identically in the browser and in headless Chromium.
    files: ["components/**/*.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "vitest.config.mts", "cypress/.stack/**", "cypress/output/**", "cypress/downloads/**"]),
]);

export default eslintConfig;
