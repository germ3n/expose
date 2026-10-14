import type { CvData } from "./cv/types";
import type { KitData, KitInput } from "./kit/types";
import type {
  Affiliate,
  ApiErrorBody,
  BillingInterval,
  BillingPlan,
  CheckoutResult,
  Expose,
  ExposeSummary,
  Invoice,
  Locale,
  PlanName,
  Profile,
  RegionCode,
  SupportTopic,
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

  // ---- cv (CV content)
  cv: (id: string) => request<CvData>(`/exposes/${id}/cv`),
  cvGenerate: (id: string, b: { mode: "brief" | "document"; text: string }) =>
    request<CvData>(`/exposes/${id}/cv/generate`, { method: "POST", ...json(b) }),
  cvDraftSection: (id: string, b: { section: string; notes: string }) =>
    request<CvData>(`/exposes/${id}/cv/section`, { method: "POST", ...json(b) }),
  cvSave: (id: string, cv: CvData) => request<CvData>(`/exposes/${id}/cv`, { method: "PUT", ...json(cv) }),
  cvPhoto: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<CvData>(`/exposes/${id}/cv/photo`, { method: "PUT", form });
  },
  cvPhotoRemove: (id: string) => request<CvData>(`/exposes/${id}/cv/photo`, { method: "DELETE" }),
  /** Where the browser loads the portrait from (owner session). */
  cvPhotoUrl: (fileId: string) => `${API_BASE}/files/${fileId}`,
  cvUpload: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<CvData>(`/exposes/${id}/cv/upload`, { method: "POST", form });
  },

  // ---- profile
  // ---- application kits (cover letter, 30-60-90 day plan, LinkedIn messages)
  createKit: (b: { cv_id?: string | null; language?: Locale } = {}) => request<Expose>("/kits", { method: "POST", ...json(b) }),
  kit: (id: string) => request<KitData>(`/exposes/${id}/kit`),
  kitSave: (id: string, b: KitInput) => request<KitData>(`/exposes/${id}/kit`, { method: "PUT", ...json(b) }),
  kitSource: (id: string, cvId: string) => request<KitData>(`/exposes/${id}/kit/source`, { method: "PUT", ...json({ cv_id: cvId }) }),
  kitResume: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<KitData>(`/exposes/${id}/kit/resume`, { method: "POST", form });
  },
  kitGenerate: (id: string) => request<KitData>(`/exposes/${id}/kit/generate`, { method: "POST", ...json({}) }),

  profile: () => request<Profile>("/profile"),
  updateProfile: (b: Partial<Profile>) => request<Profile>("/profile", { method: "PATCH", ...json(b) }),

  // ---- CV documents (the API calls them "exposes", from the product's first version)
  exposes: () => request<ExposeSummary[]>("/exposes"),
  createExpose: (b: { language?: Locale } = {}) => request<Expose>("/exposes", { method: "POST", ...json(b) }),
  expose: (id: string) => request<Expose>(`/exposes/${id}`),
  deleteExpose: (id: string) => request<void>(`/exposes/${id}`, { method: "DELETE" }),
  duplicateExpose: (id: string) => request<Expose>(`/exposes/${id}/duplicate`, { method: "POST" }),
  checkout: (id: string) => request<CheckoutResult>(`/exposes/${id}/checkout`, { method: "POST", ...json({}) }),
  /** First download (makes the CV final). */
  download: (id: string) => request<Blob>(`/exposes/${id}/download`, { method: "POST", blob: true }),
  /** Repeated download of an already downloaded CV. */
  redownload: (id: string) => request<Blob>(`/exposes/${id}/download`, { blob: true }),
  deleteAccount: () => request<void>("/account", { method: "DELETE" }),
  exportAccount: () => request<Blob>("/account/export", { blob: true }),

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
