"use client";

import { useMemo, useState } from "react";
import type { LocationResult } from "@/lib/types";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { fitView, locationPoints, seeded, staticMapUrl, TILE, tileGrid, toPixel } from "@/lib/expose/map";
import { googleMapsKey, mapsProvider, mapTileAttribution, mapTileUrl } from "@/lib/site-config";
import { useExternalMaps } from "./ExternalMaps";

const W = 640;
const H = 360;

/**
 * Map for the exposé: Google Static Map (when NEXT_PUBLIC_GOOGLE_MAPS_KEY is set AND an <ExternalMaps allowed>
 * ancestor permits contacting Google) or a clean stylized placeholder, with colored pins per category on top.
 * With `hideAddress` the exact property pin is replaced by an approximate area.
 */
export function ExposeMap({
  location,
  hideAddress,
  language,
  region,
  credit,
  approxLabel,
}: {
  location: LocationResult;
  hideAddress?: boolean;
  language: string;
  region?: string;
  /** Attribution text shown with real map tiles. */
  credit: string;
  approxLabel: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const view = useMemo(() => fitView(locationPoints(location), W, H), [location]);
  const external = useExternalMaps();
  // Google renders a static image; every other provider (OSM / MapTiler / Geoapify) renders a raster-tile mosaic
  // from mapTileUrl. The data backend (maps_provider) only decides Google-vs-tiles here; the tile source is the URL.
  const wantsGoogle = mapsProvider === "google" || (mapsProvider === "" && !!googleMapsKey);
  const useGoogle = external && wantsGoogle && !!googleMapsKey && !imgFailed;
  const useTiles = external && !useGoogle && !!mapTileUrl && !imgFailed;
  const src = useGoogle ? staticMapUrl({ key: googleMapsKey, view, language, region }) : null;
  const tiles = useTiles ? tileGrid(view, mapTileUrl) : null;

  const home = toPixel(view, { lat: location.lat, lng: location.lng });
  const pins = location.categories.flatMap((c) =>
    c.items.flatMap((i, idx) =>
      i.lat === null || i.lng === null ? [] : [{ ...toPixel(view, { lat: i.lat, lng: i.lng }), key: `${c.key}-${idx}`, cat: c.key }],
    ),
  );

  const roads = useMemo(() => {
    const rnd = seeded(location.lat * 7 + location.lng * 13);
    return Array.from({ length: 9 }, () => {
      const horizontal = rnd() > 0.5;
      const a = rnd() * (horizontal ? H : W);
      const b = rnd() * (horizontal ? H : W);
      const w = 4 + rnd() * 9;
      return {
        d: horizontal ? `M0 ${a} Q${W / 2} ${(a + b) / 2 + 30 * (rnd() - 0.5)} ${W} ${b}` : `M${a} 0 Q${(a + b) / 2 + 30 * (rnd() - 0.5)} ${H / 2} ${b} ${H}`,
        w,
      };
    });
  }, [location.lat, location.lng]);

  return (
    <>
      {src ? (

        <img className="xp-map-img" src={src} alt="" onError={() => setImgFailed(true)} draggable={false} />
      ) : tiles ? (
        <svg className="xp-map-svg xp-map-tiles" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {tiles.map((t, i) => (
            <image key={i} href={t.url} x={t.x} y={t.y} width={TILE} height={TILE} />
          ))}
        </svg>
      ) : (
        <svg className="xp-map-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width={W} height={H} style={{ fill: "color-mix(in srgb, var(--x-primary) 7%, var(--x-surface))" }} />
          <path
            d={`M${W * 0.62} ${H} Q${W * 0.7} ${H * 0.6} ${W} ${H * 0.55} V${H} Z`}
            style={{ fill: "color-mix(in srgb, var(--x-accent) 16%, var(--x-surface))" }}
          />
          <rect x="0" y="0" width={W * 0.22} height={H * 0.3} style={{ fill: "color-mix(in srgb, var(--x-primary) 14%, var(--x-surface))" }} />
          {roads.map((r, i) => (
            <path key={i} d={r.d} fill="none" strokeLinecap="round" strokeWidth={r.w} style={{ stroke: "var(--x-surface)" }} />
          ))}
        </svg>
      )}
      <svg className="xp-map-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {pins.map((p) => (
          <circle
            key={p.key}
            cx={p.x}
            cy={p.y}
            r={7}
            strokeWidth={2.5}
            style={{ fill: CATEGORY_COLOR_VAR[p.cat], stroke: "var(--x-surface)" }}
          />
        ))}
        {hideAddress ? (
          <>
            <circle
              cx={home.x}
              cy={home.y}
              r={H * 0.17}
              strokeDasharray="6 5"
              strokeWidth={1.6}
              style={{
                fill: "color-mix(in srgb, var(--x-primary) 14%, transparent)",
                stroke: "var(--x-primary)",
              }}
            />
            <text
              x={home.x}
              y={home.y + 4}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              style={{ fill: "var(--x-ink)" }}
            >
              {approxLabel}
            </text>
          </>
        ) : (
          <g transform={`translate(${home.x} ${home.y})`}>
            <path
              d="M0 0 C-9 -12 -13 -17 -13 -24 A13 13 0 1 1 13 -24 C13 -17 9 -12 0 0Z"
              strokeWidth={2}
              style={{ fill: "var(--x-primary)", stroke: "var(--x-surface)" }}
            />
            <circle cx="0" cy="-24" r="5" style={{ fill: "var(--x-on-primary)" }} />
          </g>
        )}
      </svg>
      {src ? <span className="xp-map-credit">{credit}</span> : tiles ? <span className="xp-map-credit">{mapTileAttribution}</span> : null}
    </>
  );
}
