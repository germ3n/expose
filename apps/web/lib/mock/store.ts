import type { Expose, Invoice, PlanName, Profile, RegionCode, User } from "../types";
import { DEFAULT_PALETTE } from "../expose/palette";
import { computeMissing } from "../expose/fields";
import { REGION_CONFIGS } from "../demo/regions";
import { DEMO_LOCATION, demoFiles, sampleExpose } from "../demo/sample";

export interface MockUser extends User {
  password: string;
}

export interface MockJob {
  id: string;
  kind: "pdf" | "location" | "text";
  exposeId: string;
  textKind?: "object" | "location" | "contact";
  createdAt: number;
  durationMs: number;
  applied: boolean;
}

export interface MockExposeRecord {
  ownerId: string;
  expose: Expose;
}

export interface MockStore {
  users: Map<string, MockUser>;
  profiles: Map<string, Profile>;
  exposes: Map<string, MockExposeRecord>;
  jobs: Map<string, MockJob>;
  invoices: Map<string, Invoice[]>;
  uploads: Map<string, { bytes: Uint8Array; type: string }>;
}

const KEY = "__exposeMockStore__";
type G = typeof globalThis & { [KEY]?: MockStore };

export const DEMO_EMAIL = "demo@example-expose.tld";
export const DEMO_PASSWORD = "demo1234";

export function newId(): string {
  return crypto.randomUUID();
}

export function defaultProfile(locale: User["locale"], region: RegionCode): Profile {
  return {
    locale,
    region,
    company: null,
    name: null,
    phone: null,
    email_public: null,
    website: null,
    address: null,
    imprint: null,
    brand_color: null,
    logo_url: null,
    photo_url: null,
    house_style: null,
  };
}

export function emptyExpose(ownerProfile: Profile, language: Expose["language"]): Expose {
  const now = new Date().toISOString();
  const style =
    ownerProfile.house_style ?? { layout: "elegant" as const, palette: DEFAULT_PALETTE, fonts: "classic" };
  const required = REGION_CONFIGS[ownerProfile.region].required_fields;
  return {
    id: newId(),
    title: null,
    status: "draft",
    language,
    region: ownerProfile.region,
    cover_url: null,
    created_at: now,
    updated_at: now,
    locked: false,
    data: { features: [], extra: {} },
    field_sources: {},
    missing_required: computeMissing({}, required),
    style,
    texts: { object: null, location: null, contact: null },
    hide_address: false,
    files: [],
    location: null,
    location_analyses_left: 2,
    can_download: false,
  };
}

function seed(store: MockStore) {
  const userId = "demo-user";
  const plan: PlanName = "pro";
  store.users.set(userId, {
    id: userId,
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    locale: "de",
    region: "DE",
    has_password: true,
    email_verified: true,
    plan: {
      name: plan,
      interval: "month",
      status: "active",
      current_period_end: new Date(Date.now() + 20 * 86400_000).toISOString(),
      quota_total: 10,
      quota_used: 3,
    },
  });
  store.profiles.set(userId, {
    ...defaultProfile("de", "DE"),
    company: "Muster Immobilien",
    name: "Alex Beispiel",
    phone: "+49 89 000000",
    email_public: "kontakt@example-expose.tld",
    website: "www.example-expose.tld",
    address: "Musterstraße 1, 80331 München",
  });
  const mk = (status: Expose["status"], layout: Expose["style"]["layout"], title: string, daysAgo: number) => {
    const e = sampleExpose({}, layout);
    e.id = newId();
    e.status = status;
    e.locked = status === "downloaded";
    e.can_download = status !== "draft";
    e.data.title = title;
    e.title = title;
    e.updated_at = new Date(Date.now() - daysAgo * 86400_000).toISOString();
    e.created_at = e.updated_at;
    e.location = DEMO_LOCATION;
    e.files = demoFiles();
    e.location_analyses_left = 1;
    store.exposes.set(e.id, { ownerId: userId, expose: e });
    return e;
  };
  mk("draft", "modern", "Neubau-Penthouse mit Dachterrasse", 1);
  mk("purchased", "luxury", "Villa mit Seeblick", 4);
  const dl = mk("downloaded", "minimal", "Helle 3-Zimmer-Wohnung im Zentrum", 12);
  store.invoices.set(userId, [
    {
      id: newId(),
      number: "RE-2026-0001",
      amount_net: 3000,
      tax: 570,
      amount_gross: 3570,
      currency: "EUR",
      issued_at: dl.updated_at,
      pdf_url: "/api/billing/invoices/demo/pdf",
    },
  ]);
}

export function getStore(): MockStore {
  const g = globalThis as G;
  if (!g[KEY]) {
    const store: MockStore = {
      users: new Map(),
      profiles: new Map(),
      exposes: new Map(),
      jobs: new Map(),
      invoices: new Map(),
      uploads: new Map(),
    };
    seed(store);
    g[KEY] = store;
  }
  return g[KEY]!;
}
