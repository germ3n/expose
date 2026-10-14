import { orderPages, pageIdsOf, withoutHidden } from "./arrange";
import { englishVariantOf, formatRegionOf } from "./units";
import { budgetOf, descriptionCapacity, locationCapacity, splitFeatures } from "./budget";
import { leadAndBody } from "./text";
import type {
  Expose,
  ExposeFile,
  FavouriteCategory,
  LocationCategory,
  LocationResult,
  Profile,
  RegionConfig,
  Style,
  DesignSpec,
} from "../types";
import { formatDistance, formatNumber } from "../format";
import { regionConfigFor } from "../demo/regions";
import { isFilled } from "./fields";
import { exposeTranslator, optionLabel, type Tx } from "./strings";
import { designColors } from "./design";
import { FALLBACK_DESIGN } from "./fallback-design";
import { wifiPayload } from "./wifi";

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
  /** Logo of the page footers: this book's own one, else the profile logo. */
  footerLogoUrl: string | null;
  photoUrl: string | null;
}

export interface LocationGroup {
  key: LocationCategory["key"];
  label: string;
  items: { name: string; distance: string; distance_m: number }[];
}

export interface Wifi {
  name: string;
  password: string | null;
  /** What the QR code on the essentials page encodes (phones join the network by scanning it). */
  qr: string;
}

export interface Pick {
  no: number;
  name: string;
  category: FavouriteCategory;
  categoryLabel: string;
  note: string | null;
}

export type PageSpec =
  | { kind: "cover" }
  /* essentials: Wi-Fi, check-in / check-out times, address, parking, sizes */
  | { kind: "facts" }
  /* the welcome message */
  | { kind: "description"; text: string; part: number; parts: number }
  /* how to get in and how to leave; `part` both / in / out (long instructions get a page each) */
  | { kind: "arrival"; part: "both" | "in" | "out" }
  /* house rules (`features`) and "good to know" (`extra`): index ranges [from, to) shown on this page */
  | { kind: "features"; features?: [number, number]; extra?: [number, number] }
  | { kind: "gallery"; files: ExposeFile[]; part: number }
  | { kind: "floorplan"; file: ExposeFile; part: number }
  /* `text`: the part of the neighbourhood guide on this page; `part` > 0 is a continuation page with text only */
  | { kind: "location"; text?: string | null; part?: number }
  /* the host's favourite places: index range [from, to) of model.picks */
  | { kind: "picks"; range: [number, number] }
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
  /** The book's design (generated; books without one get the fallback design). */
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
  /** "Welcome guide" (the cover's and pages' eyebrow). */
  bookLabel: string;
  typeLabel: string | null;
  addressLine: string | null;
  cityLine: string | null;
  hideAddress: boolean;
  /** Essentials list (address, parking, rooms...). */
  facts: Fact[];
  /** Big figures: check-in, check-out, guests. */
  stats: Fact[];
  wifi: Wifi | null;
  checkinNotes: string | null;
  checkoutNotes: string | null;
  checkinLine: string | null;
  checkoutLine: string | null;
  coverUrl: string | null;
  /** All photo urls (cover first), used by header bands of generated designs. */
  photoUrls: string[];
  /** House rules (labels). */
  rules: string[];
  /** "Good to know" entries. */
  extra: Fact[];
  picks: Pick[];
  /** The host's emergency number(s), else the region's standard number. */
  emergency: string;
  /** Nearest pharmacy / hospital from the neighbourhood analysis (for the host page). */
  nearestHealth: LocationGroup["items"];
  welcomeText: string | null;
  locationText: string | null;
  /** The host's note on the last page (null = the standard sentence). */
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
/** Arrival instructions longer than this get a page each for check-in and check-out. */
const ARRIVAL_CHARS = 1500;

/** Favourites per page: few with long notes, more with short ones. */
function splitPicks(picks: Pick[]): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  let chars = 0;
  picks.forEach((p, i) => {
    const size = 90 + p.name.length + (p.note?.length ?? 0);
    if (i > from && (chars + size > 1500 || i - from >= 6)) {
      out.push([from, i]);
      from = i;
      chars = 0;
    }
    chars += size;
  });
  if (from < picks.length) out.push([from, picks.length]);
  return out;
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
  const region = opts.region ?? regionConfigFor(expose.region);
  const d = expose.data;
  const style = expose.style;
  const clean = (v: string | null | undefined) => v?.trim() || null;

  /* ---- address */
  const a = d.address ?? {};
  const street = [a.street, a.number].filter(Boolean).join(" ");
  const cityPart = [a.zip, a.city].filter(Boolean).join(" ");
  const hideAddress = expose.hide_address;
  const addressLine = hideAddress ? null : [street, cityPart].filter(Boolean).join(", ") || null;
  const cityLine = hideAddress ? (a.city ?? null) : cityPart || null;

  /* ---- times and essentials */
  const checkinFrom = clean(d.checkin_from);
  const checkinUntil = clean(d.checkin_until);
  const checkout = clean(d.checkout_by);
  const checkinLine = checkinFrom
    ? checkinUntil
      ? tx("misc.time_range", { from: checkinFrom, until: checkinUntil })
      : tx("misc.time_from", { time: checkinFrom })
    : null;
  const checkoutLine = checkout ? tx("misc.time_until", { time: checkout }) : null;
  const stats: Fact[] = [];
  if (checkinFrom) stats.push({ key: "checkin", label: tx("labels.checkin"), value: checkinFrom });
  if (checkout) stats.push({ key: "checkout", label: tx("labels.checkout"), value: checkout });
  if (typeof d.guests === "number") stats.push({ key: "guests", label: tx("labels.guests"), value: formatNumber(d.guests, lang, fmt, 0) });

  const facts: Fact[] = [];
  const add = (key: string, value: string | null | undefined | false) => {
    if (value) facts.push({ key, label: tx(`labels.${key}`), value });
  };
  add("address", addressLine ?? cityLine);
  if (checkinUntil) add("checkin_until", checkinUntil);
  add("parking", clean(d.parking));
  add("property_type", d.property_type ? optionLabel(tx, "propertyTypes", d.property_type) : null);
  if (typeof d.bedrooms === "number") add("bedrooms", formatNumber(d.bedrooms, lang, fmt, 0));
  if (typeof d.bathrooms === "number") add("bathrooms", formatNumber(d.bathrooms, lang, fmt, 0));

  const wifiName = clean(d.wifi_name);
  const wifiPassword = clean(d.wifi_password);
  const wifi: Wifi | null = wifiName ? { name: wifiName, password: wifiPassword, qr: wifiPayload(wifiName, wifiPassword) } : null;

  /* ---- files */
  const files = [...expose.files].sort((x, y) => x.position - y.position);
  const photos = files.filter((f) => f.kind === "photo");
  const cover = photos.find((f) => f.is_cover) ?? photos[0] ?? null;
  const galleryPhotos = photos.filter((f) => f.id !== cover?.id);
  const floorplans = files.filter((f) => f.kind === "floorplan");

  /* ---- rules, good to know, favourites */
  const rules = (d.rules ?? []).filter((r) => r?.trim()).map((r) => optionLabel(tx, "rules", r));
  const extra: Fact[] = Object.entries(d.extra ?? {})
    .filter(([, v]) => isFilled(v))
    .map(([k, v]) => ({ key: `extra:${k}`, label: k, value: String(v) }));
  const picks: Pick[] = (d.favourites ?? [])
    .filter((f) => f?.name?.trim())
    .map((f, i) => ({
      no: i + 1,
      name: f.name.trim(),
      category: f.category,
      categoryLabel: optionLabel(tx, "favouriteCategories", f.category),
      note: clean(f.note),
    }));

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
  const nearestHealth = locationGroups.find((g) => g.key === "health")?.items.slice(0, 2) ?? [];

  /* ---- brand (the host) */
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

  /* ---- design and colours */
  const design = style.design ?? FALLBACK_DESIGN;
  const colors: ExposeModel["colors"] = designColors(design);

  const welcomeText = isFilled(expose.texts.welcome) ? expose.texts.welcome : null;
  const locationText = isFilled(expose.texts.location) ? expose.texts.location : null;
  const contactText = isFilled(expose.texts.contact) ? (expose.texts.contact as string).trim() : null;
  const checkinNotes = clean(d.checkin_notes);
  const checkoutNotes = clean(d.checkout_notes);

  /* ---- pages */
  const rhythm = design.pages?.rhythm ?? "dense";
  const photoUrls = [cover, ...galleryPhotos].filter((f): f is NonNullable<typeof f> => !!f).map((f) => f.url);
  const placeLine = hideAddress ? cityLine : addressLine;
  const title = d.title?.trim() || "";
  const pages: PageSpec[] = [{ kind: "cover" }];
  const statementText = welcomeText ? statementSentence(welcomeText, 170) : null;
  if (rhythm === "editorial" && statementText) pages.push({ kind: "statement", text: statementText });
  if (welcomeText) {
    const parts = paginate(welcomeText, design, photoUrls.length > 0);
    parts.forEach((text, i) => pages.push({ kind: "description", text, part: i, parts: parts.length }));
  }
  // an essentials page without a single entry would be an empty sheet
  if (wifi || stats.length > 0 || facts.length > 0) pages.push({ kind: "facts" });
  if (checkinNotes || checkoutNotes || checkinLine || checkoutLine) {
    const long = (checkinNotes?.length ?? 0) + (checkoutNotes?.length ?? 0) > ARRIVAL_CHARS;
    if (long && checkinNotes && checkoutNotes) pages.push({ kind: "arrival", part: "in" }, { kind: "arrival", part: "out" });
    else pages.push({ kind: "arrival", part: "both" });
  }
  if (rhythm === "paced" && statementText) pages.push({ kind: "statement", text: statementText });
  if (rules.length > 0 || extra.length > 0) {
    for (const part of splitFeatures(design, rules, extra)) pages.push({ kind: "features", ...part });
  }
  if (rhythm !== "dense" && photoUrls.length >= 3) {
    pages.push({ kind: "photo", url: photoUrls[1], caption: placeLine });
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
    if (locationText) {
      // a long neighbourhood guide continues on text-only pages instead of running off the page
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
  for (const range of splitPicks(picks)) pages.push({ kind: "picks", range });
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
    bookLabel: tx("misc.welcome_guide"),
    typeLabel: d.property_type ? optionLabel(tx, "propertyTypes", d.property_type) : null,
    addressLine,
    cityLine,
    hideAddress,
    facts,
    stats,
    wifi,
    checkinNotes,
    checkoutNotes,
    checkinLine,
    checkoutLine,
    coverUrl: cover?.url ?? null,
    photoUrls,
    rules,
    extra,
    picks,
    emergency: clean(d.emergency) ?? region.emergency_number,
    nearestHealth,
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
