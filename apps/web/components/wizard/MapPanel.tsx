"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { LocationResult } from "@/lib/types";
import { CATEGORY_TOKEN } from "@/lib/categories";
import { googleMapsKey } from "@/lib/site-config";
import { loadGoogleMaps } from "@/lib/maps";
import { setMapsConsent, useMapsConsent } from "@/lib/maps-consent";
import { Button } from "@/components/ui/button";
import { ExposeMap } from "@/components/expose/ExposeMap";
import "@/components/expose/expose.css";

/**
 * Map for the location step. With NEXT_PUBLIC_GOOGLE_MAPS_KEY and the user's consent: interactive Google map
 * with a pin per facility (category colors from the brand tokens). Otherwise the same clean placeholder map as in
 * the exposé, with a button to load the Google map. `highlight` (category-index) enlarges a pin.
 */
export function MapPanel({
  location,
  hideAddress,
  region,
  highlight,
}: {
  location: LocationResult;
  hideAddress: boolean;
  region?: string;
  highlight?: string | null;
}) {
  const t = useTranslations("wizard.location");
  const locale = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const markers = useRef<Map<string, google.maps.Marker>>(new Map());
  const [failed, setFailed] = useState(false);
  const consent = useMapsConsent();
  const useGoogle = !!googleMapsKey && consent && !failed;

  useEffect(() => {
    if (!useGoogle || !ref.current) return;
    let cancelled = false;
    const created: (google.maps.Marker | google.maps.Circle)[] = [];
    const markerMap = markers.current;
    loadGoogleMaps(locale, region)
      .then((g) => {
        if (cancelled || !ref.current) return;
        const map = new g.maps.Map(ref.current, {
          center: { lat: location.lat, lng: location.lng },
          zoom: 15,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
        });
        const css = getComputedStyle(document.documentElement);
        const token = (name: string) => css.getPropertyValue(name).trim();
        const bounds = new g.maps.LatLngBounds();
        const home = { lat: location.lat, lng: location.lng };
        bounds.extend(home);
        if (hideAddress) {
          created.push(
            new g.maps.Circle({
              map,
              center: home,
              radius: 250,
              strokeColor: token("--neutral-950"),
              strokeOpacity: 0.7,
              strokeWeight: 2,
              fillColor: token("--neutral-950"),
              fillOpacity: 0.1,
            }),
          );
        } else {
          created.push(
            new g.maps.Marker({
              map,
              position: home,
              zIndex: 10,
              icon: {
                path: g.maps.SymbolPath.CIRCLE,
                scale: 11,
                fillColor: token("--neutral-950"),
                fillOpacity: 1,
                strokeColor: token("--neutral-0"),
                strokeWeight: 3,
              },
            }),
          );
        }
        markerMap.clear();
        for (const c of location.categories) {
          c.items.forEach((item, idx) => {
            if (item.lat === null || item.lng === null) return;
            const m = new g.maps.Marker({
              map,
              position: { lat: item.lat, lng: item.lng },
              title: item.name,
              icon: {
                path: g.maps.SymbolPath.CIRCLE,
                scale: 7,
                fillColor: token(CATEGORY_TOKEN[c.key]),
                fillOpacity: 1,
                strokeColor: token("--neutral-0"),
                strokeWeight: 2,
              },
            });
            markerMap.set(`${c.key}-${idx}`, m);
            created.push(m);
            bounds.extend({ lat: item.lat, lng: item.lng });
          });
        }
        map.fitBounds(bounds, 40);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      created.forEach((m) => m.setMap(null));
      markerMap.clear();
    };
  }, [useGoogle, location, hideAddress, locale, region]);

  useEffect(() => {
    markers.current.forEach((m, key) => {
      const icon = m.getIcon() as google.maps.Symbol | null;
      if (icon) m.setIcon({ ...icon, scale: key === highlight ? 11 : 7 });
      m.setZIndex(key === highlight ? 5 : 1);
    });
  }, [highlight]);

  return (
    <div className="flex flex-col gap-2">
      <div
        className="relative aspect-[16/10] overflow-hidden rounded-xl bg-neutral-100 shadow-sm"
        role="img"
        aria-label={t("mapLabel")}
      >
        {useGoogle ? (
          <div ref={ref} className="absolute inset-0" />
        ) : (
          <div
            className="absolute inset-0"
            style={
              {
                "--x-surface": "var(--surface-page)",
                "--x-primary": "var(--neutral-950)",
                "--x-accent": "var(--ziegel-500)",
                "--x-ink": "var(--text-primary)",
                "--x-on-primary": "var(--neutral-0)",
              } as React.CSSProperties
            }
          >
            <ExposeMap
              location={location}
              hideAddress={hideAddress}
              language={locale}
              region={region}
              credit={t("mapCredit")}
              approxLabel={t("approx")}
            />
          </div>
        )}
      </div>
      {googleMapsKey && !consent ? (
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Button type="button" variant="outline" size="sm" onClick={() => setMapsConsent(true)}>
            {t("mapConsentButton")}
          </Button>
          <span className="min-w-0 flex-1">{t("mapConsentText")}</span>
        </div>
      ) : googleMapsKey && consent ? (
        <button type="button" className="w-fit text-xs text-muted-foreground underline underline-offset-2" onClick={() => setMapsConsent(false)}>
          {t("mapConsentRevoke")}
        </button>
      ) : null}
    </div>
  );
}
