/** Only allow same-site relative paths as redirect targets (no open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/wizard/new"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
