import { useSyncExternalStore } from "react";

import { readChoice, writeChoice } from "./consent-store";
import { setMapsConsent } from "./maps-consent";

/** Google Analytics 4 measurement id (build-time). Without it nothing is tracked; the consent banner is shown anyway. */
const RAW_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const GA_ID = /^G-[A-Z0-9]+$/.test(RAW_ID) ? RAW_ID : "";

export type Consent = "granted" | "denied" | null;
/** What the banner asks for, one switch each. */
export type ConsentChoice = { analytics: boolean; referral: boolean; maps: boolean };

const KEY = "xp-analytics-consent";
const REFERRAL_KEY = "xp-referral-consent";
const EVENT = "xp-consent-change";
/** Set by the footer link: shows the banner again without touching the stored choice. */
let reopened = false;

const read = () => readChoice(KEY);
const readReferral = () => readChoice(REFERRAL_KEY);
const bannerOpen = () => reopened || read() === null;

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Analytics. null = not decided yet (also on the server). */
export function useConsent(): Consent {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** The 30-day `ref` cookie. null = not decided yet (also on the server). */
export function useReferralConsent(): Consent {
  return useSyncExternalStore(subscribe, readReferral, () => null);
}

/** True until the visitor decided, and again after `reopenConsent`. */
export function useConsentBannerOpen(): boolean {
  return useSyncExternalStore(subscribe, bannerOpen, () => true);
}

export function reopenConsent() {
  reopened = true;
  window.dispatchEvent(new Event(EVENT));
}

export function saveConsent(choice: ConsentChoice) {
  writeChoice(KEY, choice.analytics ? "granted" : "denied");
  writeChoice(REFERRAL_KEY, choice.referral ? "granted" : "denied");
  if (!choice.analytics) revokeAnalytics();
  reopened = false;
  setMapsConsent(choice.maps);
  window.dispatchEvent(new Event(EVENT));
}

/** Stops further measurement and removes the GA cookies of this site. */
function revokeAnalytics() {
  const w = window as unknown as Record<string, unknown>;
  if (GA_ID) w[`ga-disable-${GA_ID}`] = true;
  // GA sets its cookies on the registrable domain (.example.com), not on the host: a cookie is only removed
  // when the domain matches, so try the host and every parent domain.
  const labels = window.location.hostname.split(".");
  const domains = ["", ...labels.slice(0, -1).map((_, i) => `; domain=.${labels.slice(i).join(".")}`)];
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0]?.trim();
    if (name && (name === "_ga" || name.startsWith("_ga_"))) {
      for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
  }
}
