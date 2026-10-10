import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/routing";
import { siteConfig } from "./site-config";

const OG_LOCALE = { de: "de_DE", en: "en_GB", es: "es_ES" } as const;

/** Absolute URL for a locale + locale-less path, e.g. absoluteUrl("de", "/examples"). */
export function absoluteUrl(locale: Locale, path = ""): string {
  return `${siteConfig.domain.replace(/\/$/, "")}/${locale}${path}`;
}

/** hreflang alternates for a locale-less path (relative; resolved against metadataBase). */
export function languageAlternates(path = ""): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `/${l}${path}`;
  languages["x-default"] = `/de${path}`;
  return languages;
}

/**
 * Localized metadata with canonical + hreflang alternates for every locale, Open Graph and Twitter card.
 * `path` is the locale-less path, e.g. "" or "/examples". The OG/Twitter image comes from
 * app/[locale]/opengraph-image.tsx and twitter-image.tsx.
 * `absoluteTitle` skips the "%s · expose.ai" template (use it when the title already has the brand).
 */
export function localizedMetadata(opts: {
  locale: Locale;
  path?: string;
  title: string;
  description: string;
  noindex?: boolean;
  absoluteTitle?: boolean;
}): Metadata {
  const path = opts.path ?? "";
  return {
    metadataBase: new URL(siteConfig.domain),
    title: opts.absoluteTitle ? { absolute: opts.title } : opts.title,
    description: opts.description,
    alternates: { canonical: `/${opts.locale}${path}`, languages: languageAlternates(path) },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url: `/${opts.locale}${path}`,
      siteName: siteConfig.name,
      locale: OG_LOCALE[opts.locale],
      alternateLocale: locales.filter((l) => l !== opts.locale).map((l) => OG_LOCALE[l]),
      type: "website",
      images: [{ url: `/${opts.locale}/opengraph-image`, width: 1200, height: 630, alt: siteConfig.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [`/${opts.locale}/twitter-image`],
    },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
  };
}
