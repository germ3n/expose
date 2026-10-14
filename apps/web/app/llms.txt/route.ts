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

> KI-gestützter Lebenslauf-Generator: Aus ein paar Notizen zum Werdegang oder einem alten Lebenslauf entsteht in Minuten ein klar formulierter, gestalteter Lebenslauf als A4-PDF. Der erste Lebenslauf inklusive PDF ist kostenlos, bezahlt wird erst beim Download.

## Seiten (Deutsch)

- [Startseite](${base}/de): Überblick, Ablauf, Designs, Preise und häufige Fragen
- [Beispiele](${base}/de/examples): Sieben Lebenslauf-Designs, dargestellt mit Musterdaten

## English

- [Home](${base}/en): Overview, how it works, designs, pricing and FAQ
- [Examples](${base}/en/examples): Seven CV designs shown with sample data

## Español

- [Inicio](${base}/es): Resumen, funcionamiento, diseños, precios y preguntas frecuentes
- [Ejemplos](${base}/es/examples): Siete diseños de currículum con datos de ejemplo

## Hinweise

- Sprachen: Deutsch, Englisch, Spanisch.
- Die App (Anmeldung, Editor, Dashboard) ist nicht öffentlich indexierbar.
`;
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
    },
  });
}
