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

> Gästemappen-Generator für Gastgeber von Ferienwohnungen und Airbnb-Unterkünften: Aus der Hausinfo (PDF), einem Inserat-Link oder einem kurzen Formular entsteht in Minuten eine gestaltete, druckfertige Gästemappe (A4-PDF) mit WLAN-QR-Code, Anreise und Abreise, Hausregeln, Umgebungskarte mit Orten in der Nähe, KI-geschriebener Begrüßung und Umgebungstipps sowie den Lieblingsorten des Gastgebers. Die erste Gästemappe inklusive PDF ist kostenlos, bezahlt wird erst beim Download.

## Seiten (Deutsch)

- [Startseite](${base}/de): Überblick, Funktionen, Preise und häufige Fragen
- [Beispiele](${base}/de/examples): Sechs Designrichtungen, dargestellt mit Musterdaten

## English

- [Home](${base}/en): Overview, features, pricing and FAQ
- [Examples](${base}/en/examples): Six design directions shown with sample data

## Español

- [Inicio](${base}/es): Resumen, funciones, precios y preguntas frecuentes
- [Ejemplos](${base}/es/examples): Seis estilos de diseño con datos de ejemplo

## Hinweise

- Sprachen: Deutsch, Englisch, Spanisch. Regionen: Deutschland, Spanien, Großbritannien, USA, Australien.
- WLAN-Passwort, Anreise- und Abreisehinweise und die Notrufnummer werden beim Schreiben der Texte nicht an die KI gesendet.
- Die App (Anmeldung, Editor, Dashboard) ist nicht öffentlich indexierbar.
`;
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
    },
  });
}
