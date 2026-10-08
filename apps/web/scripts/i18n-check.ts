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
process.exit(failed ? 1 : 0);
