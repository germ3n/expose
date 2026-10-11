import { api, saveBlob } from "@/lib/api";

/**
 * Export an exposé as ONE self-contained .html file: the same document the PDF is made from (the /render route,
 * unwatermarked), with its stylesheets, the fonts it really uses and all images inlined, and without any script.
 * The API only hands out access for exposés that have been paid for (see POST /exposes/{id}/html-export).
 */

const MAX_FETCH_MS = 20_000;

async function fetchWithTimeout(url: string): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), MAX_FETCH_MS);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function toDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Font variables an exposé uses, e.g. "--font-onest": they are referenced as var(--font-x) in inline styles. */
function usedFontVars(html: string): Set<string> {
  return new Set([...html.matchAll(/var\((--font-[a-z0-9-]+)\)/gi)].map((m) => m[1]));
}

/** next/font defines each family as `.variable-class { --font-x: 'Family', 'Fallback'; }`; collect the family names. */
function usedFamilies(css: string, vars: Set<string>): Set<string> {
  const families = new Set<string>();
  for (const name of vars) {
    const re = new RegExp(`${name.replace(/[-]/g, "\\-")}\\s*:\\s*([^;}]+)`, "g");
    for (const m of css.matchAll(re)) {
      for (const f of m[1].matchAll(/['"]([^'"]+)['"]/g)) families.add(f[1]);
    }
  }
  return families;
}

/** Drop @font-face blocks of families the document never uses (the app ships 60+ families). */
function pruneFontFaces(css: string, families: Set<string>): string {
  return css.replace(/@font-face\s*\{[^}]*\}/g, (block) => {
    const m = block.match(/font-family\s*:\s*['"]?([^;'"]+)['"]?/i);
    return !m || families.has(m[1].trim()) ? block : "";
  });
}

/** Replace every url(...) of a stylesheet by a data URI (fonts, images). `base` resolves relative URLs. */
async function inlineUrls(css: string, base: string): Promise<string> {
  const found = new Map<string, string | null>();
  const urls = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => m[2]).filter((u) => !u.startsWith("data:"));
  await Promise.all(
    [...new Set(urls)].map(async (u) => {
      found.set(u, await toDataUri(new URL(u, base).toString()));
    }),
  );
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, _q, u: string) => {
    const data = found.get(u);
    return data ? `url("${data}")` : whole;
  });
}

const SCREEN_CSS = `
html{background:#e9e9ee}
body{margin:0;padding:24px 0}
.xp-doc{display:flex;flex-direction:column;align-items:center;gap:24px}
.xp-page,.x2-page{box-shadow:0 1px 3px rgba(0,0,0,.12),0 8px 24px -8px rgba(0,0,0,.2);break-after:page}
@media print{html{background:none}body{padding:0}.xp-doc{display:block}.xp-page,.x2-page{box-shadow:none}}
@page{size:A4;margin:0}
`;

export async function buildExposeHtml(renderPath: string): Promise<string> {
  const page = await fetchWithTimeout(renderPath);
  if (!page.ok) throw new Error(`render page ${page.status}`);
  const doc = new DOMParser().parseFromString(await page.text(), "text/html");
  const base = new URL(renderPath, window.location.origin).toString();

  doc.querySelectorAll("script, noscript, link[rel=preload], link[rel=modulepreload], link[rel=prefetch], link[rel=icon]").forEach((n) => n.remove());

  // stylesheets: inline, then keep only the font faces this document uses
  const sheets: string[] = [];
  const links = [...doc.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]")];
  await Promise.all(
    links.map(async (l, i) => {
      const href = new URL(l.getAttribute("href") ?? "", base).toString();
      try {
        const res = await fetchWithTimeout(href);
        sheets[i] = res.ok ? await res.text() : "";
      } catch {
        sheets[i] = "";
      }
    }),
  );
  const inlineStyles = [...doc.querySelectorAll("style")].map((s) => s.textContent ?? "").join("\n");
  const allCss = sheets.join("\n") + "\n" + inlineStyles;
  const vars = usedFontVars(doc.documentElement.outerHTML + allCss);
  const families = usedFamilies(allCss, vars);
  const styled = await Promise.all(
    sheets.map(async (css, i) => {
      const href = new URL(links[i].getAttribute("href") ?? "", base).toString();
      return inlineUrls(pruneFontFaces(css, families), href);
    }),
  );
  links.forEach((l, i) => {
    const style = doc.createElement("style");
    style.textContent = styled[i];
    l.replaceWith(style);
  });

  // images
  await Promise.all(
    [...doc.querySelectorAll<HTMLImageElement>("img[src]")].map(async (img) => {
      const src = img.getAttribute("src") ?? "";
      if (src.startsWith("data:")) return;
      const data = await toDataUri(new URL(src, base).toString());
      if (data) {
        img.setAttribute("src", data);
        img.removeAttribute("srcset");
      }
      img.removeAttribute("crossorigin");
    }),
  );

  const extra = doc.createElement("style");
  extra.textContent = SCREEN_CSS;
  doc.head.appendChild(extra);
  if (!doc.querySelector("meta[charset]")) {
    const meta = doc.createElement("meta");
    meta.setAttribute("charset", "utf-8");
    doc.head.prepend(meta);
  }
  return `<!doctype html>\n${doc.documentElement.outerHTML}`;
}

/** Entitlement check at the API, build the file in the browser, save it. */
export async function exportExposeHtml(exposeId: string, title?: string | null): Promise<void> {
  const access = await api.htmlExport(exposeId);
  const html = await buildExposeHtml(`/render/${encodeURIComponent(exposeId)}?token=${encodeURIComponent(access.token)}`);
  const stem = (title ?? "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  saveBlob(new Blob([html], { type: "text/html;charset=utf-8" }), stem ? `${stem}.html` : access.filename);
}
