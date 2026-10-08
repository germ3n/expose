import { googleMapsKey } from "./site-config";

let loader: Promise<typeof google> | null = null;

/** Load the Google Maps JS API once. Rejects when no key is configured. */
export function loadGoogleMaps(language: string, region?: string): Promise<typeof google> {
  if (!googleMapsKey) return Promise.reject(new Error("no_maps_key"));
  if (typeof window !== "undefined" && (window as unknown as { google?: typeof google }).google?.maps) {
    return Promise.resolve((window as unknown as { google: typeof google }).google);
  }
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const cb = "__initGoogleMaps";
      (window as unknown as Record<string, unknown>)[cb] = () => resolve((window as unknown as { google: typeof google }).google);
      const s = document.createElement("script");
      const params = new URLSearchParams({ key: googleMapsKey, callback: cb, language, loading: "async" });
      if (region) params.set("region", region);
      s.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
      s.async = true;
      s.onerror = () => {
        loader = null;
        reject(new Error("maps_load_failed"));
      };
      document.head.appendChild(s);
    });
  }
  return loader;
}
