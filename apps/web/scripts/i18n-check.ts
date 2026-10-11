/**
 * Fails (exit 1) when the message files of the languages differ in their keys.
 * Checks messages/<lang>.json (UI) and messages/expose/<lang>.json (exposé texts).
 * Also warns about empty strings and mismatching ICU placeholders.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compareMessages } from "../lib/i18n-parity";

const root = join(__dirname, "..", "messages");
const langs = ["de", "en", "es"];
const sets: { name: string; file: (l: string) => string }[] = [
  { name: "UI", file: (l) => join(root, `${l}.json`) },
  { name: "expose", file: (l) => join(root, "expose", `${l}.json`) },
];

let failed = false;
for (const set of sets) {
  const data = Object.fromEntries(langs.map((l) => [l, JSON.parse(readFileSync(set.file(l), "utf8"))]));
  const problems = compareMessages(data, "de");
  if (problems.length) {
    failed = true;
    console.error(`\n[i18n:check] ${set.name} messages differ:`);
    for (const p of problems) console.error(`  - ${p}`);
  } else {
    console.log(`[i18n:check] ${set.name}: ${langs.join(", ")} OK`);
  }
}
// the American English overlay may only override keys that exist in the British base
const base = JSON.parse(readFileSync(join(root, "expose", "en.json"), "utf8"));
const overlay = JSON.parse(readFileSync(join(root, "expose", "en-US.json"), "utf8"));
const unknown: string[] = [];
const walk = (o: Record<string, unknown>, b: Record<string, unknown> | undefined, path: string) => {
  for (const [k, v] of Object.entries(o)) {
    const bv = b?.[k];
    if (bv === undefined) unknown.push(`${path}${k}`);
    else if (v && typeof v === "object") walk(v as Record<string, unknown>, bv as Record<string, unknown>, `${path}${k}.`);
  }
};
walk(overlay, base, "");
if (unknown.length) {
  failed = true;
  console.error(`\n[i18n:check] en-US overlay has keys the base does not: ${unknown.join(", ")}`);
} else {
  console.log("[i18n:check] expose en-US overlay OK");
}
process.exit(failed ? 1 : 0);
