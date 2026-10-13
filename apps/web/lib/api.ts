import type {
  Affiliate,
  ApiErrorBody,
  BillingInterval,
  BillingPlan,
  CheckoutResult,
  DesignPalette,
  DesignPalettes,
  Expose,
  ExposeFile,
  ExposePatch,
  ExposeSummary,
  Invoice,
  Job,
  Locale,
  LocationCategoryKey,
  LocationItem,
  PlanName,
  PreviewResponse,
  Profile,
  RegionCode,
  RegionConfig,
  Style,
  SupportTopic,
  DesignSpec,
  User,
  UserPlan,
} from "./types";

export const API_BASE = "/api";

/** Error thrown for every non-2xx response; `code` is the snake_case API error code. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, code: string, message?: string, fields?: Record<string, string>) {
    super(message ?? code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields ?? {};
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
  /** Return the raw Blob (for PDF downloads). */
  blob?: boolean;
}

async function parseError(res: Response): Promise<ApiError> {
  let code = res.status === 401 ? "unauthenticated" : "unknown_error";
  let message: string | undefined;
  let fields: Record<string, string> | undefined;
  try {
    const json = (await res.json()) as Partial<ApiErrorBody>;
    if (json.error) {
      code = json.error.code || code;
      message = json.error.message;
      fields = json.error.fields;
    }
  } catch {
    // not JSON, keep defaults
  }
  return new ApiError(res.status, code, message, fields);
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: BodyInit | undefined;
  if (opts.form) {
    body = opts.form;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? "GET",
      credentials: "include",
      headers: opts.blob ? { ...headers, Accept: "application/pdf, application/json" } : headers,
      body,
      signal: opts.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "network_error");
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  if (opts.blob) return (await res.blob()) as T;
  return (await res.json()) as T;
}

/** Called while a file is being sent, with the sent fraction (0..1). */
export type UploadProgress = (fraction: number) => void;

/** POST a form like `request`, but through XMLHttpRequest: fetch cannot report how much has been sent. */
function upload<T>(path: string, form: FormData, onProgress?: UploadProgress): Promise<T> {
  if (!onProgress) return request<T>(path, { method: "POST", form });
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}${path}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    xhr.onerror = xhr.ontimeout = () => reject(new ApiError(0, "network_error"));
    xhr.onload = () => {
      if (xhr.status >= 400) {
        void parseError(new Response(xhr.responseText, { status: xhr.status })).then(reject);
        return;
      }
      onProgress(1);
      try {
        resolve((xhr.status === 204 ? undefined : JSON.parse(xhr.responseText)) as T);
      } catch {
        reject(new ApiError(xhr.status, "unknown_error"));
      }
    };
    xhr.send(form);
  });
}

const json = (body: unknown) => ({ body });

export const api = {
  // ---- auth
  me: () => request<User>("/auth/me"),
  register: (b: { email: string; password: string; locale: Locale; region: RegionCode; ref?: string; captcha?: string }) =>
    request<User>("/auth/register", { method: "POST", ...json(b) }),
  login: (b: { email: string; password: string; captcha?: string }) =>
    request<User>("/auth/login", { method: "POST", ...json(b) }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  forgotPassword: (email: string, captcha?: string) =>
    request<void>("/auth/forgot-password", { method: "POST", ...json({ email, captcha }) }),
  verifyEmail: (token: string) =>
    request<void>("/auth/verify-email", { method: "POST", ...json({ token }) }),
  resendVerification: () => request<void>("/auth/resend-verification", { method: "POST" }),
  resetPassword: (b: { token: string; password: string }) =>
    request<void>("/auth/reset-password", { method: "POST", ...json(b) }),
  googleStartUrl: (next: string, ref?: string | null) =>
    `${API_BASE}/auth/google/start?next=${encodeURIComponent(next)}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,
  facebookStartUrl: (next: string, ref?: string | null) =>
    `${API_BASE}/auth/facebook/start?next=${encodeURIComponent(next)}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,
  appleStartUrl: (next: string, ref?: string | null) =>
    `${API_BASE}/auth/apple/start?next=${encodeURIComponent(next)}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,

  // ---- deck (pitch deck content)
  deck: (id: string) => request<import("./deck/types").DeckData>(`/exposes/${id}/deck`),
  deckGenerate: (id: string, b: { mode: "brief" | "document"; text: string }) =>
    request<import("./deck/types").DeckData>(`/exposes/${id}/deck/generate`, { method: "POST", ...json(b) }),
  deckDraftSlide: (id: string, b: { slide_type: string; notes: string }) =>
    request<import("./deck/types").DeckData>(`/exposes/${id}/deck/slide`, { method: "POST", ...json(b) }),
  deckSave: (id: string, deck: import("./deck/types").DeckData) =>
    request<import("./deck/types").DeckData>(`/exposes/${id}/deck`, { method: "PUT", ...json(deck) }),
  deckTheme: (id: string, theme: string) =>
    request<import("./deck/types").DeckData>(`/exposes/${id}/deck/theme?theme=${encodeURIComponent(theme)}`, { method: "PUT" }),
  deckDownload: (id: string) => request<Blob>(`/exposes/${id}/download`, { method: "POST", blob: true }),
  deckUpload: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<import("./deck/types").DeckData>(`/exposes/${id}/deck/upload`, { method: "POST", form });
  },

  // ---- profile
  profile: () => request<Profile>("/profile"),
  updateProfile: (b: Partial<Profile>) => request<Profile>("/profile", { method: "PATCH", ...json(b) }),
  uploadProfileFile: (kind: "logo" | "photo", file: File, onProgress?: UploadProgress) => {
    const form = new FormData();
    form.append("file", file);
    return upload<Profile>(`/profile/${kind}`, form, onProgress);
  },

  // ---- exposes
  exposes: () => request<ExposeSummary[]>("/exposes"),
  createExpose: (b: { language?: Locale } = {}) =>
    request<Expose>("/exposes", { method: "POST", ...json(b) }),
  expose: (id: string) => request<Expose>(`/exposes/${id}`),
  patchExpose: (id: string, patch: ExposePatch) =>
    request<Expose>(`/exposes/${id}`, { method: "PATCH", ...json(patch) }),
  deleteExpose: (id: string) => request<void>(`/exposes/${id}`, { method: "DELETE" }),
  duplicateExpose: (id: string) => request<Expose>(`/exposes/${id}/duplicate`, { method: "POST" }),
  uploadSourcePdf: (id: string, file: File, onProgress?: UploadProgress) => {
    const form = new FormData();
    form.append("file", file);
    return upload<{ job_id: string }>(`/exposes/${id}/source-pdf`, form, onProgress);
  },
  /** Read facts (and photos) from the public page of the user's own listing. */
  importUrl: (id: string, url: string, images = true) =>
    request<{ job_id: string }>(`/exposes/${id}/import-url`, { method: "POST", ...json({ url, images }) }),
  job: (jobId: string) => request<Job>(`/jobs/${jobId}`),
  analyzeLocation: (id: string) =>
    request<{ job_id: string }>(`/exposes/${id}/location/analyze`, { method: "POST" }),
  addLocationItem: (id: string, item: { category: LocationCategoryKey; name: string; distance_m: number }) =>
    request<LocationItem>(`/exposes/${id}/location/items`, { method: "POST", ...json(item) }),
  removeLocationItem: (id: string, itemId: string) =>
    request<void>(`/exposes/${id}/location/items/${itemId}`, { method: "DELETE" }),
  generateText: (id: string, kind: "object" | "location" | "contact", force = false) =>
    request<{ job_id: string }>(`/exposes/${id}/texts/generate`, { method: "POST", ...json({ kind, force }) }),
  deleteAccount: () => request<void>("/account", { method: "DELETE" }),
  exportAccount: () => request<Blob>("/account/export", { blob: true }),
  setFooterLogo: async (id: string, file: File): Promise<Expose> => {
    const form = new FormData();
    form.append("file", file);
    return request<Expose>(`/exposes/${id}/footer-logo`, { method: "PUT", form });
  },
  removeFooterLogo: (id: string) => request<Expose>(`/exposes/${id}/footer-logo`, { method: "DELETE" }),
  uploadFile: (id: string, file: File, kind: "photo" | "floorplan", onProgress?: UploadProgress) => {
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    return upload<ExposeFile>(`/exposes/${id}/files`, form, onProgress);
  },
  reorderFiles: (id: string, order: string[], coverId: string | null) =>
    request<ExposeFile[]>(`/exposes/${id}/files`, {
      method: "PATCH",
      ...json({ order, cover_id: coverId }),
    }),
  deleteFile: (id: string, fileId: string) =>
    request<void>(`/exposes/${id}/files/${fileId}`, { method: "DELETE" }),
  preview: (id: string) => request<PreviewResponse>(`/exposes/${id}/preview`),
  /** New generated design for this exposé (AI when configured, procedural otherwise). */
  generateDesign: (id: string, seed?: string) =>
    request<Style>(`/exposes/${id}/design`, { method: "POST", ...json(seed ? { seed } : {}) }),
  /** Distinct procedural designs to choose from (nothing is stored). */
  designOptions: (id: string, count = 6, palette?: DesignPalette, round = 0) =>
    request<DesignSpec[]>(`/exposes/${id}/design/options`, {
      method: "POST",
      ...json(palette ? { count, palette, round } : { count }),
    }),
  /** Ready-made colour palettes and the broker's own colours (house style or brand colour). */
  designPalettes: () => request<DesignPalettes>("/design/palettes"),
  /** Store the chosen design on the exposé. */
  selectDesign: (id: string, design: DesignSpec) =>
    request<Style>(`/exposes/${id}/design/select`, { method: "POST", ...json(design) }),
  checkout: (id: string) => request<CheckoutResult>(`/exposes/${id}/checkout`, { method: "POST", ...json({}) }),
  /** First download (locks the exposé). */
  download: (id: string) => request<Blob>(`/exposes/${id}/download`, { method: "POST", blob: true }),
  /** Access for the HTML export (paid or downloaded exposés only); the file is built in the browser. */
  htmlExport: (id: string) => request<{ token: string; filename: string }>(`/exposes/${id}/html-export`, { method: "POST" }),
  /** Repeated download of an already downloaded exposé. */
  redownload: (id: string) => request<Blob>(`/exposes/${id}/download`, { blob: true }),

  // ---- billing
  plans: () => request<BillingPlan[]>("/billing/plans"),
  subscribe: (plan: PlanName, interval: BillingInterval) =>
    request<{ url: string }>("/billing/subscribe", { method: "POST", ...json({ plan, interval }) }),
  changePlan: (plan: PlanName, interval: BillingInterval) =>
    request<UserPlan>("/billing/change-plan", { method: "POST", ...json({ plan, interval }) }),
  cancelPlan: () => request<UserPlan>("/billing/cancel", { method: "POST" }),
  resumePlan: () => request<UserPlan>("/billing/resume", { method: "POST" }),
  portal: () => request<{ url: string }>("/billing/portal", { method: "POST" }),
  invoices: () => request<Invoice[]>("/billing/invoices"),

  // ---- affiliate / support
  affiliate: () => request<Affiliate>("/affiliate"),
  createAffiliateCode: () => request<Affiliate>("/affiliate", { method: "POST" }),
  support: (b: { name?: string; email: string; topic: SupportTopic; message: string; locale: Locale; website?: string; captcha?: string }) =>
    request<void>("/support", { method: "POST", ...json(b) }),

  // ---- misc
  region: (code: RegionCode) => request<RegionConfig>(`/regions/${code}`),
};

/** Save a Blob (PDF) through a temporary link. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
