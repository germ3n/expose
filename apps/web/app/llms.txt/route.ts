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

> Planungsmappen-Generator für Hochzeiten, Geburtstage, Jubiläen, Firmenfeiern und Konferenzen: Aus den Eckdaten (Formular oder PDF mit Notizen bzw. Angebot der Location) entsteht in Minuten eine gestaltete, druckfertige Planungsmappe (A4-PDF) mit Zeitplan bis zum Tag, Ablauf des Tages, Budgetaufteilung als Diagramm, Vorlagen für Anfragen an Dienstleister, Karte mit Orten rund um die Location (Hotels, Floristen, Bäckereien, Friseure, Restaurants, Anreise, Parken), Gästeliste und Sitzplan-Entwurf. Die erste Planungsmappe inklusive PDF ist kostenlos, bezahlt wird erst beim Download (30 € netto) oder über ein Abo. Abos enthalten einen Gäste-Link, über den Gäste online zu- oder absagen.

## Seiten (Deutsch)

- [Startseite](${base}/de): Überblick, Funktionen, Preise und häufige Fragen
- [Beispiele](${base}/de/examples): Sechs Designrichtungen, dargestellt an einer Musterhochzeit

## English

- [Home](${base}/en): Overview, features, pricing and FAQ
- [Examples](${base}/en/examples): Six design directions shown with a sample wedding

## Español

- [Inicio](${base}/es): Resumen, funciones, precios y preguntas frecuentes
- [Ejemplos](${base}/es/examples): Seis estilos de diseño con una boda de muestra

## Hinweise

- Sprachen: Deutsch, Englisch, Spanisch. Regionen: Deutschland, Spanien, Großbritannien, USA, Australien.
- Namen von Gästen werden nie an die KI gesendet; für den Plan erhält sie nur Zahlen, Gruppen und Essenswünsche.
- Der Sitzplan wird ohne KI aus der Gästeliste berechnet.
- Die App (Anmeldung, Editor, Dashboard) und die Rückmeldeseiten für Gäste sind nicht öffentlich indexierbar.
`;
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
    },
  });
}
