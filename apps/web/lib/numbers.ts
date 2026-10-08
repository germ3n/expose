/**
 * Parse user input like "1.250.000", "1,250,000.50", "120,5" or "120.5".
 * Returns null for empty input and NaN-free numbers otherwise; undefined when invalid.
 */
export function parseNumber(input: string | number | null | undefined): number | null | undefined {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") return Number.isFinite(input) ? input : undefined;
  let s = input.trim().replace(/\s/g, "");
  if (s === "") return null;
  if (!/^[-+]?[\d.,]+$/.test(s)) return undefined;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    // the later separator is the decimal separator
    const dec = lastDot > lastComma ? "." : ",";
    const thousand = dec === "." ? "," : ".";
    s = s.split(thousand).join("").replace(dec, ".");
  } else if (lastComma >= 0) {
    // several commas = thousands separators ("1,250,000"); a single comma is the decimal comma
    const parts = s.split(",");
    s = parts.length > 2 ? parts.join("") : s.replace(",", ".");
  } else if (lastDot >= 0) {
    const parts = s.split(".");
    // "1.250.000" and "250.000" are thousands (German style); "120.5" is a decimal
    const groupsOfThree = parts.slice(1).every((p) => p.length === 3);
    if (parts.length > 2 || (groupsOfThree && /^[1-9]\d{0,2}$/.test(parts[0]))) s = parts.join("");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

export function numberToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}
