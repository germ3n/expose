# Attack Summary — homepage.gs (exposé-ai.app)

**Engagement:** homepage.gs · **Date:** 2026-10-12 · **Scope:** `homepage.gs` + `*.homepage.gs` (authorized)
**Phases run:** recon → full unauthenticated hunt → full authenticated hunt (two test accounts, cross-user IDOR)
**Tooling:** curl / Burp MCP / python scripts

> **Headline:** No critical or high-severity vulnerabilities found. The application is well-built — input validation, access control, CSRF, CORS, session management, and output encoding all held up under comprehensive testing. **2 Low findings validated** after strict 6-gate quality review (4 further observations rejected as non-exploitable). The authenticated surface (IDOR, file upload, render pipeline, SSRF, LLM prompt injection, paywall bypass) was fully tested with two accounts and proved robust.

---

## Target

AI real-estate *Exposé* (property brochure) generator. **Next.js** App Router (Turbopack) on **Google Cloud** (Google Frontend). i18n de/en/es. Custom email+password auth + Google OAuth. Single host (`www` aliases apex; no other subdomains resolve). API path-based under `/api/*`. No edge WAF — all filtering is app-layer.

---

## What was tested (and held up)

### Unauthenticated Surface

| Vuln class | Target | Result |
|------------|--------|--------|
| **Open redirect** | `next` param (login + OAuth start) | Mitigated — client validator rejects `//`, `\`, non-`/` prefixes; OAuth `redirect_uri` hardcoded |
| **SQL injection** | `/api/auth/login` email/password | Blocked — `422 validation_error` before any query |
| **NoSQL injection** | `/api/auth/login` (`$ne`,`$gt`,arrays) | Blocked — non-string operands rejected by schema validation |
| **Auth user-enumeration** | login / forgot-password / register | Not present — generic `401`; forgot returns uniform `204` |
| **CSRF** | `/api/auth/*` | Origin allowlist enforced (wrong origin → `403 csrf_origin_mismatch`) |
| **CORS** | `/api/*` | No arbitrary-origin reflection; cross-origin credentialed reads blocked |
| **Reflected XSS** | `next`/`token` params, 404 path | All reflections percent-encoded (href) or JSON-escaped (RSC payload) |
| **Info disclosure** | `.git` `.env` backups source-maps | None exposed (all 404) |

### Authenticated Surface (two-account IDOR testing)

| Vuln class | Target | Result |
|------------|--------|--------|
| **IDOR (reads)** | `GET /api/exposes/{id}`, `/preview`, list scoping | Blocked — cross-user reads return `404 expose_not_found`; list endpoint returns only own exposes |
| **IDOR (writes)** | `PATCH`, `DELETE`, `/texts/generate`, `/location/analyze` | Blocked — all cross-account mutations return `404` |
| **IDOR (files/downloads)** | `/files/{id}`, `/html-export`, `/download` | Blocked — file access requires owner session (404 without); render tokens use unpredictable HMAC |
| **Owner spoofing** | `POST /api/exposes` with `user_id`/`owner_id` in body | Ignored — expose created under the calling user regardless |
| **CSRF on authed writes** | `PATCH /api/exposes/{id}` with forged Origin | Blocked — `403 csrf_origin_mismatch` |
| **Stored XSS** | Title and features with `<b>`, `<img onerror>`, `<script>` | Stored verbatim but **HTML-entity-encoded** on render (`&lt;b&gt;`); React text nodes, not `dangerouslySetInnerHTML` for user data |
| **SSTI** | Title with `{{7*7}}`, `${7*7}`, features with `{{config}}` | Rendered literally — no template evaluation on server or client |
| **SSRF** (`/import-url`) | `localhost`, `127.0.0.1`, `file://`, `gopher://`, `169.254.169.254`, `metadata.google.internal` | Two-phase validation: URL format check at submit, DNS/IP check at fetch time. All SSRF vectors rejected. Metadata URLs accepted at submit but failed at fetch (`import_url_invalid`) |
| **Prompt injection** (LLM) | Canary markers and instruction injection in title/features → `/texts/generate` | LLM well-grounded — canary markers not echoed verbatim, instruction injection not followed |
| **Paywall bypass** | `PATCH` status/locked/can_download; direct `/html-export` and `/download` on free account | Server-side enforcement — `payment_required` for free accounts; PATCH of paywall fields rejected (422) |
| **Quota bypass** | `/location/analyze` after limit reached | Properly enforced — `limit_reached` error |
| **File upload (SVG XSS)** | SVG with `<script>` to `/files` | Rejected — `422 invalid_image` (magic-byte validated, only raster images accepted) |
| **File upload (XXE)** | SVG with `<!ENTITY xxe SYSTEM "file:///etc/hostname">` | Rejected — `422 invalid_image` |
| **File upload (content-type mismatch)** | SVG disguised as PNG | Rejected — server checks actual content, not Content-Type header |
| **PDF upload (JS payload)** | PDF with `app.alert()` to `/source-pdf` | Accepted for processing but JS not executed (server-side text extraction only) |
| **PDF upload (HTML disguised)** | HTML file with `.pdf` extension | Rejected — `422 unsupported_file_type` (magic-byte check) |
| **Session cookie** | Flags and properties | Properly hardened: `HttpOnly; Secure; SameSite=lax; Max-Age=2592000` |

---

## Validated Findings

### HP-02 · CSRF origin check skipped when Origin header absent — Low (VALIDATED) -- DONE
Wrong `Origin` is rejected (`403`), but a request with **no** `Origin` is processed normally — on both auth and authenticated write endpoints (`PATCH /api/exposes/{id}`). Browsers reliably send `Origin` on cross-site POSTs, and `SameSite=lax` prevents cookie attachment, so real-world exploitability is near-zero. However, this is a genuine gap in the CSRF defense layer — if `SameSite` were ever weakened (browser bug, future `SameSite=none` requirement), the gap becomes exploitable.
→ Treat missing Origin as untrusted on state-changing requests, or add a synchronizer/double-submit CSRF token.

### HP-06 · No rate limit on LLM text generation — Low (VALIDATED) -- DONE
`POST /api/exposes/{id}/texts/generate` triggers server-side LLM inference. 5 rapid sequential calls all returned `200` with distinct `job_id` values — no rate limit, throttle, or quota. Each call provably triggers backend inference (generated text appears on the expose). An authenticated user can fire unlimited parallel LLM jobs, causing unbounded API cost to the operator.
→ Implement per-user rate limiting (e.g., max 2–3 concurrent jobs, or N calls per minute per user).

## Rejected Findings (not exploitable — noted for completeness)

| ID | Title | Why rejected |
|----|-------|-------------|
| HP-01 | Missing Content-Security-Policy | No XSS sink found to exploit the absence. Hardening recommendation only. |
| HP-03 | CORS `allow-credentials` on disallowed origins | No `Access-Control-Allow-Origin` reflected — browsers block the response regardless. Zero impact. |
| HP-04 | Static routes accept PUT/DELETE | Static page served regardless of method. No state change. Cosmetic. |
| HP-05 | Google Maps API key in client bundle | Key is HTTP-referrer-restricted (verified: Geocoding API returns `REQUEST_DENIED` with "referer restrictions" message). Expected behavior. |

---

## Notable defense-in-depth observations (not findings)

1. **SSRF `/import-url` two-phase validation:** The URL-format check at submit time is permissive (accepts `169.254.169.254`, `metadata.google.internal`), but the fetch-time check catches them. The submit-time gap means job IDs are created for invalid URLs — consider rejecting earlier to avoid resource allocation.

2. **Render token is bearer-style:** `/render/{id}?token=` is accessible without authentication — the token alone grants access. Token format is `unix_timestamp.HMAC-SHA256` (unpredictable, different per call). This appears intentional for shareable previews, but means a leaked token exposes the rendered expose content to anyone. Consider short-lived tokens or binding tokens to a session.

3. **`dangerouslySetInnerHTML` in JS bundles:** Multiple occurrences exist in the wizard/app bundles, but all appear to be Next.js framework internals (error pages, script injection). User-controlled data (title, features, texts) flows through React text nodes and is properly encoded. No exploitable sink was found.

4. **No edge WAF:** All injection payloads pass through to the application layer unfiltered. The app-layer validation is solid today, but an edge WAF would add depth against novel attack vectors.

---

## Overall Assessment

The application demonstrates strong security posture across all tested vectors:
- **Access control** is comprehensive and correctly implemented at the object level
- **Input validation** is strict (schema validation rejects malformed input before processing)
- **Output encoding** is proper (React default escaping, no unsafe innerHTML for user data)
- **Server-side checks** enforce paywall, quotas, and SSRF protections independently of client
- **Session management** follows best practices (HttpOnly, Secure, SameSite)
- **File upload** validates content by magic bytes, not just Content-Type headers

Of 6 initial findings, 4 were rejected by the 6-gate validation process as non-exploitable or expected behavior. The 2 validated findings (HP-02, HP-06) are both Low severity — no exploitable vulnerabilities of Medium or higher were found.

---
*Detailed evidence, payload log, and WSTG coverage in `claude-pentest-skills/engagements/homepage.gs/`.*
