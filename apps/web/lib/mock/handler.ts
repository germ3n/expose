import type {
  BillingPlan,
  Expose,
  ExposeData,
  ExposeFile,
  ExposePatch,
  Invoice,
  Locale,
  PlanName,
  PreviewResponse,
  Profile,
  RegionCode,
  User,
} from "../types";
import { computeMissing, isFilled } from "../expose/fields";
import { REGION_CONFIGS } from "../demo/regions";
import { DEMO_LOCATION } from "../demo/sample";
import { buildMockPdf } from "./pdf";
import {
  DEMO_EMAIL,
  defaultProfile,
  emptyExpose,
  getStore,
  newId,
  type MockExposeRecord,
  type MockJob,
  type MockUser,
} from "./store";

/* ------------------------------------------------------------------ helpers */

const mockAffiliate = new Map<string, string>();

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function fail(status: number, code: string, fields?: Record<string, string>): Response {
  return json({ error: { code, message: `mock: ${code}`, ...(fields ? { fields } : {}) } }, status);
}

const noContent = () => new Response(null, { status: 204 });

function parseCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

function sessionCookie(value: string | null): string {
  if (value === null) return "session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0";
  return `session=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
}

function currentUser(req: Request): MockUser | null {
  const id = parseCookie(req, "session");
  return id ? (getStore().users.get(id) ?? null) : null;
}

function publicUser(u: MockUser): User {
  const { password: _password, ...rest } = u;
  void _password;
  return rest;
}

function localeFromReferer(req: Request): Locale {
  const m = /\/(de|en|es)(\/|$|\?)/.exec(req.headers.get("referer") ?? "");
  return (m?.[1] as Locale) ?? "de";
}

async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}


/** Flatten an object into dotted keys of leaf values (arrays and `extra` count as one leaf). */
function flatten(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) return prefix ? [prefix] : [];
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (k === "extra" || v === null || typeof v !== "object" || Array.isArray(v)) out.push(key);
    else out.push(...flatten(v, key));
  }
  return out;
}

function getPath(obj: unknown, path: string): unknown {
  let cur = obj;
  for (const p of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

/** Merge where null removes the key. */
function mergeNullDeletes(target: unknown, patch: unknown): unknown {
  if (patch === null) return undefined;
  if (typeof patch !== "object" || Array.isArray(patch)) return patch;
  const base: Record<string, unknown> =
    target && typeof target === "object" && !Array.isArray(target) ? { ...(target as object) } : {};
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
    const merged = mergeNullDeletes(base[k], v);
    if (merged === undefined) delete base[k];
    else base[k] = merged;
  }
  return base;
}

function recompute(e: Expose) {
  const required = REGION_CONFIGS[e.region].required_fields;
  e.missing_required = computeMissing(e.data, required);
  e.title = e.data.title ?? null;
  e.files.sort((a, b) => a.position - b.position);
  e.cover_url = e.files.find((f) => f.is_cover)?.url ?? e.files.find((f) => f.kind === "photo")?.url ?? null;
  e.locked = e.status === "downloaded";
  e.can_download = e.status === "purchased" || e.status === "downloaded";
  e.updated_at = new Date().toISOString();
}

function summary(e: Expose) {
  return {
    id: e.id,
    title: e.title,
    status: e.status,
    language: e.language,
    region: e.region,
    cover_url: e.cover_url,
    created_at: e.created_at,
    updated_at: e.updated_at,
    locked: e.locked,
    property_type: e.data.property_type ?? null,
    marketing_type: e.data.marketing_type ?? null,
    city: e.data.address?.city ?? null,
    price: e.data.price ?? null,
    area_living: e.data.area_living ?? null,
    rooms: e.data.rooms ?? null,
    design: e.style.design ?? null,
  };
}

function ownExpose(req: Request, id: string): { rec: MockExposeRecord; user: MockUser } | Response {
  const user = currentUser(req);
  if (!user) return fail(401, "unauthenticated");
  const rec = getStore().exposes.get(id);
  if (!rec || rec.ownerId !== user.id) return fail(404, "expose_not_found");
  return { rec, user };
}

const isResponse = (v: unknown): v is Response => v instanceof Response;

/* ------------------------------------------------------------------ jobs */

function createJob(job: Omit<MockJob, "id" | "createdAt" | "applied">): MockJob {
  const full: MockJob = { ...job, id: newId(), createdAt: Date.now(), applied: false };
  getStore().jobs.set(full.id, full);
  return full;
}

const PDF_RESULT: ExposeData = {
  title: "Helle 3-Zimmer-Wohnung mit Balkon",
  property_type: "apartment",
  marketing_type: "sale",
  price: 465000,
  area_living: 88,
  rooms: 3,
  bedrooms: 2,
  bathrooms: 1,
  floor: 2,
  heating: "gas",
  features: ["balcony", "elevator", "cellar"],
  address: { street: "Lindenallee", number: "7", zip: "80331", city: "München", country: "Deutschland" },
  energy: { certificate_type: "demand", value: 92, carrier: "gas" },
  available_from: "2026-12-01",
};

function applyJob(job: MockJob) {
  if (job.applied) return;
  job.applied = true;
  const rec = getStore().exposes.get(job.exposeId);
  if (!rec) return;
  const e = rec.expose;
  if (job.kind === "pdf" || job.kind === "web") {
    for (const key of flatten(PDF_RESULT)) {
      const already = e.field_sources[key] === "manual" && isFilled(getPath(e.data, key));
      if (already) continue;
      const value = getPath(PDF_RESULT, key);
      e.data = mergeNullDeletes(e.data, nest(key, value)) as ExposeData;
      e.field_sources[key] = job.kind;
    }
  } else if (job.kind === "location") {
    e.location = {
      ...DEMO_LOCATION,
      categories: DEMO_LOCATION.categories.map((c) => ({ ...c, items: c.items.map((i, n) => ({ ...i, id: `demo-${c.key}-${n}` })) })),
    };
  } else if (job.kind === "text" && job.textKind) {
    e.texts[job.textKind] = generateText(e, job.textKind);
    e.field_sources[`texts.${job.textKind}`] = "ai";
  }
  recompute(e);
}

function nest(path: string, value: unknown): unknown {
  return path
    .split(".")
    .reverse()
    .reduce<unknown>((acc, part) => ({ [part]: acc }), value);
}

function generateText(e: Expose, kind: "object" | "location" | "contact"): string {
  const d = e.data;
  const city = d.address?.city ?? "";
  const rooms = d.rooms ?? "";
  const area = d.area_living ?? "";
  const variant = Math.floor(Date.now() / 1000) % 2 === 0;
  const lang = e.language;
  if (kind === "contact") {
    if (lang === "en") return "I look forward to your enquiry and will gladly arrange a viewing with you.";
    if (lang === "es") return "Espero su consulta y con gusto concertaré una visita con usted.";
    return "Ich freue mich auf Ihre Anfrage und vereinbare gern einen Besichtigungstermin mit Ihnen.";
  }
  if (kind === "object") {
    if (lang === "en")
      return `This bright ${rooms}-room property of ${area} sqm in ${city} impresses with a well-planned layout and high-quality fittings. ${variant ? "Large windows flood the living areas with daylight." : "The open living and dining area is the heart of the home."}\n\nA modern kitchen and a sunny balcony make this a place where you feel at home immediately.`;
    if (lang === "es")
      return `Esta luminosa vivienda de ${rooms} habitaciones y ${area} m² en ${city} destaca por su distribución bien pensada y sus acabados de calidad. ${variant ? "Los grandes ventanales llenan de luz las estancias." : "El salón-comedor abierto es el corazón de la casa."}\n\nUna cocina moderna y un balcón soleado hacen de ella un hogar en el que sentirse bien desde el primer momento.`;
    return `Diese helle ${rooms}-Zimmer-Immobilie mit ${area} m² in ${city} überzeugt durch einen durchdachten Grundriss und hochwertige Ausstattung. ${variant ? "Große Fensterflächen sorgen für viel Tageslicht." : "Der offene Wohn- und Essbereich bildet das Herzstück der Wohnung."}\n\nEine moderne Küche und ein sonniger Balkon machen das Objekt zu einem Zuhause, in dem man sich sofort wohlfühlt.`;
  }
  if (lang === "en")
    return `The property is located in a quiet side street in ${city}. Shops, cafés and public transport are only a few minutes away on foot, and the nearby park invites you to relax outdoors.`;
  if (lang === "es")
    return `El inmueble se encuentra en una calle tranquila de ${city}. Comercios, cafés y transporte público están a pocos minutos a pie, y el parque cercano invita a disfrutar del aire libre.`;
  return `Das Objekt liegt in einer ruhigen Seitenstraße in ${city}. Einkaufsmöglichkeiten, Cafés und der öffentliche Nahverkehr sind in wenigen Gehminuten erreichbar, der nahe Park lädt zur Erholung im Grünen ein.`;
}

/* ------------------------------------------------------------------ plans */

const PLANS: BillingPlan[] = (["starter", "pro", "ultra"] as PlanName[]).map((name) => ({
  name,
  prices: { month: { amount: null, currency: "EUR" }, year: { amount: null, currency: "EUR" } },
  monthly_quota: null,
}));

/* ------------------------------------------------------------------ router */

type Ctx = { req: Request; segs: string[]; url: URL };

export async function handleMock(req: Request, segs: string[]): Promise<Response> {
  const url = new URL(req.url);
  const method = req.method.toUpperCase();
  const ctx: Ctx = { req, segs, url };
  const route = `${method} /${segs.join("/")}`;
  const store = getStore();

  // ---------- uploaded files
  if (method === "GET" && segs[0] === "mock-files" && segs[1]) {
    const f = store.uploads.get(segs[1]);
    if (!f) return fail(404, "not_found");
    return new Response(f.bytes.slice().buffer as ArrayBuffer, { headers: { "Content-Type": f.type, "Cache-Control": "private, max-age=60" } });
  }
  if (method === "GET" && segs[0] === "billing" && segs[1] === "invoices" && segs[3] === "pdf") {
    return pdfResponse(buildMockPdf(["exposé-ai.app invoice (mock)", "Net 30.00 EUR, VAT 19% 5.70 EUR, Gross 35.70 EUR"]));
  }

  if (route === "GET /health") return json({ status: "ok" });
  const region = /^GET \/regions\/(DE|ES|GB|US|AU)$/.exec(route);
  if (region) return json(REGION_CONFIGS[region[1] as RegionCode]);

  // ---------- auth
  if (route === "POST /auth/register") {
    const b = await body<{ email?: string; password?: string; locale?: Locale; region?: RegionCode }>(req);
    const fields: Record<string, string> = {};
    if (!b.email || !/^\S+@\S+\.\S+$/.test(b.email)) fields.email = "invalid_email";
    if (!b.password || b.password.length < 8) fields.password = "password_too_short";
    if (Object.keys(fields).length) return fail(422, "validation_error", fields);
    const email = b.email!.toLowerCase();
    if ([...store.users.values()].some((u) => u.email === email)) return fail(409, "email_taken", { email: "email_taken" });
    const user: MockUser = {
      id: newId(),
      email,
      password: b.password!,
      locale: b.locale ?? "de",
      region: b.region ?? "DE",
      has_password: true,
      email_verified: false,
      plan: null,
      free_exposes_remaining: 1,
    };
    store.users.set(user.id, user);
    store.profiles.set(user.id, defaultProfile(user.locale, user.region));
    return json(publicUser(user), 201, { "Set-Cookie": sessionCookie(user.id) });
  }
  if (route === "POST /auth/login") {
    const b = await body<{ email?: string; password?: string }>(req);
    const user = [...store.users.values()].find((u) => u.email === (b.email ?? "").toLowerCase());
    if (!user || user.password !== b.password) return fail(401, "invalid_credentials");
    return json(publicUser(user), 200, { "Set-Cookie": sessionCookie(user.id) });
  }
  if (route === "POST /auth/logout") {
    return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie(null) } });
  }
  if (route === "GET /auth/me") {
    const u = currentUser(req);
    return u ? json(publicUser(u)) : fail(401, "unauthenticated");
  }
  if (route === "GET /auth/google/start") {
    const demo = [...store.users.values()].find((u) => u.email === DEMO_EMAIL)!;
    const next = url.searchParams.get("next") || `/${localeFromReferer(req)}/wizard/new`;
    return new Response(null, {
      status: 302,
      headers: { Location: next.startsWith("/") ? next : "/", "Set-Cookie": sessionCookie(demo.id) },
    });
  }
  if (route === "GET /account/export") {
    const u = currentUser(req);
    return json({ exported_at: new Date().toISOString(), account: u ?? null, exposes: [] });
  }
  if (route === "GET /design/palettes") {
    // mock mode has no generator: two palettes to click through the first step
    return json({
      own: null,
      palettes: [
        { name: "Chalk & Bronze", night: false, palette: { ink: "#1F2328", paper: "#FAF8F4", panel: "#EFEBE4", accent: "#8B6B4A", dark: "#2B2F36" } },
        { name: "Slate Blue", night: false, palette: { ink: "#1C2430", paper: "#FFFFFF", panel: "#EDF0F4", accent: "#2F5D8A", dark: "#1F3550" } },
      ],
    });
  }
  if (route === "DELETE /account") {
    const u = currentUser(req);
    if (u) store.users.delete(u.id);
    return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie(null) } });
  }
  if (route === "POST /auth/verify-email") {
    const b = await body<{ token?: string }>(req);
    const target = store.users.get(b.token ?? "");
    if (!target) return fail(400, "invalid_verification_token");
    target.email_verified = true;
    return noContent();
  }
  if (route === "POST /auth/resend-verification") return currentUser(req) ? noContent() : fail(401, "unauthenticated");
  if (route === "POST /auth/forgot-password" || route === "POST /auth/reset-password") return noContent();
  if (route === "POST /support") {
    const b = await body<{ email?: string; message?: string }>(req);
    if (!b.email || !/^\S+@\S+\.\S+$/.test(b.email)) return fail(422, "validation_error", { email: "invalid_email" });
    if (!b.message || b.message.trim().length < 10) return fail(422, "validation_error", { message: "too_short" });
    return noContent();
  }

  // ---------- everything below needs a session
  const user = currentUser(req);
  if (!user) return fail(401, "unauthenticated");

  // ---------- affiliate (the mock keeps the code in memory and has no referred accounts)
  if (route === "GET /affiliate" || route === "POST /affiliate") {
    if (method === "POST" && !mockAffiliate.has(user.id)) mockAffiliate.set(user.id, newId().replace(/-/g, "").slice(0, 8).toUpperCase());
    const code = mockAffiliate.get(user.id) ?? null;
    return json({ code, link: code ? `/?ref=${code}` : null, signups: 0, customers: 0, reward_inviter: 0, reward_invitee: 0, reward_after: "signup", reward_cap: 0, rewarded_signups: 0 });
  }

  // ---------- profile
  if (route === "GET /profile") return json(store.profiles.get(user.id) ?? defaultProfile(user.locale, user.region));
  if (route === "PATCH /profile") {
    const patch = await body<Partial<Profile>>(req);
    const merged = { ...(store.profiles.get(user.id) ?? defaultProfile(user.locale, user.region)), ...patch } as Profile;
    store.profiles.set(user.id, merged);
    user.locale = merged.locale;
    user.region = merged.region;
    return json(merged);
  }
  const prof = /^POST \/profile\/(logo|photo)$/.exec(route);
  if (prof) {
    const url2 = await storeUpload(req);
    if (isResponse(url2)) return url2;
    const p = store.profiles.get(user.id) ?? defaultProfile(user.locale, user.region);
    if (prof[1] === "logo") p.logo_url = url2.url;
    else p.photo_url = url2.url;
    store.profiles.set(user.id, p);
    return json(p);
  }

  // ---------- exposes
  if (route === "GET /exposes") {
    const list = [...store.exposes.values()]
      .filter((r) => r.ownerId === user.id)
      .map((r) => summary(r.expose))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return json(list);
  }
  if (route === "POST /exposes") {
    const b = await body<{ language?: Locale }>(req);
    const profile = store.profiles.get(user.id) ?? defaultProfile(user.locale, user.region);
    const e = emptyExpose(profile, b.language ?? user.locale);
    store.exposes.set(e.id, { ownerId: user.id, expose: e });
    return json(e, 201);
  }

  const m = /^(GET|PATCH|DELETE|POST) \/exposes\/([^/]+)(?:\/(.*))?$/.exec(route);
  if (m) return handleExpose(ctx, m[1], m[2], m[3] ?? "");

  // ---------- jobs
  const jobM = /^GET \/jobs\/([^/]+)$/.exec(route);
  if (jobM) {
    const job = store.jobs.get(jobM[1]);
    if (!job) return fail(404, "not_found");
    const done = Date.now() - job.createdAt >= job.durationMs;
    if (done) applyJob(job);
    return json({ status: done ? "done" : Date.now() - job.createdAt > 300 ? "running" : "pending" });
  }

  // ---------- billing
  if (route === "GET /billing/plans") return json(PLANS);
  if (route === "POST /billing/subscribe") {
    const b = await body<{ plan: PlanName; interval: "month" | "year" }>(req);
    user.plan = {
      name: b.plan,
      interval: b.interval,
      status: "active",
      current_period_end: new Date(Date.now() + 30 * 86400_000).toISOString(),
      quota_total: b.plan === "starter" ? 5 : b.plan === "pro" ? 15 : 40,
      quota_used: 0,
    };
    return json({ url: `/${localeFromReferer(req)}/account/billing?checkout=success` });
  }
  if (route === "POST /billing/change-plan") {
    const b = await body<{ plan: PlanName; interval: "month" | "year" }>(req);
    if (!user.plan) return fail(409, "no_active_subscription");
    if (user.plan.name === b.plan && user.plan.interval === b.interval && !user.plan.pending) return fail(409, "already_on_plan");
    const order = ["starter", "pro", "ultra"];
    if (user.plan.name === b.plan && user.plan.interval === b.interval) {
      user.plan = { ...user.plan, pending: null };
    } else if (order.indexOf(b.plan) > order.indexOf(user.plan.name)) {
      user.plan = {
        ...user.plan,
        name: b.plan,
        interval: b.interval,
        quota_total: b.plan === "starter" ? 5 : b.plan === "pro" ? 15 : 40,
        quota_used: 0,
        current_period_end: new Date(Date.now() + (b.interval === "year" ? 365 : 30) * 86400_000).toISOString(),
        pending: null,
      };
    } else {
      user.plan = { ...user.plan, pending: { name: b.plan, interval: b.interval } };
    }
    return json(user.plan);
  }
  if (route === "POST /billing/cancel" || route === "POST /billing/resume") {
    if (!user.plan) return fail(409, "no_active_subscription");
    const cancel = route.endsWith("cancel");
    user.plan = { ...user.plan, cancel_at_period_end: cancel, pending: cancel ? null : user.plan.pending };
    return json(user.plan);
  }
  if (route === "POST /billing/portal") return json({ url: `/${localeFromReferer(req)}/account/billing` });
  if (route === "GET /billing/invoices") return json(store.invoices.get(user.id) ?? []);

  return fail(404, "not_found");
}

function pdfResponse(bytes: Uint8Array, filename = "expose.pdf"): Response {
  return new Response(bytes.slice().buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

async function storeUpload(req: Request): Promise<{ url: string; kind: string | null; type: string } | Response> {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "invalid_request");
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail(422, "validation_error", { file: "required" });
  if (file.size > 25 * 1024 * 1024) return fail(413, "file_too_large");
  const id = newId();
  getStore().uploads.set(id, { bytes: new Uint8Array(await file.arrayBuffer()), type: file.type || "application/octet-stream" });
  return { url: `/api/mock-files/${id}`, kind: (form.get("kind") as string) ?? null, type: file.type };
}

async function handleExpose(ctx: Ctx, method: string, id: string, rest: string): Promise<Response> {
  const { req, url } = ctx;
  const own = ownExpose(req, id);
  if (isResponse(own)) return own;
  const { rec, user } = own;
  const e = rec.expose;
  const store = getStore();

  const mutating = () => (e.locked ? fail(409, "expose_locked") : null);

  if (rest === "") {
    if (method === "GET") return json(e);
    if (method === "DELETE") {
      if (e.status !== "draft") return fail(409, "expose_locked");
      store.exposes.delete(id);
      return noContent();
    }
    if (method === "PATCH") {
      const locked = mutating();
      if (locked) return locked;
      const patch = await body<ExposePatch>(req);
      if (patch.data) {
        for (const key of flatten(patch.data)) {
          e.field_sources[key] = "manual";
          if (getPath(patch.data, key) === null) delete e.field_sources[key];
        }
        e.data = (mergeNullDeletes(e.data, patch.data) as ExposeData) ?? {};
      }
      if (patch.style) e.style = { ...e.style, ...patch.style, palette: { ...e.style.palette, ...(patch.style.palette ?? {}) } };
      if (patch.texts) e.texts = { ...e.texts, ...patch.texts };
      if (typeof patch.hide_address === "boolean") e.hide_address = patch.hide_address;
      if (patch.language) e.language = patch.language;
      recompute(e);
      return json(e);
    }
  }

  if (method === "POST" && rest === "duplicate") {
    const copy: Expose = structuredClone(e);
    copy.id = newId();
    copy.status = "draft";
    copy.locked = false;
    copy.can_download = false;
    copy.location_analyses_left = Math.min(2, e.location_analyses_left);
    recompute(copy);
    store.exposes.set(copy.id, { ownerId: user.id, expose: copy });
    return json(copy, 201);
  }

  if (method === "POST" && rest === "source-pdf") {
    const locked = mutating();
    if (locked) return locked;
    const up = await storeUpload(req);
    if (isResponse(up)) return up;
    if (!/pdf/i.test(up.type)) return fail(415, "unsupported_file_type");
    const job = createJob({ kind: "pdf", exposeId: id, durationMs: 2200 });
    return json({ job_id: job.id }, 202);
  }

  if (method === "POST" && rest === "import-url") {
    const locked = mutating();
    if (locked) return locked;
    const b = await body<{ url?: string }>(req);
    if (!b.url || !/^https?:\/\/[^\s/]+\.[^\s/]+/.test(b.url)) return fail(422, "import_url_invalid", { url: "invalid" });
    const job = createJob({ kind: "web", exposeId: id, durationMs: 2600 });
    return json({ job_id: job.id });
  }

  if (method === "POST" && rest === "location/items") {
    const locked = mutating();
    if (locked) return locked;
    const b = await body<{ category?: string; name?: string; distance_m?: number }>(req);
    if (!e.location) return fail(409, "location_not_analyzed");
    if (!b.name || typeof b.distance_m !== "number") return fail(422, "validation_error", { name: "required" });
    e.location = structuredClone(e.location);
    const item = { id: `custom-${Date.now()}`, name: b.name, distance_m: b.distance_m, lat: null, lng: null, custom: true };
    const cat = e.location.categories.find((c) => c.key === b.category);
    if (cat) cat.items.push(item);
    else e.location.categories.push({ key: b.category as never, items: [item] });
    e.location.categories.forEach((c) => c.items.sort((x, y) => x.distance_m - y.distance_m));
    return json(item, 201);
  }

  const del = rest.match(/^location\/items\/(.+)$/);
  if (method === "DELETE" && del) {
    const locked = mutating();
    if (locked) return locked;
    if (!e.location) return fail(404, "location_item_not_found");
    e.location = structuredClone(e.location);
    e.location.categories.forEach((c) => (c.items = c.items.filter((i) => i.id !== del[1])));
    return new Response(null, { status: 204 });
  }

  if (method === "POST" && rest === "location/analyze") {
    const locked = mutating();
    if (locked) return locked;
    if (e.location_analyses_left <= 0) return fail(429, "location_limit_reached");
    if (!e.data.address?.city && !e.data.address?.street) return fail(422, "validation_error", { address: "required" });
    e.location_analyses_left -= 1;
    const job = createJob({ kind: "location", exposeId: id, durationMs: 1800 });
    return json({ job_id: job.id }, 202);
  }

  if (method === "POST" && rest === "texts/generate") {
    const locked = mutating();
    if (locked) return locked;
    const b = await body<{ kind?: "object" | "location" | "contact"; force?: boolean }>(req);
    if (b.kind && !b.force && e.texts[b.kind] && e.field_sources[`texts.${b.kind}`] !== "ai") return fail(409, "text_manually_edited");
    if (b.kind !== "object" && b.kind !== "location" && b.kind !== "contact") return fail(422, "validation_error", { kind: "invalid" });
    const job = createJob({ kind: "text", exposeId: id, textKind: b.kind, durationMs: 1600 });
    return json({ job_id: job.id }, 202);
  }

  if (rest === "files") {
    const locked = mutating();
    if (locked) return locked;
    if (method === "POST") {
      const up = await storeUpload(req);
      if (isResponse(up)) return up;
      if (!/^image\//.test(up.type)) return fail(415, "unsupported_file_type");
      const kind = up.kind === "floorplan" ? "floorplan" : "photo";
      const file: ExposeFile = {
        id: newId(),
        kind,
        url: up.url,
        position: Math.max(-1, ...e.files.map((f) => f.position)) + 1,
        is_cover: kind === "photo" && !e.files.some((f) => f.is_cover),
      };
      e.files.push(file);
      recompute(e);
      return json(file, 201);
    }
    if (method === "PATCH") {
      const b = await body<{ order?: string[]; cover_id?: string | null }>(req);
      (b.order ?? []).forEach((fid, i) => {
        const f = e.files.find((x) => x.id === fid);
        if (f) f.position = i;
      });
      if (b.cover_id !== undefined) e.files.forEach((f) => (f.is_cover = f.id === b.cover_id));
      recompute(e);
      return json(e.files);
    }
  }
  const fileDel = /^files\/([^/]+)$/.exec(rest);
  if (method === "DELETE" && fileDel) {
    const locked = mutating();
    if (locked) return locked;
    const removed = e.files.find((f) => f.id === fileDel[1]);
    e.files = e.files.filter((f) => f.id !== fileDel[1]);
    if (removed?.is_cover) {
      const next = e.files.find((f) => f.kind === "photo");
      if (next) next.is_cover = true;
    }
    recompute(e);
    return noContent();
  }

  if (method === "GET" && rest === "preview") {
    const token = url.searchParams.get("token");
    const profile = store.profiles.get(user.id) ?? null;
    const paid = !!token && e.status !== "draft";
    const res: PreviewResponse = { expose: e, watermark: !paid, brand: profile };
    return json(res);
  }

  if (method === "POST" && rest === "design/options") {
    return json([]);
  }
  if (method === "POST" && rest === "design/select") {
    return json(e.style);
  }
  if (method === "POST" && rest === "design") {
    // mock mode has no generator: keep the current style
    return json(e.style);
  }

  if (method === "POST" && rest === "checkout") {
    if (e.status !== "draft") return fail(409, "already_purchased");
    const missing = e.missing_required;
    if (missing.length) return fail(422, "missing_required_fields");
    const loc = localeFromReferer(req);
    if (user.plan && user.plan.quota_used < user.plan.quota_total) {
      user.plan.quota_used += 1;
      e.status = "purchased";
      recompute(e);
      return json({ url: null, paid_with_plan: true });
    }
    if ((user.free_exposes_remaining ?? 0) > 0) {
      user.free_exposes_remaining = 0;
      e.status = "purchased";
      recompute(e);
      return json({ url: null, paid_with_plan: false, free: true });
    }
    e.status = "purchased";
    recompute(e);
    const invoices = store.invoices.get(user.id) ?? [];
    const inv: Invoice = {
      id: newId(),
      number: `RE-2026-${String(invoices.length + 1).padStart(4, "0")}`,
      amount_net: 3000,
      tax: 570,
      amount_gross: 3570,
      currency: "EUR",
      issued_at: new Date().toISOString(),
      pdf_url: `/api/billing/invoices/${id}/pdf`,
    };
    store.invoices.set(user.id, [inv, ...invoices]);
    return json({ url: `/${loc}/wizard/${id}?step=6&checkout=success` });
  }

  if (rest === "html-export" && method === "POST") {
    if (e.status !== "purchased" && e.status !== "downloaded") return fail(402, "payment_required");
    return json({ token: `mock.${id}`, filename: `expose-${id.slice(0, 8)}.html` });
  }

  if (rest === "download") {
    if (method === "POST") {
      if (e.status === "draft") return fail(402, "payment_required");
      e.status = "downloaded";
      recompute(e);
    } else if (method === "GET") {
      if (e.status !== "downloaded") return fail(409, "not_downloaded");
    }
    return pdfResponse(
      buildMockPdf([e.title ?? "Expose", "exposé-ai.app mock PDF (no real rendering in mock mode)", `Language: ${e.language}`, `Region: ${e.region}`]),
      `${(e.title ?? "expose").replace(/[^a-z0-9]+/gi, "-")}.pdf`,
    );
  }

  return fail(404, "not_found");
}


/** Used by the /render/[id] route in mock mode (no session; the token stands in for it). */
export function mockRenderData(id: string, token: string | null): PreviewResponse | null {
  const rec = getStore().exposes.get(id);
  if (!rec || !token) return null;
  const e = rec.expose;
  return {
    expose: e,
    watermark: !(e.status !== "draft"),
    brand: getStore().profiles.get(rec.ownerId) ?? null,
  };
}
