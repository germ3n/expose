/**
 * One consent choice in localStorage, stored with the time it was made ("granted|1760000000000").
 * A choice older than CONSENT_MAX_AGE counts as not made, so the visitor is asked again.
 */
export type Choice = "granted" | "denied";

const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export function readChoice(key: string): Choice | null {
  try {
    const [value, at] = (window.localStorage.getItem(key) ?? "").split("|");
    if (value !== "granted" && value !== "denied") return null;
    return Date.now() - Number(at) < CONSENT_MAX_AGE_MS ? value : null; // no or old timestamp: ask again
  } catch {
    return null;
  }
}

/** Returns false when storage is blocked: the choice then only lasts for this page view. */
export function writeChoice(key: string, value: Choice | null): boolean {
  try {
    if (value) window.localStorage.setItem(key, `${value}|${Date.now()}`);
    else window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
