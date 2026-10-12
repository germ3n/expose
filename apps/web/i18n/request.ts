import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";
import { withBrand } from "../lib/brand";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    // the brand name is a placeholder in the files and comes from lib/site-config.ts
    messages: withBrand((await import(`../messages/${locale}.json`)).default),
  };
});
