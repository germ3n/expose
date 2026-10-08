/** Flatten nested message objects into dotted keys -> string values. */
export function flattenMessages(obj: unknown, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object") Object.assign(out, flattenMessages(v, key));
      else out[key] = String(v);
    }
  }
  return out;
}

function placeholders(s: string): string[] {
  return [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();
}

/**
 * Compare all languages against the reference language. Returns human-readable problems:
 * missing keys, extra keys, empty values and differing {placeholders}.
 */
export function compareMessages(byLang: Record<string, unknown>, reference: string): string[] {
  const flat = Object.fromEntries(Object.entries(byLang).map(([l, m]) => [l, flattenMessages(m)]));
  const ref = flat[reference];
  const problems: string[] = [];
  for (const [lang, msgs] of Object.entries(flat)) {
    if (lang === reference) continue;
    for (const key of Object.keys(ref)) {
      if (!(key in msgs)) problems.push(`${lang}: missing key "${key}"`);
      else {
        if (msgs[key].trim() === "") problems.push(`${lang}: empty value for "${key}"`);
        if (placeholders(msgs[key]).join() !== placeholders(ref[key]).join())
          problems.push(`${lang}: placeholders of "${key}" differ from ${reference}`);
      }
    }
    for (const key of Object.keys(msgs)) if (!(key in ref)) problems.push(`${lang}: extra key "${key}" (not in ${reference})`);
  }
  return problems;
}
