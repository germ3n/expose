import { useSyncExternalStore } from "react";

/**
 * Consent to load maps from Google in the visitor's browser (interactive map in the location step, map image in the
 * live preview and the HTML export). Asked in the cookie banner and again where the map appears ("two clicks"). Without
 * it the built-in stylized map is shown and nothing is requested from Google. The PDF is not affected: it is rendered on
 * our server.
 */
const KEY = "xp-maps-consent";
const EVENT = "xp-maps-consent-change";

export function mapsAllowed(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "granted";
  } catch {
    return false;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** false until the user allowed it (also on the server). */
export function useMapsConsent(): boolean {
  return useSyncExternalStore(subscribe, mapsAllowed, () => false);
}

export function setMapsConsent(granted: boolean) {
  try {
    if (granted) window.localStorage.setItem(KEY, "granted");
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: nothing is remembered, the map stays off */
  }
  window.dispatchEvent(new Event(EVENT));
}
