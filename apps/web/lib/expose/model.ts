import { orderPages, pageIdsOf, withoutHidden } from "./arrange";
import { areaUnitOf, currencyOf, energyClassesOf, englishVariantOf, formatRegionOf } from "./units";
import { budgetOf, descriptionCapacity, locationCapacity, splitFeatures } from "./budget";
import { leadAndBody } from "./text";
import type {
  Expose,
  ExposeFile,
  LocationCategory,
  LocationResult,
  Profile,
  RegionConfig,
  Style,
  DesignSpec,
} from "../types";
import { formatArea, formatCurrency, formatDate, formatDistance, formatNumber } from "../format";
import { regionConfigFor } from "../demo/regions";
import { isFilled } from "./fields";
import { exposeTranslator, optionLabel, type Tx } from "./strings";
import { readableOn } from "./palette";
import { designColors } from "./design";

export interface Fact {
  key: string;
  label: string;
  value: string;
}

export interface Brand {
  company: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  imprint: string | null;
  logoUrl: string | null;
  /** Logo of the page footers: this exposé's own one, else the profile logo. */
  footerLogoUrl: string | null;
  photoUrl: string | null;
}

export interface LocationGroup {
  key: LocationCategory["key"];
  label: string;
  items: { name: string; distance: string; distance_m: number }[];
}

export interface EnergyInfo {
  certificateType: string | null;
  value: string | null;
  carrier: string | null;
  cls: string | null;
}

export type PageSpec =
  | { kind: "cover" }
  | { kind: "facts" }
  | { kind: "description"; text: string; part: number; parts: number }
  /* `features` / `extra`: index ranges [from, to) of model.features / model.extra shown on this page (long lists
     continue on further pages); absent = everything (legacy layouts) */
  | { kind: "features"; features?: [number, number]; extra?: [number, number] }
  | { kind: "gallery"; files: ExposeFile[]; part: number }
  | { kind: "floorplan"; file: ExposeFile; part: number }
  /* `text`: the part of the location text on this page; `part` > 0 is a continuation page with text only */
  | { kind: "location"; text?: string | null; part?: number }
  | { kind: "legal" }
  | { kind: "contact" }
  /* rhythm pages (generated designs only) */
  | { kind: "statement"; text: string }
  | { kind: "photo"; url: string; caption: string | null }
  | { kind: "opener"; title: string; number: string; url: string | null; text: string | null };

export type PageKind = PageSpec["kind"];

export interface ExposeModel {
  tx: Tx;
  style: Style;
  layout: Style["layout"];
  /** Generated design (null for exposés that use the legacy layout/palette/fonts). */
  design: DesignSpec | null;
  /** Colors resolved for the layout (luxury uses the dark secondary color as page background). */
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    surface: string;
    ink: string;
    onPrimary: string;
    onSecondary: string;
  };
  title: string;
  marketing: "sale" | "rent";
  marketingLabel: string;
  priceLabel: string;
  price: string | null;
  priceSuffix: string | null;
  addressLine: string | null;
  cityLine: string | null;
  hideAddress: boolean;
  facts: Fact[];
  coverFacts: Fact[];
  coverUrl: string | null;
  /** All photo urls (cover first), used by header bands of generated designs. */
  photoUrls: string[];
  features: string[];
  extra: Fact[];
  energy: EnergyInfo | null;
  energyClasses: string[];
  commission: string | null;
  legalNote: string | null;
  objectText: string | null;
  locationText: string | null;
  /** Custom line on the contact page (null = the standard sentence). */
  contactText: string | null;
  location: LocationResult | null;
  locationGroups: LocationGroup[];
  brand: Brand;
  pages: PageSpec[];
  /** Stable id per page (kind, kind-2, ...): the key of hand edits in design.arrange. */
  pageIds: string[];
}

function model_title(t: string | null | undefined): string | null {
  return t?.trim() || null;
}

/** The first sentence(s) of a text, up to `max` characters: used for pull quotes. */
export function leadSentence(text: string, max: number): string | null {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return null;
  const m = clean.match(/^.+?[.!?](?=\s|$)/);
  let out = m ? m[0] : clean;
  if (out.length > max) out = `${out.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
  return out;
}

/**
 * The sentence for a statement page. The description page already leads with the first paragraph, so prefer the
 * first sentence of the second paragraph, then the last sentence, and only then the very first one.
 */
export function statementSentence(text: string, max: number): string | null {
  const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length > 1) return leadSentence(paragraphs[1], max);
  const sentences = paragraphs[0]?.match(/[^.!?]+[.!?]+(?=\s|$)/g)?.map((s) => s.trim()) ?? [];
  if (sentences.length > 1) return leadSentence(sentences[sentences.length - 1], max);
  return leadSentence(text, max);
}

/** Split long text into page-sized chunks (by paragraphs, then sentences). */
export function splitText(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (clean.length <= maxChars) return [clean];
  const paragraphs = clean.split(/\n{1,}/).filter(Boolean);
  const chunks: string[] = [];
  let cur = "";
  const push = () => {
    if (cur.trim()) chunks.push(cur.trim());
    cur = "";
  };
  for (const para of paragraphs) {
    if ((cur + "\n\n" + para).length <= maxChars) {
      cur = cur ? `${cur}\n\n${para}` : para;
      continue;
    }
    push();
    if (para.length <= maxChars) {
      cur = para;
      continue;
    }
    // very long paragraph: split by sentences
    for (const sentence of para.split(/(?<=[.!?])\s+/)) {
      if ((cur + " " + sentence).length > maxChars) push();
      cur = cur ? `${cur} ${sentence}` : sentence;
    }
  }
  push();
  return chunks;
}

const TEXT_CHARS_PER_PAGE = 1900;

/** Split the description over pages. Generated designs size the pages from their own type and margins. */
function paginate(text: string, design: DesignSpec | null, hasPhoto: boolean): string[] {
  if (!design) return splitText(text, TEXT_CHARS_PER_PAGE);
  const b = budgetOf(design);
  const lead = leadAndBody(text).lead?.length ?? 0;
  const first = descriptionCapacity(design, b, hasPhoto, lead);
  const rest = descriptionCapacity(design, b, false, 0);
  const head = splitText(text, first);
  if (head.length <= 1) return head;
  // the first page keeps its photo, so the remainder is re-split at the roomier size
  const tail = splitText(head.slice(1).join("\n\n"), rest);
  const pages = [head[0], ...tail];
  // balance: n pages of about equal length read better than full pages and a stub
  const target = Math.min(first, Math.ceil((text.length / pages.length) * 1.12));
  const even = splitText(text, target);
  return even.length <= pages.length ? even : pages;
}

const GALLERY_PER_PAGE = 4;

export interface BuildOptions {
  region?: RegionConfig | null;
  brand?: Partial<Profile> | null;
}

export function buildExposeModel(expose: Expose, opts: BuildOptions = {}): ExposeModel {
  const lang = expose.language;
  const variant = englishVariantOf(expose.data, expose.region);
  const fmt = formatRegionOf(expose.data, expose.region);
  const tx = exposeTranslator(lang, variant);
  const region = opts.region ?? regionConfigFor(expose.region);
  const d = expose.data;
  const currency = currencyOf(d);
  const areaUnit = areaUnitOf(d);
  const marketing = d.marketing_type === "rent" ? "rent" : "sale";
  const style = expose.style;

  const money = (v: number) => formatCurrency(v, currency, lang, fmt);

  /* ---- facts */
  const facts: Fact[] = [];
  const add = (key: string, value: string | null | undefined | false) => {
    if (value) facts.push({ key, label: tx(`labels.${key}`), value });
  };
  add("property_type", d.property_type ? optionLabel(tx, "propertyTypes", d.property_type) : null);
  if (typeof d.area_living === "number") add("area_living", formatArea(d.area_living, areaUnit, lang, fmt));
  if (typeof d.rooms === "number") add("rooms", formatNumber(d.rooms, lang, fmt, 1));
  if (typeof d.bedrooms === "number") add("bedrooms", formatNumber(d.bedrooms, lang, fmt, 0));
  if (typeof d.bathrooms === "number") add("bathrooms", formatNumber(d.bathrooms, lang, fmt, 0));
  if (typeof d.floor === "number") add("floor", String(d.floor));
  if (typeof d.year_built === "number") add("year_built", String(d.year_built));
  if (typeof d.area_plot === "number") add("area_plot", formatArea(d.area_plot, areaUnit, lang, fmt));
  add("condition", d.condition ? optionLabel(tx, "conditions", d.condition) : null);
  add("heating", d.heating ? optionLabel(tx, "heatingTypes", d.heating) : null);
  if (d.available_from) {
    add("available_from", /^\d{4}-\d{2}-\d{2}/.test(d.available_from) ? formatDate(d.available_from, lang, fmt) : d.available_from);
  }
  if (typeof d.additional_costs === "number") add("additional_costs", money(d.additional_costs));
  if (typeof d.service_charge === "number") add("service_charge", money(d.service_charge));

  const byKey = (k: string) => facts.find((f) => f.key === k);
  const coverFacts = ["rooms", "area_living", "area_plot", "bedrooms", "year_built"]
    .map(byKey)
    .filter((f): f is Fact => !!f)
    .slice(0, 3);

  /* ---- address */
  const a = d.address ?? {};
  const street = [a.street, a.number].filter(Boolean).join(" ");
  const cityPart = [a.zip, a.city].filter(Boolean).join(" ");
  const hideAddress = expose.hide_address;
  const addressLine = hideAddress ? null : [street, cityPart].filter(Boolean).join(", ") || null;
  const cityLine = hideAddress ? (a.city ?? null) : cityPart || null;

  /* ---- files */
  const files = [...expose.files].sort((x, y) => x.position - y.position);
  const photos = files.filter((f) => f.kind === "photo");
  const cover = photos.find((f) => f.is_cover) ?? photos[0] ?? null;
  const galleryPhotos = photos.filter((f) => f.id !== cover?.id);
  const floorplans = files.filter((f) => f.kind === "floorplan");

  /* ---- features & extras */
  const features = (d.features ?? []).filter(Boolean).map((f) => optionLabel(tx, "features", f));
  const extra: Fact[] = Object.entries(d.extra ?? {})
    .filter(([, v]) => isFilled(v))
    .map(([k, v]) => ({ key: `extra:${k}`, label: k, value: String(v) }));

  /* ---- energy */
  const e = d.energy;
  const energy: EnergyInfo | null =
    e && isFilled(e)
      ? {
          certificateType: e.certificate_type ? optionLabel(tx, "certificates", e.certificate_type) : null,
          value: typeof e.value === "number" ? `${formatNumber(e.value, lang, fmt, 1)} ${tx("misc.kwh")}` : null,
          carrier: e.carrier ? optionLabel(tx, "carriers", e.carrier) : null,
          cls: e.class ?? null,
        }
      : null;

  /* ---- location */
  const locationGroups: LocationGroup[] = (expose.location?.categories ?? [])
    .filter((c) => c.items.length > 0)
    .map((c) => ({
      key: c.key,
      label: tx(`categories.${c.key}`),
      items: [...c.items]
        .sort((x, y) => x.distance_m - y.distance_m)
        .slice(0, 3)
        .map((i) => ({ name: i.name, distance: formatDistance(i.distance_m, lang), distance_m: i.distance_m })),
    }));

  /* ---- brand */
  const b = opts.brand ?? {};
  const brand: Brand = {
    company: b.company ?? null,
    name: b.name ?? null,
    phone: b.phone ?? null,
    email: b.email_public ?? null,
    website: b.website ?? null,
    address: b.address ?? null,
    imprint: b.imprint ?? null,
    logoUrl: b.logo_url ?? null,
    footerLogoUrl: expose.footer_logo_url ?? b.logo_url ?? null,
    photoUrl: b.photo_url ?? null,
  };

  /* ---- colors */
  const p = style.palette;
  const dark = style.layout === "luxury";
  const surface = dark ? p.secondary : p.background;
  const design = style.design ?? null;
  const legacyColors: ExposeModel["colors"] = {
    primary: p.primary,
    secondary: p.secondary,
    accent: p.accent,
    surface,
    ink: dark ? readableOn(surface, p.background, p.text) : p.text,
    onPrimary: readableOn(p.primary, p.background, p.text),
    onSecondary: readableOn(p.secondary, p.background, p.text),
  };
  const colors: ExposeModel["colors"] = design ? designColors(design) : legacyColors;

  /* ---- price */
  const price = typeof d.price === "number" ? money(d.price) : null;

  const objectText = isFilled(expose.texts.object) ? expose.texts.object : null;
  const locationText = isFilled(expose.texts.location) ? expose.texts.location : null;
  const contactText = isFilled(expose.texts.contact) ? (expose.texts.contact as string).trim() : null;

  /* ---- pages */
  const rhythm = design?.pages?.rhythm ?? "dense";
  const photoUrls = [cover, ...galleryPhotos].filter((f): f is NonNullable<typeof f> => !!f).map((f) => f.url);
  const placeLine = hideAddress ? cityLine : addressLine;
  const pages: PageSpec[] = [{ kind: "cover" }];
  const statementText = objectText ? statementSentence(objectText, 170) : null;
  if (rhythm === "editorial" && statementText) pages.push({ kind: "statement", text: statementText });
  // a facts page with neither a price nor a single fact would be an empty sheet
  if (price || facts.length > 0) pages.push({ kind: "facts" });
  if (objectText) {
    const parts = paginate(objectText, design, photoUrls.length > 0);
    parts.forEach((text, i) => pages.push({ kind: "description", text, part: i, parts: parts.length }));
  }
  if (rhythm === "paced" && statementText) pages.push({ kind: "statement", text: statementText });
  if (rhythm !== "dense" && photoUrls.length >= 3) {
    pages.push({ kind: "photo", url: photoUrls[1], caption: placeLine });
  }
  if (features.length > 0 || extra.length > 0) {
    if (design) for (const part of splitFeatures(design, features, extra)) pages.push({ kind: "features", ...part });
    else pages.push({ kind: "features" });
  }
  if (rhythm === "editorial" && galleryPhotos.length > 0 && photoUrls.length > 0) {
    pages.push({ kind: "opener", title: tx("sections.gallery"), number: "01", url: photoUrls[Math.min(2, photoUrls.length - 1)] ?? null, text: model_title(d.title) });
  }
  for (let i = 0; i < galleryPhotos.length; i += GALLERY_PER_PAGE) {
    pages.push({ kind: "gallery", files: galleryPhotos.slice(i, i + GALLERY_PER_PAGE), part: i / GALLERY_PER_PAGE });
  }
  if (rhythm === "paced" && photoUrls.length >= 5) {
    pages.push({ kind: "photo", url: photoUrls[photoUrls.length - 1], caption: null });
  }
  floorplans.forEach((file, i) => pages.push({ kind: "floorplan", file, part: i }));
  if (rhythm === "editorial" && (expose.location || locationText) && photoUrls.length > 0) {
    pages.push({ kind: "opener", title: tx("sections.location"), number: "02", url: photoUrls[photoUrls.length - 1] ?? null, text: placeLine });
  }
  if (expose.location || locationText) {
    if (design && locationText) {
      // a long location text continues on text-only pages instead of running off the page
      const cap = locationCapacity(design, !!expose.location, locationText.length, locationGroups.map((g) => g.items.length));
      const head = cap.first >= locationText.length ? [locationText] : splitText(locationText, Math.max(200, cap.first));
      let first = cap.first < 200 && head.length > 1 ? null : head[0];
      let tail = first === null ? locationText : head.slice(1).join("\n\n");
      if (first && tail && tail.length < 350) {
        // a few leftover lines alone on a page: share the text evenly over the two pages instead
        const halves = splitText(locationText, Math.ceil((locationText.length / 2) * 1.15));
        // (or, when half the text does not fit next to the map, at least a real paragraph's worth moves over)
        const shared = halves.length === 2 && halves[0].length <= cap.first ? halves : splitText(locationText, Math.max(200, locationText.length - 500));
        if (shared.length === 2) [first, tail] = shared;
      }
      pages.push({ kind: "location", text: first, part: 0 });
      if (tail) {
        let more = splitText(tail, cap.rest);
        if (more.length > 1 && more[more.length - 1].length < 350) {
          // the same for a short last continuation page: even pages instead of full ones and a stub
          const even = splitText(tail, Math.ceil((tail.length / more.length) * 1.12));
          if (even.length <= more.length) more = even;
        }
        more.forEach((text, i) => pages.push({ kind: "location", text, part: i + 1 }));
      }
    } else pages.push({ kind: "location" });
  }
  pages.push({ kind: "legal" });
  pages.push({ kind: "contact" });
  const sorted = orderPages(pages, pageIdsOf(pages.map((p) => p.kind)), design?.arrange?.order);
  const ordered = withoutHidden(sorted.items, sorted.ids, design?.arrange?.hidden);

  return {
    tx,
    style,
    layout: style.layout,
    design,
    colors,
    title: d.title?.trim() || "",
    marketing,
    marketingLabel: tx(marketing === "rent" ? "labels.marketing_rent" : "labels.marketing_sale"),
    priceLabel: tx(marketing === "rent" ? "labels.price_rent" : "labels.price_sale"),
    price,
    priceSuffix: marketing === "rent" ? tx("labels.per_month") : null,
    addressLine,
    cityLine,
    hideAddress,
    facts,
    coverFacts,
    coverUrl: cover?.url ?? null,
    photoUrls,
    features,
    extra,
    energy,
    energyClasses: energyClassesOf(d, region.energy_classes),
    commission: d.commission?.trim() || null,
    legalNote: region.legal_notes?.[lang] ?? null,
    objectText,
    locationText,
    contactText,
    location: expose.location,
    locationGroups,
    brand,
    pages: ordered.items,
    pageIds: ordered.ids,
  };
}
