import { orderPages, pageIdsOf, withoutHidden } from "./arrange";
import { englishVariantOf, formatRegionOf } from "./units";
import { budgetOf, descriptionCapacity, locationCapacity } from "./budget";
import { leadAndBody } from "./text";
import type {
  BudgetLine,
  DesignSpec,
  Expose,
  ExposeFile,
  Guest,
  Inquiry,
  LocationCategory,
  LocationResult,
  Profile,
  RegionConfig,
  ScheduleItem,
  Style,
  TimelineItem,
} from "../types";
import { formatCurrency, formatDistance, formatNumber } from "../format";
import { regionConfigFor } from "../demo/regions";
import { isFilled } from "./fields";
import { exposeTranslator, optionLabel, type Tx } from "./strings";
import { designColors } from "./design";
import { FALLBACK_DESIGN } from "./fallback-design";
import { guestCounts, seatingPlan, type GuestCounts, type Table } from "./seating";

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
  /** Logo of the page footers: this packet's own one, else the profile logo. */
  footerLogoUrl: string | null;
  photoUrl: string | null;
}

export interface LocationGroup {
  key: LocationCategory["key"];
  label: string;
  items: { name: string; distance: string; distance_m: number }[];
}

export interface BudgetRow extends BudgetLine {
  /** The share in money, when the packet has a total budget. */
  amount: string | null;
}

export type PageSpec =
  | { kind: "cover" }
  /* at a glance: date, times, venue, guests, budget, vibe */
  | { kind: "facts" }
  /* the introduction */
  | { kind: "description"; text: string; part: number; parts: number }
  /* planning checklist with the key dates: range [from, to) of model.timeline */
  | { kind: "timeline"; range: [number, number] }
  | { kind: "budget" }
  /* run-of-show on the day: range [from, to) of model.schedule */
  | { kind: "schedule"; range: [number, number] }
  | { kind: "gallery"; files: ExposeFile[]; part: number }
  /* venue floor plan (e.g. for the seating) */
  | { kind: "floorplan"; file: ExposeFile; part: number }
  /* the venue and what is around it; `part` > 0 is a continuation page with text only */
  | { kind: "location"; text?: string | null; part?: number }
  /* vendors wished for / booked, and the inquiry e-mails: range [from, to) of model.inquiries */
  | { kind: "vendors"; range: [number, number]; part: number }
  /* seating chart: range [from, to) of model.tables */
  | { kind: "seating"; range: [number, number]; part: number }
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
  /** The packet's design (generated; packets without one get the fallback design). */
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
  /** "Wedding planning" etc. (the cover's and pages' eyebrow). */
  bookLabel: string;
  typeLabel: string | null;
  /** The day, written out ("Saturday, 12 June 2027"); the raw value when it is not an ISO date. */
  dateLine: string | null;
  timeLine: string | null;
  venueLine: string | null;
  addressLine: string | null;
  cityLine: string | null;
  hideAddress: boolean;
  /** At-a-glance list (venue, hosts, vibe...). */
  facts: Fact[];
  /** Big figures: date, guests, budget. */
  stats: Fact[];
  vibe: string | null;
  coverUrl: string | null;
  /** All photo urls (cover first), used by header bands of generated designs. */
  photoUrls: string[];
  keyDates: { date: string; label: string }[];
  timeline: TimelineItem[];
  schedule: ScheduleItem[];
  budget: BudgetRow[];
  budgetTotal: string | null;
  vendors: { category: string; name: string | null; note: string | null; booked: boolean }[];
  inquiries: Inquiry[];
  guests: Guest[];
  counts: GuestCounts;
  tables: Table[];
  welcomeText: string | null;
  locationText: string | null;
  /** The organiser's note on the last page (null = the standard sentence). */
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
const TIMELINE_PER_PAGE = 16;
const SCHEDULE_PER_PAGE = 18;
const TABLES_PER_PAGE = 12;

/** Inquiry e-mails per page: about two long ones, or three short ones. */
function splitInquiries(items: Inquiry[], first: number): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  let chars = first;
  items.forEach((x, i) => {
    const size = 160 + x.subject.length + x.body.length;
    if (i > from && chars + size > 2000) {
      out.push([from, i]);
      from = i;
      chars = 0;
    }
    chars += size;
  });
  if (from < items.length) out.push([from, items.length]);
  return out;
}

function chunks(n: number, per: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i += per) out.push([i, Math.min(n, i + per)]);
  return out;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "Saturday, 12 June 2027" in the packet's language (dates are calendar days: no time-zone shift). */
export function longDate(value: string, lang: string, region?: string): string {
  if (!ISO_DATE.test(value)) return value;
  const tag = lang === "en" ? (region === "US" ? "en-US" : "en-GB") : lang === "es" ? "es-ES" : "de-DE";
  return new Intl.DateTimeFormat(tag, { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

/** "12 Jun 2027" for list entries. */
export function shortDate(value: string, lang: string, region?: string): string {
  if (!ISO_DATE.test(value)) return value;
  const tag = lang === "en" ? (region === "US" ? "en-US" : "en-GB") : lang === "es" ? "es-ES" : "de-DE";
  return new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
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

  /* ---- address and venue */
  const a = d.address ?? {};
  const street = [a.street, a.number].filter(Boolean).join(" ");
  const cityPart = [a.zip, a.city].filter(Boolean).join(" ");
  const hideAddress = expose.hide_address;
  const addressLine = hideAddress ? null : [street, cityPart].filter(Boolean).join(", ") || null;
  const cityLine = hideAddress ? (a.city ?? null) : cityPart || null;
  const venueLine = [clean(d.venue_name), a.city].filter(Boolean).join(", ") || null;

  /* ---- the day, people, money */
  const date = clean(d.date);
  const dateLine = date ? longDate(date, lang, regionTag) : null;
  const start = clean(d.start_time);
  const end = clean(d.end_time);
  const timeLine = start ? (end ? tx("misc.time_range", { from: start, until: end }) : tx("misc.time_from", { time: start })) : null;
  const currency = d.currency ?? (expose.region === "GB" ? "GBP" : expose.region === "US" ? "USD" : "EUR");
  const money = (v: number) => formatCurrency(v, currency, lang, fmt, { maximumFractionDigits: 0 });
  const total = typeof d.budget === "number" && d.budget > 0 ? d.budget : null;

  const guests = expose.guest_list ?? [];
  const counts = guestCounts(guests);
  const stats: Fact[] = [];
  if (date) stats.push({ key: "date", label: tx("labels.date"), value: shortDate(date, lang, regionTag) });
  if (typeof d.guests === "number") stats.push({ key: "guests", label: tx("labels.guests"), value: formatNumber(d.guests, lang, fmt, 0) });
  if (total) stats.push({ key: "budget", label: tx("labels.budget"), value: money(total) });

  const facts: Fact[] = [];
  const add = (key: string, value: string | null | undefined | false) => {
    if (value) facts.push({ key, label: tx(`labels.${key}`), value });
  };
  add("event_type", d.event_type ? optionLabel(tx, "eventTypes", d.event_type) : null);
  add("hosts", clean(d.hosts));
  add("day", dateLine);
  add("time", timeLine);
  add("venue", clean(d.venue_name));
  add("address", addressLine ?? cityLine);
  if (guests.length) add("rsvp", tx("misc.rsvp_counts", { yes: counts.yes, pending: counts.pending, no: counts.no }));

  /* ---- files */
  const files = [...expose.files].sort((x, y) => x.position - y.position);
  const photos = files.filter((f) => f.kind === "photo");
  const cover = photos.find((f) => f.is_cover) ?? photos[0] ?? null;
  const galleryPhotos = photos.filter((f) => f.id !== cover?.id);
  const floorplans = files.filter((f) => f.kind === "floorplan");

  /* ---- plan */
  const keyDates = (d.key_dates ?? [])
    .filter((k) => k.label?.trim())
    .map((k) => ({ date: k.date ? shortDate(k.date, lang, regionTag) : "", label: k.label.trim(), sort: k.date || "~" }))
    .sort((x, y) => x.sort.localeCompare(y.sort))
    .map(({ date: kd, label }) => ({ date: kd, label }));
  const timeline = (d.timeline ?? []).filter((t) => t.task?.trim());
  const schedule = (d.schedule ?? []).filter((t) => t.item?.trim());
  const budget: BudgetRow[] = (d.budget_split ?? [])
    .filter((b) => b.category?.trim() && b.percent > 0)
    .map((b) => ({ ...b, amount: total ? money((total * b.percent) / 100) : null }));
  const vendors = (d.vendors ?? [])
    .filter((v) => v.name?.trim() || v.note?.trim())
    .map((v) => ({ category: optionLabel(tx, "vendorCategories", v.category), name: clean(v.name), note: clean(v.note), booked: v.booked }));
  const inquiries = (d.inquiries ?? []).filter((x) => x.body?.trim());
  const tables = seatingPlan(guests, d.table_size, d.guests);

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

  /* ---- brand (the organiser) */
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
  if (stats.length > 0 || facts.length > 0) pages.push({ kind: "facts" });
  if (timeline.length || keyDates.length) {
    // the key dates sit above the first page of the checklist
    const first = Math.max(4, TIMELINE_PER_PAGE - Math.ceil(keyDates.length / 2) - (keyDates.length ? 2 : 0));
    pages.push({ kind: "timeline", range: [0, Math.min(timeline.length, first)] });
    for (const r of chunks(Math.max(0, timeline.length - first), TIMELINE_PER_PAGE)) pages.push({ kind: "timeline", range: [r[0] + first, r[1] + first] });
  }
  if (budget.length || total) pages.push({ kind: "budget" });
  if (rhythm === "paced" && statementText) pages.push({ kind: "statement", text: statementText });
  for (const range of chunks(schedule.length, SCHEDULE_PER_PAGE)) pages.push({ kind: "schedule", range });
  if (rhythm !== "dense" && photoUrls.length >= 3) pages.push({ kind: "photo", url: photoUrls[1], caption: venueLine });
  if (rhythm === "editorial" && (expose.location || locationText) && photoUrls.length > 0) {
    pages.push({ kind: "opener", title: tx("sections.location"), number: "01", url: photoUrls[photoUrls.length - 1] ?? null, text: venueLine });
  }
  if (expose.location || locationText) {
    if (locationText) {
      // a long text about the surroundings continues on text-only pages instead of running off the page
      const cap = locationCapacity(design, !!expose.location, locationText.length, locationGroups.map((g) => g.items.length));
      const head = cap.first >= locationText.length ? [locationText] : splitText(locationText, Math.max(200, cap.first));
      const first = cap.first < 200 && head.length > 1 ? null : head[0];
      const tail = first === null ? locationText : head.slice(1).join("\n\n");
      pages.push({ kind: "location", text: first, part: 0 });
      if (tail) splitText(tail, cap.rest).forEach((text, i) => pages.push({ kind: "location", text, part: i + 1 }));
    } else pages.push({ kind: "location" });
  }
  if (vendors.length || inquiries.length) {
    const ranges = splitInquiries(inquiries, vendors.length * 90);
    if (!ranges.length) pages.push({ kind: "vendors", range: [0, 0], part: 0 });
    ranges.forEach((range, i) => pages.push({ kind: "vendors", range, part: i }));
  }
  chunks(tables.length, TABLES_PER_PAGE).forEach((range, i) => pages.push({ kind: "seating", range, part: i }));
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
    bookLabel: d.event_type ? tx(`misc.book.${d.event_type}`) : tx("misc.book.other"),
    typeLabel: d.event_type ? optionLabel(tx, "eventTypes", d.event_type) : null,
    dateLine,
    timeLine,
    venueLine,
    addressLine,
    cityLine,
    hideAddress,
    facts,
    stats,
    vibe: clean(d.vibe),
    coverUrl: cover?.url ?? null,
    photoUrls,
    keyDates,
    timeline,
    schedule,
    budget,
    budgetTotal: total ? money(total) : null,
    vendors,
    inquiries,
    guests,
    counts,
    tables,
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
