import { siteConfig } from "./site-config";

/** Placeholder for the brand name in messages/<lang>.json (plain text for ICU, so no call site has to pass a value). */
export const BRAND_TOKEN = "%brand%";

/** Replaces the brand placeholder in every string of a message tree. */
export function withBrand<T>(messages: T, name: string = siteConfig.name): T {
  if (typeof messages === "string") return messages.split(BRAND_TOKEN).join(name) as T;
  if (Array.isArray(messages)) return messages.map((m) => withBrand(m, name)) as T;
  if (messages && typeof messages === "object") {
    return Object.fromEntries(Object.entries(messages).map(([k, v]) => [k, withBrand(v, name)])) as T;
  }
  return messages;
}
