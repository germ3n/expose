import "server-only";

const API_URL = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export interface CvRenderData {
  kind: "cv";
  cv: import("./cv/types").CvData;
  theme: string | null;
  language: string | null;
  /** Portrait URL carrying the render token, or null. */
  photo_url: string | null;
  watermark: boolean;
}

export interface KitRenderData {
  kind: "kit";
  kit: import("./kit/types").KitData;
  theme: string | null;
  language: string | null;
  watermark: boolean;
}

/** What the internal render route draws (a CV or an application kit), authorised by a render token
 * (apps/api/app/routers/exposes.py). */
export async function fetchRenderData(id: string, token: string): Promise<CvRenderData | KitRenderData | null> {
  const res = await fetch(`${API_URL}/api/exposes/${encodeURIComponent(id)}/render-data?token=${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  return res.ok ? ((await res.json()) as CvRenderData | KitRenderData) : null;
}
