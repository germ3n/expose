"use client";

import { useEffect, useState } from "react";
import type { DesignSpec, Expose, Profile } from "@/lib/types";
import { DEMO_BRAND, DEMO_LOCATION, DEMO_TEXT_LOCATION, DEMO_TEXT_WELCOME, sampleExpose } from "@/lib/demo/sample";
import { ExposeDocument } from "@/components/expose/ExposeDocument";

const LOGO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96"><rect width="96" height="96" rx="12" fill="#222"/><text x="112" y="62" font-family="Arial" font-size="44" font-weight="700" fill="#222">MAKLER</text></svg>',
  );
const LONG = (DEMO_TEXT_WELCOME + " ").repeat(9).trim();
const WORD = "Donaudampfschifffahrtsgesellschaftskapitänswohnung";
const photos = (n: number): Expose["files"] =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    kind: "photo" as const,
    url: ["/demo/house.svg", "/demo/room.svg", "/demo/kitchen.svg"][i % 3],
    position: i,
    is_cover: i === 0,
  }));
const plans = (n: number): Expose["files"] =>
  Array.from({ length: n }, (_, i) => ({ id: `f${i}`, kind: "floorplan" as const, url: "/demo/floorplan.svg", position: 100 + i, is_cover: false }));

type Fixture = { name: string; expose: Expose; brand: Partial<Profile> };
const brand = (over: Partial<Profile> = {}): Partial<Profile> => ({ ...DEMO_BRAND, ...over });

/** Content that stresses the layouts in different directions. Extend it when a new kind of defect shows up. */
const manyGuests = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `g${i}`,
    name: `Gast mit langem Namen Nummer ${i + 1}`,
    group: ["Familie", "Freunde", "Kollegen", "Nachbarn"][i % 4],
    plus_ones: i % 3 === 0 ? 1 : 0,
    rsvp: (["yes", "pending", "no"] as const)[i % 3],
    dietary: i % 5 === 0 ? "vegetarisch" : null,
    email: null,
    note: null,
    source: "manual" as const,
    updated_at: "",
  }));

/** Content that stresses the layouts in different directions. Extend it when a new kind of defect shows up. */
export const FIXTURES: Fixture[] = [
  { name: "default", expose: sampleExpose(), brand: brand() },
  {
    name: "minimal",
    expose: sampleExpose({
      data: { title: "Feier", event_type: "party", date: "2027-06-12", guests: 20 },
      texts: { welcome: null, location: null },
      files: [],
      location: null,
      cover_url: null,
      guest_list: [],
    }),
    brand: { company: "M", name: null, phone: null, email_public: null, website: null, address: null, imprint: null, logo_url: null, photo_url: null },
  },
  {
    name: "very-long",
    expose: sampleExpose({
      data: {
        title: "Außergewöhnlich große Sommerhochzeit mit Trauung im Garten, Empfang in der Scheune und Party bis zum Morgen",
        guests: 240,
        budget: 125000,
        vibe: "Ein langes, ausführlich beschriebenes Thema mit vielen Farben, Materialien und Wünschen für die Dekoration, das Licht und die Musik. ".repeat(3).trim(),
        key_dates: Array.from({ length: 20 }, (_, i) => ({ date: `2027-0${(i % 9) + 1}-1${i % 9}`, label: `Wichtiger Termin Nummer ${i + 1} mit längerer Beschreibung` })),
        vendors: Array.from({ length: 16 }, (_, i) => ({ category: "photo" as const, name: `Dienstleister ${i + 1}`, note: "Ein ausführlicher Wunsch mit vielen Details zum Stil und Ablauf", booked: i % 2 === 0 })),
        timeline: Array.from({ length: 40 }, (_, i) => ({ when: `${40 - i} Wochen vorher`, task: `Aufgabe Nummer ${i + 1} mit einer längeren Beschreibung dessen, was zu tun ist`, done: i < 5 })),
        schedule: Array.from({ length: 40 }, (_, i) => ({ time: `${10 + Math.floor(i / 3)}:${(i % 3) * 20 || "00"}`, item: `Programmpunkt Nummer ${i + 1} mit längerer Beschreibung`, who: "Verantwortliche Person" })),
        budget_split: Array.from({ length: 16 }, (_, i) => ({ category: `Budgetposten Nummer ${i + 1}`, percent: 6.25, note: "Eine längere Notiz zum Posten" })),
        inquiries: Array.from({ length: 8 }, (_, i) => ({ category: "catering", subject: `Anfrage Nummer ${i + 1} für unsere große Feier`, body: "Guten Tag,\n\n" + "wir planen eine große Feier und hätten gern ein Angebot. ".repeat(10) + "\n\nViele Grüße" })),
      },
      texts: { welcome: LONG, location: (DEMO_TEXT_LOCATION + " ").repeat(8).trim(), contact: "Bei Fragen zur Planung sind wir jederzeit für Sie da und helfen gern weiter. ".repeat(3).trim() },
      files: [...photos(20), ...plans(3)],
      guest_list: manyGuests(240),
    }),
    brand: brand({ company: "Hochzeits- und Eventplanung Müller, Schneider & Partner GmbH", name: "Dr. Maximilian-Alexander von Hohenstein-Wittgenstein", logo_url: LOGO }),
  },
  {
    name: "conference",
    expose: sampleExpose({
      data: { title: "Produkttag 2027", event_type: "conference", guests: 200, table_size: 10, vibe: "Klar, modern, Markenfarben" },
      files: [...photos(12), ...plans(2)],
      guest_list: manyGuests(60),
    }),
    brand: brand({ logo_url: LOGO }),
  },
  { name: "no-photos", expose: sampleExpose({ files: [], cover_url: null }), brand: brand() },
  {
    name: "compound-words",
    expose: sampleExpose({
      data: {
        title: `${WORD} am Grundstücksverkehrsgenehmigungszuständigkeitsamt`,
        venue_name: WORD.slice(0, 60),
        vendors: [{ category: "decor", name: WORD.slice(0, 60), note: WORD, booked: false }],
      },
      texts: { welcome: `${WORD} ${WORD} ${DEMO_TEXT_WELCOME}`, location: DEMO_TEXT_LOCATION },
    }),
    brand: brand({ company: "Veranstaltungsplanungsgesellschaft" }),
  },
  {
    name: "en-one-photo",
    expose: sampleExpose({
      language: "en",
      region: "GB",
      hide_address: true,
      data: { title: "Tom's 40th", event_type: "birthday", guests: 35, currency: "GBP", budget: 3000, inquiries: [], vendors: [] },
      texts: { welcome: "Welcome to the plans for Tom's 40th. " + "A relaxed evening with good food and music. ".repeat(3), location: "A pub with a garden close to the station." },
      files: photos(1),
      guest_list: [],
    }),
    brand: brand({ logo_url: LOGO }),
  },
  {
    name: "wedding-es",
    expose: sampleExpose({
      language: "es",
      region: "ES",
      data: { title: "Boda de Ana y Benito", event_type: "wedding", guests: 120, budget: 30000 },
      texts: { welcome: (DEMO_TEXT_WELCOME + " ").repeat(3).trim(), location: null },
      files: photos(6),
      location: DEMO_LOCATION,
    }),
    brand: brand({ company: "BODAS DEL MAR ORGANIZACIÓN DE EVENTOS", logo_url: LOGO }),
  },
];

export type Issue = { type: string; page: string; block?: string; detail: string };

const PICTURES = new Set(["photo", "gallery", "map", "plan", "mark", "person"]);
const rgb = (c: string): [number, number, number, number] => {
  const m = c.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [0, 0, 0, 1];
  // getComputedStyle gives "rgb(45, 52, 65)" or, for mixed colours, "color(srgb 0.71 0.72 0.74 / 0.9)"
  const k = c.startsWith("color(") ? 255 : 1;
  return [m[0] * k, m[1] * k, m[2] * k, m[3] ?? 1];
};
const lum = ([r, g, b]: number[]) => {
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a: number[], b: number[]) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * The colour behind an element: the nearest opaque background, or null when that cannot be told from the DOM
 * (a picture, gradient, translucent panel or an absolutely placed layer lies behind the text).
 */
function backdrop(el: Element, page: Element, layers: { el: Element; rect: DOMRect }[]): number[] | null {
  const r = el.getBoundingClientRect();
  for (let n: Element | null = el; n; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.backgroundImage !== "none") return null;
    const bg = rgb(cs.backgroundColor);
    if (bg[3] > 0.05 && bg[3] <= 0.95) return null;
    if (bg[3] > 0.95) {
      const owner = n;
      const covered = layers.some((l) => owner.contains(l.el) && l.el !== owner && !l.el.contains(el) && !el.contains(l.el) && hit(r, l.rect));
      return covered ? null : bg;
    }
    if (n === page) break;
  }
  return null;
}

function measure(): Issue[] {
  const issues: Issue[] = [];
  const pages = Array.from(document.querySelectorAll<HTMLElement>(".x2-page"));
  if (pages.length === 0) issues.push({ type: "no-pages", page: "-", detail: "nothing rendered" });
  for (const page of pages) {
    const pid = page.dataset.pid ?? "?";
    const P = page.getBoundingClientRect();
    const mm = P.width / 210;
    const add = (type: string, detail: string, block?: string) => issues.push({ type, page: pid, block, detail });
    const blocks = Array.from(page.querySelectorAll<HTMLElement>("[data-b]"));
    const foot = page.querySelector<HTMLElement>(".x2-foot");
    const head = page.querySelector<HTMLElement>(".x2-head");
    const footR = foot && getComputedStyle(foot).display !== "none" ? foot.getBoundingClientRect() : null;
    const headR = head && getComputedStyle(head).display !== "none" ? head.getBoundingClientRect() : null;
    const overlay = page.dataset.compose === "overlay";

    // the page itself must be one A4 sheet
    if (Math.abs(P.height / mm - 297) > 1) add("page-size", `${(P.height / mm).toFixed(1)}mm high`);
    if (page.scrollHeight > page.clientHeight + 2) add("page-overflow", `${((page.scrollHeight - page.clientHeight) / mm).toFixed(1)}mm more content than page`);

    for (const b of blocks) {
      const key = b.dataset.b!;
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const out = Math.max(P.left - r.left, r.right - P.right, P.top - r.top, r.bottom - P.bottom) / mm;
      if (out > 0.6) add("outside-page", `${out.toFixed(1)}mm`, key);
      if (PICTURES.has(key)) continue;
      if (footR && !overlay && r.bottom > footR.top + 0.5 * mm && r.top < footR.bottom && r.right > footR.left && r.left < footR.right)
        add("into-footer", `${((r.bottom - footR.top) / mm).toFixed(1)}mm`, key);
      if (headR && r.top < headR.bottom - 0.5 * mm && r.bottom > headR.top && r.right > headR.left && r.left < headR.right)
        add("into-header", `${((headR.bottom - r.top) / mm).toFixed(1)}mm`, key);
    }

    // text blocks on top of each other
    const texts = blocks.filter((b) => !PICTURES.has(b.dataset.b!) && b.getBoundingClientRect().height > 0);
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const [a, b] = [texts[i], texts[j]];
        if (a.contains(b) || b.contains(a)) continue;
        const [ra, rb] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
        const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (w > 1.2 * mm && h > 1.2 * mm) add("overlap", `${a.dataset.b} x ${b.dataset.b}: ${(w / mm).toFixed(1)}x${(h / mm).toFixed(1)}mm`, a.dataset.b);
      }
    }

    // clipped and overflowing content, unreadable or tiny text
    const seenContrast = new Set<string>();
    // pictures and absolutely placed coloured layers: text across them has no single background colour
    const layers = Array.from(page.querySelectorAll<HTMLElement>("*"))
      .filter((n) => {
        const c = getComputedStyle(n);
        if (c.display === "none") return false;
        if (n instanceof HTMLImageElement || n instanceof SVGElement || c.backgroundImage !== "none") return true;
        return (c.position === "absolute" || c.position === "fixed") && rgb(c.backgroundColor)[3] > 0.05;
      })
      .map((n) => ({ el: n as Element, rect: n.getBoundingClientRect() }));
    for (const el of Array.from(page.querySelectorAll<HTMLElement>("*"))) {
      if (el.closest(".xp-watermark, svg, .x2-map, [data-b='map']")) continue;
      const cs = getComputedStyle(el);
      // not rendered at all (also when an ancestor is hidden, e.g. a design without running foot)
      if (cs.display === "none" || cs.visibility === "hidden" || el.getClientRects().length === 0) continue;
      const blockKey = el.closest<HTMLElement>("[data-b]")?.dataset.b;
      const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0);
      const clipsY = cs.overflowY !== "visible";
      const clipsX = cs.overflowX !== "visible";
      if (clipsY && el.scrollHeight > el.clientHeight + 2 && el !== page && !el.matches("img")) {
        add("clipped-y", `${el.className || el.tagName}: ${((el.scrollHeight - el.clientHeight) / mm).toFixed(1)}mm hidden`, blockKey);
      }
      if (hasText) {
        const ellipsis = cs.textOverflow === "ellipsis";
        if (el.scrollWidth > el.clientWidth + 2 && !(clipsX && ellipsis)) {
          add(clipsX ? "clipped-x" : "text-wider-than-box", `${el.className || el.tagName}: ${((el.scrollWidth - el.clientWidth) / mm).toFixed(1)}mm "${(el.textContent ?? "").trim().slice(0, 30)}"`, blockKey);
        }
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > P.right + 0.6 * mm || r.left < P.left - 0.6 * mm)) add("text-outside-page", `"${(el.textContent ?? "").trim().slice(0, 30)}"`, blockKey);
        const pt = (parseFloat(cs.fontSize) / mm) / 0.3528;
        if (pt < 6.4) add("tiny-text", `${pt.toFixed(1)}pt "${(el.textContent ?? "").trim().slice(0, 24)}"`, blockKey);
        const bg = backdrop(el, page, layers);
        if (bg) {
          const fg = rgb(cs.color);
          const c = ratio(fg, bg);
          const large = pt >= 14 || (pt >= 11 && Number(cs.fontWeight) >= 600);
          const need = large ? 2.6 : 3.6;
          const sig = `${blockKey}|${cs.color}|${bg.join(",")}`;
          if (c < need && fg[3] > 0.5 && !seenContrast.has(sig)) {
            seenContrast.add(sig);
            add("low-contrast", `${c.toFixed(2)}:1 (${pt.toFixed(0)}pt) "${(el.textContent ?? "").trim().slice(0, 24)}"`, blockKey);
          }
        }
      }
      if (el instanceof HTMLImageElement && el.complete && el.naturalWidth === 0) add("broken-image", el.src.slice(0, 60), blockKey);
    }

    // a page that is mostly empty
    // (statement and budget pages are short by nature)
    if (!/^(cover|photo|opener|statement|budget)/.test(pid)) {
      const used = blocks.filter((b) => !blocks.some((o) => o !== b && o.contains(b))).reduce((s, b) => s + b.getBoundingClientRect().width * b.getBoundingClientRect().height, 0);
      if (used / (P.width * P.height) < 0.06) add("nearly-empty-page", `${((used / (P.width * P.height)) * 100).toFixed(0)}% used`);
    }
  }
  return issues;
}

/**
 * Renders one brochure at a time, on demand of the driving script:
 *   await window.__qa.run(design, fixtureIndex) -> { pages, issues }
 */
export function Harness() {
  const [job, setJob] = useState<{ design: DesignSpec; fixture: number; n: number } | null>(null);

  useEffect(() => {
    let n = 0;
    let done: ((v: { pages: number; issues: Issue[] }) => void) | null = null;
    const w = window as unknown as Record<string, unknown>;
    w.__qa = {
      fixtures: FIXTURES.map((f) => f.name),
      run: (design: DesignSpec, fixture: number) =>
        new Promise((resolve) => {
          done = resolve;
          setJob({ design, fixture, n: ++n });
        }),
      settle: async () => {
        await document.fonts.ready;
        await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : new Promise((r) => (img.onload = img.onerror = r)))));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        done?.({ pages: document.querySelectorAll(".x2-page").length, issues: measure() });
        done = null;
      },
    };
    document.body.dataset.ready = "1";
  }, []);

  useEffect(() => {
    if (job) void (window as unknown as { __qa: { settle: () => Promise<void> } }).__qa.settle();
  }, [job]);

  if (!job) return null;
  const f = FIXTURES[job.fixture % FIXTURES.length];
  const expose: Expose = { ...f.expose, style: { ...f.expose.style, design: job.design } };
  return <ExposeDocument key={job.n} expose={expose} brand={f.brand} watermark={false} mode="print" />;
}
