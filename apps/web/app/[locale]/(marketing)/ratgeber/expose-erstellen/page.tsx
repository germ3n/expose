import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { setLocale } from "@/lib/set-locale";
import { Link } from "@/i18n/navigation";
import { EXAMPLES, exampleUrl } from "@/lib/demo/examples";
import { JsonLd } from "@/components/seo/JsonLd";
import { StartCta } from "@/components/marketing/StartCta";
import { Section } from "@/components/marketing/Section";
import { article, breadcrumbs } from "@/lib/jsonld";
import { localizedMetadata } from "@/lib/seo";
import { EXPOSE_GUIDE as G, type GuideBlock } from "@/lib/guides/expose-erstellen";
import type { Locale } from "@/i18n/routing";
import { siteConfig } from "@/lib/site-config";

const PATH = `/ratgeber/${G.slug}`;

// The guide is written in German for the German market: other locales have no such page.
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ locale: "de" }];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "de") return {};
  return localizedMetadata({ locale, path: PATH, title: G.title, description: G.description, only: ["de"] });
}

/** The covers shown in the guide (German examples in three different designs). */
const GUIDE_EXAMPLES = ["berlin-altbau-kreuzberg", "hamburg-stadthaus-eimsbuettel", "potsdam-landhaus-jungfernsee"];

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case "p":
      return <p className="text-lg leading-relaxed text-neutral-700">{block.text}</p>;
    case "ul":
      return (
        <ul className="flex flex-col gap-3">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3 text-lg leading-relaxed text-neutral-700">
              <Check className="mt-1.5 size-4 shrink-0 text-ziegel-500" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="flex flex-col gap-3">
          {block.items.map((item, i) => (
            <li key={item} className="flex gap-4 text-lg leading-relaxed text-neutral-700">
              <span className="mt-0.5 w-6 shrink-0 font-mono text-sm text-neutral-500">{String(i + 1).padStart(2, "0")}</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      );
    case "cta":
      return (
        <div className="band flex flex-col items-start gap-4 rounded-xl bg-emph p-6 text-emph-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[48ch] leading-relaxed">{block.text}</p>
          <StartCta label={block.label} variant="secondary" className="shrink-0" />
        </div>
      );
    case "examples":
      return (
        <figure className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-3">
            {EXAMPLES.filter((e) => GUIDE_EXAMPLES.includes(e.slug)).map((e) => (
              // eslint-disable-next-line @next/next/no-img-element -- pre-rendered page images, already sized
              <img key={e.slug} src={exampleUrl(e.images[0])} alt={e.title} width={1200} height={1699} loading="lazy" className="w-full rounded-md ring-1 ring-black/10" />
            ))}
          </div>
          <figcaption className="text-sm text-neutral-600">
            {block.caption}{" "}
            <Link href="/examples" className="font-medium underline underline-offset-2">
              Alle Beispiele ansehen
            </Link>
          </figcaption>
        </figure>
      );
    case "note":
      return (
        <p className="rounded-lg border border-border bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-600" role="note">
          {block.text}
        </p>
      );
  }
}

export default async function ExposeGuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "de") notFound();
  setLocale(locale);
  return (
    <>
      <JsonLd
        data={[
          article("de", { path: PATH, title: G.title, description: G.description, datePublished: G.datePublished, dateModified: G.dateModified }),
          breadcrumbs("de", [
            { name: siteConfig.name, path: "" },
            { name: "Exposé erstellen", path: PATH },
          ]),
        ]}
      />
      <Section className="!pb-10 sm:!pb-14">
        <article className="mx-auto max-w-3xl">
          <p className="font-mono text-xs tracking-[0.08em] text-neutral-500 uppercase">Ratgeber für Makler und Verkäufer</p>
          <h1 className="mt-4 text-[clamp(34px,4.4vw,56px)] leading-[1.05] tracking-[-0.03em]">{G.title}</h1>
          <p className="mt-6 text-xl leading-relaxed text-neutral-600">{G.lead}</p>
          <p className="mt-4 text-sm text-neutral-500">
            Stand: <time dateTime={G.dateModified}>11. Oktober 2026</time>
          </p>

          <nav aria-label="Inhalt" className="mt-10 rounded-xl border border-border p-5">
            <p className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">Inhalt</p>
            <ol className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              {G.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-neutral-700 hover:text-neutral-950 hover:underline">
                    {s.title}
                  </a>
                </li>
              ))}
              <li>
                <a href="#faq" className="text-neutral-700 hover:text-neutral-950 hover:underline">
                  Häufige Fragen
                </a>
              </li>
              <li>
                <a href="#quellen" className="text-neutral-700 hover:text-neutral-950 hover:underline">
                  Quellen
                </a>
              </li>
            </ol>
          </nav>

          <div className="mt-14 flex flex-col gap-14">
            {G.sections.map((s) => (
              <section key={s.id} id={s.id} className="flex scroll-mt-24 flex-col gap-5">
                <h2 className="text-[clamp(26px,3vw,36px)] leading-[1.1] tracking-[-0.02em]">{s.title}</h2>
                {s.blocks.map((b, i) => (
                  <Block key={i} block={b} />
                ))}
              </section>
            ))}

            <aside className="band flex flex-col items-start gap-4 rounded-2xl bg-emph p-8 text-emph-foreground">
              <h2 className="text-2xl tracking-[-0.02em]">Exposé in 10 Minuten erstellen</h2>
              <p className="max-w-[52ch] text-emph-foreground/70">
                Laden Sie Ihre Objektdaten als PDF hoch. {siteConfig.name} liest die Angaben aus, analysiert die Lage, schreibt die Texte und gestaltet das Exposé in
                Ihrem Branding. Das erste Exposé inklusive PDF ist kostenlos.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <StartCta label="Jetzt Exposé erstellen" variant="secondary" />
                <Link href="/#pricing" className="text-sm underline underline-offset-2">
                  Preise ansehen
                </Link>
              </div>
            </aside>

            <section id="faq" className="flex scroll-mt-24 flex-col gap-6">
              <h2 className="text-[clamp(26px,3vw,36px)] leading-[1.1] tracking-[-0.02em]">Häufige Fragen</h2>
              <dl className="flex flex-col gap-6">
                {G.faq.map((f) => (
                  <div key={f.q}>
                    <dt className="text-lg font-medium">{f.q}</dt>
                    <dd className="mt-2 text-lg leading-relaxed text-neutral-700">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section id="quellen" className="flex scroll-mt-24 flex-col gap-4">
              <h2 className="text-[clamp(22px,2.4vw,28px)] leading-[1.1] tracking-[-0.02em]">Quellen</h2>
              <ul className="flex flex-col gap-2 text-neutral-700">
                {G.sources.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} rel="noopener noreferrer" target="_blank" className="underline underline-offset-2 hover:text-neutral-950">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-neutral-500">
                Stand der Angaben: <time dateTime={G.dateModified}>11. Oktober 2026</time>. Gesetzestexte können sich ändern, bitte prüfen Sie sie vor
                der Veröffentlichung einer Anzeige.
              </p>
            </section>
          </div>
        </article>
      </Section>
    </>
  );
}
