import type { Locale } from "@/i18n/routing";
import { absoluteUrl } from "./seo";
import { grossPrice, siteConfig } from "./site-config";

type Json = Record<string, unknown>;

const site = () => siteConfig.domain.replace(/\/$/, "");

/** Other spellings people search for: the domain, and the brand without accents ("exposé-ai.app" -> "expose-ai.app"). */
function altNames(): string[] {
  const plain = siteConfig.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return [...new Set([plain, new URL(site()).host])].filter((n) => n !== siteConfig.name);
}

/** Organization + WebSite (one @graph so the entities reference each other). */
export function siteGraph(locale: Locale, description: string): Json {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site()}/#organization`,
        name: siteConfig.name,
        alternateName: altNames(),
        url: site(),
      },
      {
        "@type": "WebSite",
        "@id": `${site()}/#website`,
        url: absoluteUrl(locale),
        name: siteConfig.name,
        alternateName: altNames(),
        description,
        inLanguage: locale,
        publisher: { "@id": `${site()}/#organization` },
      },
    ],
  };
}

/** The product, with the real single-purchase price (gross, as shown to consumers). No ratings: we have no real review data. */
export function softwareApplication(locale: Locale, name: string, description: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${site()}/#app`,
    name,
    description,
    url: absoluteUrl(locale),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: locale,
    publisher: { "@id": `${site()}/#organization` },
    offers: {
      "@type": "Offer",
      price: String(grossPrice(siteConfig.singlePriceNet)),
      priceCurrency: "EUR",
      availability: "https://schema.org/InStock",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: String(grossPrice(siteConfig.singlePriceNet)),
        priceCurrency: "EUR",
        valueAddedTaxIncluded: true,
      },
      url: `${absoluteUrl(locale)}#pricing`,
    },
  };
}

/** FAQPage: must mirror the visible FAQ section 1:1. */
export function faqPage(items: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

export function breadcrumbs(locale: Locale, trail: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: absoluteUrl(locale, t.path),
    })),
  };
}

/** Guide article: publisher is the organization from siteGraph(). */
export function article(
  locale: Locale,
  a: { path: string; title: string; description: string; datePublished: string; dateModified: string },
): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    inLanguage: locale,
    mainEntityOfPage: absoluteUrl(locale, a.path),
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    author: { "@id": `${site()}/#organization` },
    publisher: { "@id": `${site()}/#organization` },
  };
}
