import { orderPages, pageIdsOf, withoutHidden } from "./arrange";
import { englishVariantOf, formatRegionOf } from "./units";
import { budgetOf, descriptionCapacity, locationCapacity } from "./budget";
import { leadAndBody } from "./text";
import type {
  BudgetLine,
  DayPlan,
  DesignSpec,
  Expose,
  ExposeFile,
  LocationCategory,
  LocationResult,
  PackItem,
  Phrase,
  Profile,
  RegionConfig,
  Style,
} from "../types";
import { formatCurrency, formatDistance, formatNumber } from "../format";
import { regionConfigFor } from "../demo/regions";
import { isFilled } from "./fields";
import { exposeTranslator, optionLabel, type Tx } from "./strings";
import { designColors } from "./design";
import { FALLBACK_DESIGN } from "./fallback-design";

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
  /** Logo of the page footers: this guide's own one, else the profile logo. */
  footerLogoUrl: string | null;
  photoUrl: string | null;
}

export interface LocationGroup {
  key: LocationCategory["key"];
  label: string;
  items: { name: string; distance: string; distance_m: number }[];
}

export interface BudgetRow extends BudgetLine {
  /** The share in money, when the guide has a total budget. */
  amount: string | null;
}

export interface Place {
  name: string;
  day: number | null;
  note: string | null;
  /** Google Maps search for the place at the destination (clickable in the PDF). */
  url: string;
}

export interface DayPage {
  no: number;
  title: string;
  /** "Monday, 10 May", or "" without a start date. */
  dateLine: string;
  /** One stop per line, split into a time ("09:00", "Lunch") and what to do. */
  stops: { time: string | null; text: string }[];
  tip: string | null;
  places: Place[];
}

export type PageSpec =
  | { kind: "cover" }
  /* at a glance: dates, days, travellers, budget, where they stay, bookings */
  | { kind: "facts" }
  /* the introduction */
  | { kind: "description"; text: string; part: number; parts: number }
  /* day plans: range [from, to) of model.days (short days share a page) */
  | { kind: "day"; range: [number, number] }
  | { kind: "budget" }
  /* where they stay and what is around it; `part` > 0 is a continuation page with text only */
  | { kind: "location"; text?: string | null; part?: number }
  /* every place of the plan with its map link: range [from, to) of model.places */
  | { kind: "places"; range: [number, number] }
  | { kind: "phrases" }
  | { kind: "safety" }
  /* packing list: range [from, to) of model.packing */
  | { kind: "packing"; range: [number, number] }
  | { kind: "gallery"; files: ExposeFile[]; part: number }
  | { kind: "floorplan"; file: ExposeFile; part: number }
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
  /** The guide's design (generated; guides without one get the fallback design). */
  design: DesignSpec;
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
  /** "Travel guide" (the cover's and pages' eyebrow). */
  bookLabel: string;
  destination: string | null;
  /** "10–14 May 2027", or "5 days" without a start date. */
  dateLine: string | null;
  addressLine: string | null;
  cityLine: string | null;
  hideAddress: boolean;
  /** At-a-glance list (destination, style, pace, stay...). */
  facts: Fact[];
  /** Big figures: start, days, travellers, budget. */
  stats: Fact[];
  interests: string | null;
  coverUrl: string | null;
  /** All photo urls (cover first), used by header bands of generated designs. */
  photoUrls: string[];
  keyDates: { date: string; label: string }[];
  days: DayPage[];
  places: Place[];
  phrases: Phrase[];
  safety: string[];
  packing: PackItem[];
  budget: BudgetRow[];
  budgetTotal: string | null;
  welcomeText: string | null;
  locationText: string | null;
  contactText: string | null;
  location: LocationResult | null;
  locationGroups: LocationGroup[];
  brand: Brand;
  pages: PageSpec[];
  /** Stable id per page (kind, kind-2, ...): the key of hand edits in design.arrange. */
  pageIds: string[];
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

/** Split the welcome message over pages, sized from the design's own type and margins. */
function paginate(text: string, design: DesignSpec, hasPhoto: boolean): string[] {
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
const PLACES_PER_PAGE = 14;
const PACKING_PER_PAGE = 48;

function chunks(n: number, per: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i += per) out.push([i, Math.min(n, i + per)]);
  return out;
}

/** Day plans per page: a long day gets a page of its own, two short ones share one. */
function splitDays(days: DayPage[]): [number, number][] {
  const size = (d: DayPage) => d.stops.reduce((n, s) => n + 40 + s.text.length, 0) + (d.tip?.length ?? 0) + 120;
  const out: [number, number][] = [];
  let i = 0;
  while (i < days.length) {
    if (i + 1 < days.length && size(days[i]) + size(days[i + 1]) < 900) {
      out.push([i, i + 2]);
      i += 2;
    } else {
      out.push([i, i + 1]);
      i += 1;
    }
  }
  return out;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const intlTag = (lang: string, region?: string) => (lang === "en" ? (region === "US" ? "en-US" : "en-GB") : lang === "es" ? "es-ES" : "de-DE");
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** "Saturday, 12 June 2027" in the guide's language (calendar days: no time-zone shift). */
export function longDate(value: string, lang: string, region?: string): string {
  if (!ISO_DATE.test(value)) return value;
  return new Intl.DateTimeFormat(intlTag(lang, region), { dateStyle: "full", timeZone: "UTC" }).format(day(value));
}

/** "12 Jun 2027" for list entries. */
export function shortDate(value: string, lang: string, region?: string): string {
  if (!ISO_DATE.test(value)) return value;
  return new Intl.DateTimeFormat(intlTag(lang, region), { dateStyle: "medium", timeZone: "UTC" }).format(day(value));
}

/** "10 May" for the start figure (the year is in the date range). */
export function dayMonth(value: string, lang: string, region?: string): string {
  if (!ISO_DATE.test(value)) return value;
  return new Intl.DateTimeFormat(intlTag(lang, region), { day: "numeric", month: "short", timeZone: "UTC" }).format(day(value));
}

/** "10–14 May 2027" for the trip. */
export function dateRange(start: string, days: number, lang: string, region?: string): string {
  if (!ISO_DATE.test(start)) return start;
  const end = new Date(day(start).getTime() + (Math.max(1, days) - 1) * 86_400_000);
  const f = new Intl.DateTimeFormat(intlTag(lang, region), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  if (days <= 1) return f.format(day(start));
  // Node and browsers ship different ICU data that space the dash differently: one spelling, so the server render
  // and hydration agree ("10–14 May 2027", "10 May – 2 June 2027")
  return f
    .formatRange(day(start), end)
    .replace(/[\u2009\u202f\u00a0]/g, " ")
    .replace(/\s*[–-]\s*/g, (_, i: number, all: string) => {
      const left = all.slice(0, i).split(" ").pop() ?? "";
      return /^\d{1,2}\.?$/.test(left) && /^\s*[–-]\s*\d/.test(all.slice(i)) ? "–" : " – ";
    });
}

/** A stop line: "09:00 Castle" or "Lunch: market hall" -> time and text. */
export function splitStop(line: string): { time: string | null; text: string } {
  const m = line.match(/^\s*(\d{1,2}[:.]\d{2}|[^\d\s:][^:]{0,14}):\s*(.+)$/) ?? line.match(/^\s*(\d{1,2}[:.]\d{2})\s+(.+)$/);
  return m ? { time: m[1].trim(), text: m[2].trim() } : { time: null, text: line.trim() };
}

export function mapUrl(place: string, destination: string | null): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place, destination].filter(Boolean).join(", "))}`;
}

export interface BuildOptions {
  region?: RegionConfig | null;
  brand?: Partial<Profile> | null;
}

export function buildExposeModel(expose: Expose, opts: BuildOptions = {}): ExposeModel {
  const lang = expose.language;
  const variant = englishVariantOf(expose.data, expose.region);
  const fmt = formatRegionOf(expose.data, expose.region);
  const tx = exposeTranslator(lang, variant);
  void (opts.region ?? regionConfigFor(expose.region));
  const d = expose.data;
  const style = expose.style;
  const clean = (v: string | null | undefined) => v?.trim() || null;
  const regionTag = variant === "US" ? "US" : expose.region;

  /* ---- address (the base) */
  const a = d.address ?? {};
  const street = [a.street, a.number].filter(Boolean).join(" ");
  const cityPart = [a.zip, a.city].filter(Boolean).join(" ");
  const hideAddress = expose.hide_address;
  const addressLine = hideAddress ? null : [street, cityPart].filter(Boolean).join(", ") || null;
  const cityLine = hideAddress ? (a.city ?? null) : cityPart || null;
  const destination = clean(d.destination) ?? a.city ?? null;

  /* ---- dates, people, money */
  const start = clean(d.start_date);
  const dayCount = typeof d.days === "number" ? d.days : null;
  const dateLine = start ? dateRange(start, dayCount ?? 1, lang, regionTag) : dayCount ? tx("misc.days", { n: dayCount }) : null;
  const currency = d.currency ?? (expose.region === "GB" ? "GBP" : expose.region === "US" ? "USD" : "EUR");
  const money = (v: number) => formatCurrency(v, currency, lang, fmt, { maximumFractionDigits: 0 });
  const total = typeof d.budget === "number" && d.budget > 0 ? d.budget : null;
  const stats: Fact[] = [];
  if (start) stats.push({ key: "start", label: tx("labels.start"), value: dayMonth(start, lang, regionTag) });
  if (dayCount) stats.push({ key: "days", label: tx("labels.days"), value: formatNumber(dayCount, lang, fmt, 0) });
  if (typeof d.travellers === "number") stats.push({ key: "travellers", label: tx("labels.travellers"), value: formatNumber(d.travellers, lang, fmt, 0) });
  if (total) stats.push({ key: "budget", label: tx("labels.budget"), value: money(total) });

  const facts: Fact[] = [];
  const add = (key: string, value: string | null | undefined | false) => {
    if (value) facts.push({ key, label: tx(`labels.${key}`), value });
  };
  add("destination", destination);
  add("dates", start ? dateLine : null);
  add("style", d.style ? optionLabel(tx, "styles", d.style) : null);
  add("pace", d.pace ? optionLabel(tx, "paces", d.pace) : null);
  add("stay", clean(d.stay_name));
  add("address", addressLine ?? cityLine);

  /* ---- files */
  const files = [...expose.files].sort((x, y) => x.position - y.position);
  const photos = files.filter((f) => f.kind === "photo");
  const cover = photos.find((f) => f.is_cover) ?? photos[0] ?? null;
  const galleryPhotos = photos.filter((f) => f.id !== cover?.id);
  const floorplans = files.filter((f) => f.kind === "floorplan");

  /* ---- the plan */
  const keyDates = (d.key_dates ?? [])
    .filter((k) => k.label?.trim())
    .map((k) => ({ date: k.date ? shortDate(k.date, lang, regionTag) : "", label: k.label.trim(), sort: k.date || "~" }))
    .sort((x, y) => x.sort.localeCompare(y.sort))
    .map(({ date: kd, label }) => ({ date: kd, label }));
  const places: Place[] = (d.places ?? [])
    .filter((p) => p.name?.trim())
    .map((p) => ({ name: p.name.trim(), day: p.day ?? null, note: clean(p.note), url: mapUrl(p.name.trim(), destination) }));
  const days: DayPage[] = (d.day_plans ?? [])
    .filter((x: DayPlan) => x.plan?.trim() || x.title?.trim())
    .map((x, i) => ({
      no: i + 1,
      title: x.title.trim(),
      dateLine: x.date ? longDate(x.date, lang, regionTag) : "",
      stops: x.plan.split(/\n+/).map((l) => l.trim()).filter(Boolean).map(splitStop),
      tip: clean(x.tip),
      places: places.filter((p) => p.day === i + 1),
    }));
  const phrases = (d.phrases ?? []).filter((p) => p.phrase?.trim());
  const safety = (d.safety ?? []).map((x) => x.trim()).filter(Boolean);
  const packing = (d.packing ?? []).filter((p) => p.item?.trim());
  const budget: BudgetRow[] = (d.budget_split ?? [])
    .filter((b: BudgetLine) => b.category?.trim() && b.percent > 0)
    .map((b) => ({ ...b, amount: total ? money((total * b.percent) / 100) : null }));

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

  /* ---- brand (who made the guide) */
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

  const design = style.design ?? FALLBACK_DESIGN;
  const colors: ExposeModel["colors"] = designColors(design);
  const welcomeText = isFilled(expose.texts.welcome) ? expose.texts.welcome : null;
  const locationText = isFilled(expose.texts.location) ? expose.texts.location : null;
  const contactText = isFilled(expose.texts.contact) ? (expose.texts.contact as string).trim() : null;

  /* ---- pages */
  const rhythm = design.pages?.rhythm ?? "dense";
  const photoUrls = [cover, ...galleryPhotos].filter((f): f is NonNullable<typeof f> => !!f).map((f) => f.url);
  const title = d.title?.trim() || "";
  const pages: PageSpec[] = [{ kind: "cover" }];
  const statementText = welcomeText ? statementSentence(welcomeText, 170) : null;
  if (rhythm === "editorial" && statementText) pages.push({ kind: "statement", text: statementText });
  if (welcomeText) {
    const parts = paginate(welcomeText, design, photoUrls.length > 0);
    parts.forEach((text, i) => pages.push({ kind: "description", text, part: i, parts: parts.length }));
  }
  if (stats.length > 0 || facts.length > 0 || keyDates.length > 0) pages.push({ kind: "facts" });
  if (rhythm === "editorial" && days.length && photoUrls.length > 0) {
    pages.push({ kind: "opener", title: tx("sections.days"), number: "01", url: photoUrls[Math.min(2, photoUrls.length - 1)] ?? null, text: dateLine });
  }
  splitDays(days).forEach((range, i) => {
    pages.push({ kind: "day", range });
    // a full-bleed photo between the days of a paced or editorial guide
    if (rhythm !== "dense" && i === 1 && photoUrls.length >= 3) pages.push({ kind: "photo", url: photoUrls[1], caption: destination });
  });
  if (rhythm === "paced" && statementText) pages.push({ kind: "statement", text: statementText });
  if (expose.location || locationText) {
    if (locationText) {
      const cap = locationCapacity(design, !!expose.location, locationText.length, locationGroups.map((g) => g.items.length));
      const head = cap.first >= locationText.length ? [locationText] : splitText(locationText, Math.max(200, cap.first));
      const first = cap.first < 200 && head.length > 1 ? null : head[0];
      const tail = first === null ? locationText : head.slice(1).join("\n\n");
      pages.push({ kind: "location", text: first, part: 0 });
      if (tail) splitText(tail, cap.rest).forEach((text, i) => pages.push({ kind: "location", text, part: i + 1 }));
    } else pages.push({ kind: "location" });
  }
  for (const range of chunks(places.length, PLACES_PER_PAGE)) pages.push({ kind: "places", range });
  if (phrases.length) pages.push({ kind: "phrases" });
  if (safety.length) pages.push({ kind: "safety" });
  for (const range of chunks(packing.length, PACKING_PER_PAGE)) pages.push({ kind: "packing", range });
  if (budget.length || total) pages.push({ kind: "budget" });
  for (let i = 0; i < galleryPhotos.length; i += GALLERY_PER_PAGE) {
    pages.push({ kind: "gallery", files: galleryPhotos.slice(i, i + GALLERY_PER_PAGE), part: i / GALLERY_PER_PAGE });
  }
  floorplans.forEach((file, i) => pages.push({ kind: "floorplan", file, part: i }));
  pages.push({ kind: "contact" });
  const sorted = orderPages(pages, pageIdsOf(pages.map((p) => p.kind)), design.arrange?.order);
  const ordered = withoutHidden(sorted.items, sorted.ids, design.arrange?.hidden);

  return {
    tx,
    style,
    layout: style.layout,
    design,
    colors,
    title,
    bookLabel: tx("misc.travel_guide"),
    destination,
    dateLine,
    addressLine,
    cityLine,
    hideAddress,
    facts,
    stats,
    interests: clean(d.interests),
    coverUrl: cover?.url ?? null,
    photoUrls,
    keyDates,
    days,
    places,
    phrases,
    safety,
    packing,
    budget,
    budgetTotal: total ? money(total) : null,
    welcomeText,
    locationText,
    contactText,
    location: expose.location,
    locationGroups,
    brand,
    pages: ordered.items,
    pageIds: ordered.ids,
  };
}
