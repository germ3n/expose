import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { absoluteUrl, languageAlternates } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { PAGE_MODIFIED } from "@/lib/seo-dates";

/** Indexable pages only (login/legal/app pages are noindex). Every entry lists all hreflang alternates. */
const PATHS = ["", "/examples"] as const;

/** German-only guides: one URL, no hreflang alternates. */
const GUIDES_DE = ["/ratgeber/expose-erstellen"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.domain.replace(/\/$/, "");
  const guides = GUIDES_DE.map((path) => ({ url: absoluteUrl("de", path), lastModified: PAGE_MODIFIED.guide }));
  const pages = locales.flatMap((locale) =>
    PATHS.map((path) => ({
      url: absoluteUrl(locale, path),
      lastModified: path === "" ? PAGE_MODIFIED.home : PAGE_MODIFIED.examples,
      alternates: {
        languages: Object.fromEntries(Object.entries(languageAlternates(path)).map(([l, p]) => [l, `${base}${p}`])),
      },
    })),
  );
  return [...pages, ...guides];
}
