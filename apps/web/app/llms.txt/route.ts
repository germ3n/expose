import { siteConfig } from "@/lib/site-config";

// built once at deploy time; the links follow NEXT_PUBLIC_APP_URL
export const dynamic = "force-static";

/**
 * /llms.txt: a short, curated map of the site for language models (llmstxt.org format). Google ignores this file;
 * other AI systems may read it. Keep it factual: only pages that exist and statements that are true.
 */
export function GET() {
  const base = siteConfig.domain.replace(/\/$/, "");
  const body = `# ${siteConfig.name}

> KI-gestützter Exposé-Generator für Immobilienmakler und Verkäufer: Aus einer PDF mit Objektdaten entsteht in Minuten ein gestaltetes Immobilien-Exposé, mit Lageanalyse, Objekt- und Lagetexten und Ihrem Branding. Das erste Exposé inklusive PDF ist kostenlos, bezahlt wird erst beim Download.

## Seiten (Deutsch)

- [Startseite](${base}/de): Überblick, Funktionen, Preise und häufige Fragen
- [Beispiele](${base}/de/examples): Sechs Designrichtungen, dargestellt mit Musterdaten
- [Ratgeber: Exposé erstellen](${base}/de/ratgeber/expose-erstellen): Aufbau, Pflichtangaben zum Energieausweis und Checkliste

## English

- [Home](${base}/en): Overview, features, pricing and FAQ
- [Examples](${base}/en/examples): Six design directions shown with sample data

## Español

- [Inicio](${base}/es): Resumen, funciones, precios y preguntas frecuentes
- [Ejemplos](${base}/es/examples): Seis estilos de diseño con datos de ejemplo

## Hinweise

- Sprachen: Deutsch, Englisch, Spanisch. Länder: Deutschland, Spanien, Großbritannien, Schweiz, USA.
- Die App (Anmeldung, Editor, Dashboard) ist nicht öffentlich indexierbar.
`;
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
    },
  });
}
