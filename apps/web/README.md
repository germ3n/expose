# staydraft.app web

Front end of the welcome-book generator for holiday-rental hosts: marketing site, account area, the six-step wizard
(basics, neighbourhood, photos, texts, layout, review & buy), the live A4 preview and the `/render/[id]` page that the
API's Chromium turns into the print-ready PDF.

Next.js 16 (App Router), Tailwind 4, shadcn/ui, next-intl (de/en/es).

```bash
npm install
npm run dev            # /api proxied to API_URL (default http://localhost:8000): start apps/api first
npm run check          # typecheck + lint + i18n:check + vitest
npm run build
npm run e2e            # Cypress against a local stack (cypress/stack.sh)
```

There is no in-process mock API any more: the dev server always talks to the real backend, which runs on fakes when
no keys are set (see `apps/api/README.md`).

See `COMPONENTS.md` (component register, mandatory) and `.env.example`.

**Naming.** The product used to generate real-estate brochures ("exposés"). Types, components and API paths are
still called `expose` (`ExposeDocument`, `lib/expose/*`, `/api/exposes/{id}`, `xp-*` CSS classes): one exposé is
one welcome book. Data model: `ExposeData` in `lib/types.ts` (mirrors `apps/api/app/schemas.py`); page list:
`PageSpec` in `lib/expose/model.ts`.

Legal pages are Markdown in `content/legal/<locale>/{imprint,privacy,terms,withdrawal}.md` (read by `lib/legal.ts`
at build time; passages between `<!-- if:NAME -->` and `<!-- endif -->` appear only when that service is switched on).

## Environment (build time)

| Variable | Effect |
|---|---|
| `API_URL` | target of the `/api` rewrite and of server-side fetches (also read at runtime) |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME` | public base URL (metadata, hreflang) and brand name; defaults `https://staydraft.app` / `staydraft.app` (`lib/site-config.ts`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | interactive map in the wizard and the static map in the book; without it a stylised placeholder map. In the browser Google is contacted only after consent (`lib/maps-consent.ts`) |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4, loads only after consent |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_FRIENDLY_SITEKEY`, `NEXT_PUBLIC_FRIENDLY_EU`, `NEXT_PUBLIC_CAPTCHA_PROVIDER` | bot check on sign-up, sign-in, password reset and support form |
| `NEXT_PUBLIC_APPLE_SIGNIN=1`, `NEXT_PUBLIC_FACEBOOK_SIGNIN=1` | show the Apple / Facebook buttons (the API needs the matching credentials) |

## Docker / deployment

```bash
docker build -t staydraft-web \
  --build-arg API_URL=https://api.internal.example \
  --build-arg NEXT_PUBLIC_APP_URL=https://staydraft.app \
  --build-arg NEXT_PUBLIC_GOOGLE_MAPS_KEY=... .
docker run -p 3000:3000 staydraft-web   # honors PORT (Cloud Run)
```

`NEXT_PUBLIC_*` and the `/api` rewrite target are baked in at build time. Behind a load balancer, route `/api/*` to the API service and everything else to this one; the rewrite then only acts as a fallback. `API_URL` is also read at runtime for server-side fetches. Production builds are made by `deploy/deploy.sh`.
