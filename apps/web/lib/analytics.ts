import { useSyncExternalStore } from "react";

/** Google Analytics 4 measurement id (build-time). Without it there is no tracking and no consent banner. */
const RAW_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const GA_ID = /^G-[A-Z0-9]+$/.test(RAW_ID) ? RAW_ID : "";

export type Consent = "granted" | "denied" | null;

const KEY = "xp-analytics-consent";
const EVENT = "xp-consent-change";

function read(): Consent {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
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

/** null = not decided yet (also on the server). */
export function useConsent(): Consent {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function setConsent(value: Consent) {
  try {
    if (value) window.localStorage.setItem(KEY, value);
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the choice only lasts for this page view */
  }
  if (value !== "granted") revokeAnalytics();
  window.dispatchEvent(new Event(EVENT));
}

/** Stops further measurement and removes the GA cookies of this site. */
function revokeAnalytics() {
  const w = window as unknown as Record<string, unknown>;
  if (GA_ID) w[`ga-disable-${GA_ID}`] = true;
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0]?.trim();
    if (name && (name === "_ga" || name.startsWith("_ga_"))) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
    }
  }
}
