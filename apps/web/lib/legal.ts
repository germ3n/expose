import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const LEGAL_DOCS = ["imprint", "privacy", "terms", "withdrawal"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];

const DIR = path.join(process.cwd(), "content", "legal");

/** Passages between `<!-- if:NAME -->` and `<!-- endif -->` are shown only for a service that is switched on. */
const ENABLED: Record<string, boolean> = {
  turnstile: !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  apple: process.env.NEXT_PUBLIC_APPLE_SIGNIN === "1",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_SIGNIN === "1",
};
const CONDITIONAL = /<!-- if:(\w+) -->\n?([\s\S]*?)<!-- endif -->\n?/g;

/**
 * Legal text as Markdown from content/legal/<locale>/<doc>.md (read at build time: the pages are static).
 * Locales without their own file get the English one. The leading title and draft note of the file are dropped,
 * the page shows its own. Passages about a service that is not switched on are left out (see ENABLED).
 */
export function loadLegal(doc: LegalDoc, locale: string): { markdown: string; fallback: boolean } {
  const own = path.join(DIR, locale, `${doc}.md`);
  const fallback = !existsSync(own);
  const raw = readFileSync(fallback ? path.join(DIR, "en", `${doc}.md`) : own, "utf8");
  const lines = raw.split("\n");
  let i = 0;
  while (i < lines.length && (lines[i].startsWith("# ") || lines[i].startsWith(">") || !lines[i].trim())) i++;
  const markdown = lines.slice(i).join("\n").replace(CONDITIONAL, (_, name: string, body: string) => (ENABLED[name] ? body : ""));
  return { markdown, fallback };
}
