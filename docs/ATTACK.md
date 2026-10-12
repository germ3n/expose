# Attack Summary — homepage.gs (expose.ai)

**Engagement:** homepage.gs · **Date:** 2026-10-12 · **Scope:** `homepage.gs` + `*.homepage.gs` (authorized)
**Phases run:** recon + full unauthenticated hunt battery
**Tooling:** curl / dig / openssl + Burp MCP available

> ⚠️ **Headline:** No confirmed vulnerabilities on the unauthenticated surface. The app is well-built — input validation, auth, CSRF, CORS, and redirect handling all held up. Findings below are **Low / Informational hardening items only**. The high-impact surface (render pipeline, billing, IDOR, AI prompt-injection) is **behind authentication and was not reachable** — no test account was provided.

---

## Target
AI real-estate *Exposé* generator. **Next.js** (App Router, Turbopack) on **Google Cloud** (Google Frontend). i18n de/en/es. Custom email+password auth + Google OAuth. Single host (`www` aliases apex; no other subdomains resolve). API is path-based under `/api/*`.

## What was tested (and held up)

| Vuln class | Target | Result |
|------------|--------|--------|
| **Open redirect** | `next` param (login + OAuth start) | ✅ Mitigated — client validator rejects `//`, `\`, non-`/` prefixes; OAuth `redirect_uri` hardcoded |
| **SQL injection** | `/api/auth/login` email/password | ✅ Blocked — `422 validation_error` before any query |
| **NoSQL injection** | `/api/auth/login` (`$ne`,`$gt`,arrays) | ✅ Blocked — non-string operands rejected by schema |
| **Auth user-enumeration** | login / forgot-password / register | ✅ Not present — generic `401`; forgot returns uniform `204` |
| **CSRF** | `/api/auth/*` | ✅ Origin allowlist enforced (wrong origin → `403 csrf_origin_mismatch`) |
| **CORS** | `/api/*` | ✅ No arbitrary-origin reflection; cross-origin credentialed reads blocked |
| **Reflected XSS** | `next`/`token` params, 404 path | ✅ All reflections percent-encoded (href) or JSON-escaped (RSC) |
| **Info disclosure** | `.git` `.env` backups source-maps | ✅ None exposed (all 404) |

## Findings (Low / Informational hardening)

### HP-01 · Missing Content-Security-Policy — **Low**
No CSP header anywhere. Other baseline headers present (HSTS, nosniff, X-Frame-Options: SAMEORIGIN, Referrer-Policy, Permissions-Policy). No XSS sink found today, but CSP would mitigate any future one.
→ Add a strict nonce/hash-based CSP.

### HP-02 · CSRF origin check skipped when Origin header absent — **Low**
Wrong `Origin` is rejected (`403`), but a request with **no** `Origin` is processed. Browsers send `Origin` on cross-site POSTs, so practical risk is limited; a CSRF token would be stronger.
→ Treat missing Origin as untrusted on state-changing requests, or add a synchronizer/double-submit token. Re-test on authenticated endpoints.

### HP-03 · `Access-Control-Allow-Credentials: true` sent to disallowed origins — **Info**
Emitted even when ACAO is not returned. **Not exploitable** (no ACAO reflection), hygiene only.
→ Omit the header when the origin isn't allowed.

### HP-04 · Static routes accept arbitrary HTTP methods — **Info**
`PUT`/`DELETE` to page routes return `200` (static doc served regardless of method). No state change.
→ Return `405` for unsupported methods.

### HP-05 · Google Maps API key in client bundle — **Low (unverified)**
Key embedded in `/_next/static/chunks/*.js` (value not recorded). Normal for Maps JS **if** referrer-restricted; if not, quota/billing abuse is possible.
→ Confirm the key is HTTP-referrer-restricted to `homepage.gs` and API-scoped.

## NOT tested — blocked on a test account
These are the highest-value targets and remain **open**:
- **`/render/*` + `/wizard`** — exposé render pipeline (HTML→PDF/image). Prime SSRF / local-file / template-injection surface.
- **`/billing`** — payment/subscription business logic.
- **`/dashboard`, `/profile`** — per-user objects → IDOR / broken access control.
- **AI exposé generation** — prompt-injection / LLM abuse (`ai-llm`).
- **Session management** — cookie flags, fixation, expiry (needs an authenticated session).

**Recommended next step:** provide a test account (ideally two, for IDOR cross-user checks) to unlock the authenticated hunts. Until then the unauthenticated surface is clean.

---
*Detailed evidence, payload log, and WSTG coverage in `claude-pentest-skills/engagements/homepage.gs/`.*
