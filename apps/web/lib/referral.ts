/**
 * Affiliate code of the link the visitor arrived through (/?ref=CODE).
 *
 * It is kept in memory only, which needs no consent: a sign-up in the same visit sends it along. It is written to the
 * `ref` cookie (30 days, so a later visit still counts) only after the visitor accepted the cookie banner.
 */
const CODE = /^[A-Z0-9]{6,16}$/;
const COOKIE = "ref";
let current: string | null = null;

function fromCookie(): string | null {
  const m = document.cookie.match(/(?:^|;\s*)ref=([^;]+)/);
  const v = m ? decodeURIComponent(m[1]).toUpperCase() : "";
  return CODE.test(v) ? v : null;
}

/** Call once on page load. The first code wins: an existing cookie is not replaced by a later link. */
export function captureReferral(): void {
  if (typeof window === "undefined" || current) return;
  const param = new URLSearchParams(window.location.search).get("ref")?.toUpperCase() ?? "";
  current = fromCookie() ?? (CODE.test(param) ? param : null);
}

export function getReferral(): string | null {
  return current;
}

export function persistReferral(): void {
  if (!current || fromCookie()) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${current}; Max-Age=${30 * 86400}; Path=/; SameSite=Lax${secure}`;
}

export function forgetReferralCookie(): void {
  document.cookie = `${COOKIE}=; Max-Age=0; Path=/`;
}
