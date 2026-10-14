import { useLocale, useTranslations } from "next-intl";
import { FileText } from "lucide-react";
import { designName, examplesFor, exampleUrl, type Example } from "@/lib/demo/examples";
import { Section } from "./Section";
import { StartCta } from "./StartCta";

/** Examples page: real brochures made with the app, each with its cover, the next pages and the full PDF. */
export function ExamplesGallery() {
  const t = useTranslations("examples");
  const locale = useLocale();
  return (
    <>
      <Section className="pb-8 sm:pb-10 lg:pb-12">
        <h1 className="max-w-3xl text-[clamp(36px,4.6vw,60px)] leading-[1.04] tracking-[-0.03em]">{t("title")}</h1>
        <p className="mt-5 max-w-[60ch] text-lg text-neutral-600">{t("lead")}</p>
        <p className="mt-3 text-sm text-neutral-500">{t("sampleNote")}</p>
      </Section>
      <Section tone="subtle" className="py-14 sm:py-20 lg:py-24">
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {examplesFor(locale).map((e) => (
            <ExampleCard key={e.slug} example={e} />
          ))}
        </ul>
        <div className="mt-14 flex justify-center">
          <StartCta label={t("cta")} />
        </div>
      </Section>
    </>
  );
}

function ExampleCard({ example: e }: { example: Example }) {
  const t = useTranslations("examples");
  const locale = useLocale();
  const price = new Intl.NumberFormat(locale, { style: "currency", currency: e.currency, maximumFractionDigits: 0 }).format(e.price);
  const [cover, ...pages] = e.images;
  return (
    <li className="flex flex-col gap-3">
      <a href={exampleUrl(e.pdf)} target="_blank" rel="noopener" className="group block" aria-label={t("openPdfOf", { title: e.title })}>
        <img
          src={exampleUrl(cover)}
          alt=""
          width={1200}
          height={1699}
          loading="lazy"
          className="aspect-[1200/1699] w-full rounded-md bg-white object-cover shadow-sm ring-1 ring-black/10 transition-transform group-hover:-translate-y-0.5"
        />
      </a>
      <div className="grid grid-cols-3 gap-2">
        {pages.map((p) => (
          <img key={p} src={exampleUrl(p)} alt="" width={1200} height={1699} loading="lazy" className="aspect-[1200/1699] w-full rounded-sm bg-white object-cover ring-1 ring-black/10" />
        ))}
      </div>
      <div>
        <h2 className="text-lg leading-snug tracking-[-0.01em]">{e.title}</h2>
        <p className="mt-1 text-sm text-neutral-600">
          {[e.city, t(`types.${e.property_type as "apartment" | "house" | "commercial"}`), e.marketing_type === "rent" ? t("rent", { price }) : price].join(" · ")}
        </p>
        <p className="mt-1 text-sm text-neutral-500">{t("design", { name: designName(e) })}</p>
      </div>
      <a href={exampleUrl(e.pdf)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-2">
        <FileText className="size-4" aria-hidden="true" />
        {t("openPdf", { n: e.pages })}
      </a>
    </li>
  );
}
