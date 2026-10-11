import { defineRouting } from "next-intl/routing";

export const locales = ["de", "en", "es"] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "de",
  localePrefix: "always",
  // hreflang lives in the HTML and the sitemap (x-default = /de); the Link header would point x-default at "/"
  alternateLinks: false,
});

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}
