import "server-only";
import type { PreviewResponse, RegionConfig, RegionCode } from "./types";
import { regionConfigFor } from "./demo/regions";

const API_URL = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const MOCK = process.env.NEXT_PUBLIC_MOCK_API === "1";

/**
 * Data for the internal PDF render route. The worker opens /render/{id}?token=... and the
 * token authorizes `GET /api/exposes/{id}/render-data?token=...` (API.md, Ergänzungen).
 * `watermark` is taken from the API response; anything but an explicit `false` keeps it on.
 */
export async function fetchRenderData(
  id: string,
  token: string,
): Promise<{ preview: PreviewResponse; region: RegionConfig } | null> {
  if (MOCK) {
    const { mockRenderData } = await import("./mock/handler");
    const preview = mockRenderData(id, token);
    return preview ? { preview, region: regionConfigFor(preview.expose.region) } : null;
  }
  const res = await fetch(`${API_URL}/api/exposes/${encodeURIComponent(id)}/render-data?token=${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const preview = (await res.json()) as PreviewResponse;
  let region: RegionConfig;
  try {
    const r = await fetch(`${API_URL}/api/regions/${preview.expose.region as RegionCode}`, { cache: "no-store" });
    region = r.ok ? ((await r.json()) as RegionConfig) : regionConfigFor(preview.expose.region);
  } catch {
    region = regionConfigFor(preview.expose.region);
  }
  return { preview, region };
}

export interface DeckRenderData {
  deck: import("./deck/types").DeckData;
  theme: string | null;
  company: string | null;
  watermark: boolean;
}

/** Deck + theme for the internal render route, authorised by a render token (apps/api/app/routers/decks.py). */
export async function fetchDeckRenderData(id: string, token: string): Promise<DeckRenderData | null> {
  const res = await fetch(`${API_URL}/api/exposes/${encodeURIComponent(id)}/deck/render-data?token=${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  return res.ok ? ((await res.json()) as DeckRenderData) : null;
}
