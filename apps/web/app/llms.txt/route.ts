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

> Generator für illustrierte Reiseführer: Aus den Eckdaten einer Reise (Formular oder PDF mit Buchungsbestätigung, Reiseplan oder Notizen) entsteht in Minuten ein gestalteter, druckfertiger Reiseführer (A4-PDF) mit Tagesplänen, Orten mit Google-Maps-Links, wichtigen Sätzen mit Aussprache, Sicherheitstipps, Packliste, Budgetaufteilung als Diagramm und einer Karte mit Orten rund um die Unterkunft (Sehenswürdigkeiten, Museen, Restaurants, Cafés, Natur, Verkehrsmittel, Apotheken). Der erste Reiseführer inklusive PDF ist kostenlos, bezahlt wird erst beim Download (30 € netto) oder über ein Abo.

## Seiten (Deutsch)

- [Startseite](${base}/de): Überblick, Funktionen, Preise und häufige Fragen
- [Beispiele](${base}/de/examples): Sechs Designrichtungen, dargestellt an einer Beispielreise nach Lissabon

## English

- [Home](${base}/en): Overview, features, pricing and FAQ
- [Examples](${base}/en/examples): Six design directions shown with a sample trip to Lisbon

## Español

- [Inicio](${base}/es): Resumen, funciones, precios y preguntas frecuentes
- [Ejemplos](${base}/es/examples): Seis estilos de diseño con un viaje de muestra a Lisboa

## Hinweise

- Sprachen: Deutsch, Englisch, Spanisch. Regionen: Deutschland, Spanien, Großbritannien, USA, Australien.
- Angaben zu Ernährung und Mobilität sind freiwillig, werden nur mit ausdrücklicher Einwilligung verwendet und nie im Reiseführer abgedruckt.
- Die App (Anmeldung, Editor, Dashboard) ist nicht öffentlich indexierbar.
`;
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
    },
  });
}
