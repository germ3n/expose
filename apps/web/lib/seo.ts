import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/routing";
import { siteConfig } from "./site-config";

/**
 * Localized metadata with canonical + hreflang alternates for every locale.
 * `path` is the locale-less path, e.g. "" or "/examples".
 */
export function localizedMetadata(opts: {
  locale: Locale;
  path?: string;
  title: string;
  description: string;
  noindex?: boolean;
}): Metadata {
  const path = opts.path ?? "";
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `/${l}${path}`;
  languages["x-default"] = `/de${path}`;
  const ogLocale = { de: "de_DE", en: "en_GB", es: "es_ES" }[opts.locale];
  return {
    metadataBase: new URL(siteConfig.domain),
    title: opts.title,
    description: opts.description,
    alternates: { canonical: `/${opts.locale}${path}`, languages },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url: `/${opts.locale}${path}`,
      siteName: siteConfig.name,
      locale: ogLocale,
      type: "website",
    },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
  };
}
