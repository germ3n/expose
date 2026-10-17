import type { LocationResult } from "../types";

/* Web-Mercator helpers shared by the exposé map and the static-map overlay. */

export const TILE = 256;

export function project(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sin = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

export interface MapView {
  center: { lat: number; lng: number };
  zoom: number;
  width: number;
  height: number;
}

export interface MapPoint {
  lat: number;
  lng: number;
}

/** All points of a location result (home + every POI). */
export function locationPoints(loc: LocationResult): MapPoint[] {
  const pts: MapPoint[] = [{ lat: loc.lat, lng: loc.lng }];
  for (const c of loc.categories) for (const i of c.items) if (i.lat !== null && i.lng !== null) pts.push({ lat: i.lat, lng: i.lng });
  return pts;
}

/**
 * Choose center and (fractional) zoom so that all points fit into a width x height
 * viewport with padding. Zoom is capped to [10, 17].
 */
export function fitView(points: MapPoint[], width: number, height: number, padding = 48, maxZoom = 17): MapView {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const center = {
    lat: (Math.min(...lats) + Math.max(...lats)) / 2,
    lng: (Math.min(...lngs) + Math.max(...lngs)) / 2,
  };
  let zoom = maxZoom;
  for (; zoom > 10; zoom--) {
    const proj = points.map((p) => project(p.lat, p.lng, zoom));
    const w = Math.max(...proj.map((p) => p.x)) - Math.min(...proj.map((p) => p.x));
    const h = Math.max(...proj.map((p) => p.y)) - Math.min(...proj.map((p) => p.y));
    if (w <= width - 2 * padding && h <= height - 2 * padding) break;
  }
  return { center, zoom, width, height };
}

/** Pixel position of a point inside the view (0,0 = top-left). */
export function toPixel(view: MapView, p: MapPoint): { x: number; y: number } {
  const c = project(view.center.lat, view.center.lng, view.zoom);
  const q = project(p.lat, p.lng, view.zoom);
  // rounded: server and browser differ in the last digits of Math.sin/log, which broke hydration of the map
  const r = (v: number) => Math.round(v * 100) / 100;
  return { x: r(view.width / 2 + (q.x - c.x)), y: r(view.height / 2 + (q.y - c.y)) };
}

/** Deterministic pseudo random generator (for the stylized placeholder streets). */
export function seeded(seed: number): () => number {
  let s = Math.floor(seed * 1000) % 2147483647 || 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

export interface MapTile {
  url: string;
  x: number;
  y: number;
}

/**
 * Raster tiles (256 px, Web-Mercator) covering the view, for an OpenStreetMap-style base layer rendered without
 * a map library. `template` is a `{z}/{x}/{y}` URL. Positions are in the same viewport pixels as toPixel(), so the
 * pin overlay lines up. Zoom is the (integer) zoom fitView() chose, which is what keeps tiles and pins aligned.
 */
export function tileGrid(view: MapView, template: string): MapTile[] {
  const z = Math.round(view.zoom);
  const n = Math.pow(2, z);
  const c = project(view.center.lat, view.center.lng, z);
  const originX = c.x - view.width / 2;
  const originY = c.y - view.height / 2;
  const tiles: MapTile[] = [];
  const x0 = Math.floor(originX / TILE);
  const x1 = Math.floor((originX + view.width) / TILE);
  const y0 = Math.floor(originY / TILE);
  const y1 = Math.floor((originY + view.height) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    if (ty < 0 || ty >= n) continue; // no tiles above the north pole / below the south pole
    for (let tx = x0; tx <= x1; tx++) {
      const wx = ((tx % n) + n) % n; // wrap across the antimeridian
      tiles.push({
        url: template.replace("{z}", String(z)).replace("{x}", String(wx)).replace("{y}", String(ty)),
        x: Math.round(tx * TILE - originX),
        y: Math.round(ty * TILE - originY),
      });
    }
  }
  return tiles;
}

export function staticMapUrl(opts: {
  key: string;
  view: MapView;
  language: string;
  region?: string;
}): string {
  const { view, key, language, region } = opts;
  const params = new URLSearchParams({
    center: `${view.center.lat},${view.center.lng}`,
    zoom: String(Math.round(view.zoom)),
    size: `${view.width}x${view.height}`,
    scale: "2",
    maptype: "roadmap",
    language,
    key,
  });
  if (region) params.set("region", region);
  // desaturate roads/landscape so that our colored pins stand out
  params.append("style", "feature:all|saturation:-55");
  params.append("style", "feature:poi|visibility:off");
  params.append("style", "feature:transit|visibility:simplified");
  return `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`;
}
