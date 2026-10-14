import "server-only";

const API_URL = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export interface CvRenderData {
  cv: import("./cv/types").CvData;
  theme: string | null;
  language: string | null;
  /** Portrait URL carrying the render token, or null. */
  photo_url: string | null;
  watermark: boolean;
}

/** CV + theme for the internal render route, authorised by a render token (apps/api/app/routers/cvs.py). */
export async function fetchCvRenderData(id: string, token: string): Promise<CvRenderData | null> {
  const res = await fetch(`${API_URL}/api/exposes/${encodeURIComponent(id)}/cv/render-data?token=${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  return res.ok ? ((await res.json()) as CvRenderData) : null;
}
