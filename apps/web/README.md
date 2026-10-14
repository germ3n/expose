# traveldraft.app web

Front end of the travel-guide generator (personalised itineraries and field guides as PDF): marketing site, account
area, the six-step wizard (1 The trip, 2 Stay & photos, 3 Day plans, 4 Texts, 5 Layout, 6 Review & buy), the live A4
preview, and the `/render/[id]` page that the API's Chromium turns into the print-ready PDF.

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

**Naming.** The product used to generate real-estate brochures ("exposés"), then holiday-rental welcome books, then
event planning packets (eventdraft.app). Types, components and API paths are still called `expose` (`ExposeDocument`,
`lib/expose/*`, `/api/exposes/{id}`, `xp-*` CSS classes): one exposé is one trip / one travel guide. Data model:
`ExposeData` in `lib/types.ts` (mirrors `apps/api/app/schemas.py` `ExposeData`); page list: `PageSpec` in
`lib/expose/model.ts` (cover, description, facts, day, budget, location, places, phrases, safety, packing, gallery,
contact, plus the rhythm pages statement/photo/opener); Google Maps search link per place: `mapUrl` in the same file.

**Wizard.** `components/wizard/StepContent.tsx` maps the steps: 1 `StepData` (destination, dates, travellers,
style, pace, interests, budget, bookings, PDF import, and the optional dietary needs and mobility behind the
`sensitive_consent` checkbox), 2 `StepLocation` (+`StepImages`: accommodation, area search, photos), 3 `StepPlan`
(AI day plans, places, phrases, safety tips, packing list, budget split; `POST /exposes/{id}/plan/generate`),
4 `StepTexts`, 5 `StepDesign`, 6 `StepReview`. Dietary needs and mobility are health data (Art. 9 GDPR): the API
drops them without consent and deletes them when the box is unticked; they are never printed.

Legal pages are Markdown in `content/legal/<locale>/{imprint,privacy,terms,withdrawal}.md` (read by `lib/legal.ts`
at build time; passages between `<!-- if:NAME -->` and `<!-- endif -->` appear only when that service is switched on:
`turnstile`, `friendly`, `apple`, `facebook`). They are drafts for legal review; the privacy policy (section 7) and
the terms (§§ 8, 9) describe the consent for dietary needs and mobility, so update them when that flow changes.

## Environment (build time)

| Variable | Effect |
|---|---|
| `API_URL` | target of the `/api` rewrite and of server-side fetches (also read at runtime) |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME` | public base URL (metadata, hreflang) and brand name; defaults `https://traveldraft.app` / `traveldraft.app` (`lib/site-config.ts`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | interactive map in the wizard and the static map in the guide; without it a stylised placeholder map. In the browser Google is contacted only after consent (`lib/maps-consent.ts`) |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4, loads only after consent |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_FRIENDLY_SITEKEY`, `NEXT_PUBLIC_FRIENDLY_EU`, `NEXT_PUBLIC_CAPTCHA_PROVIDER` | bot check on sign-up, sign-in, password reset and the support form |
| `NEXT_PUBLIC_APPLE_SIGNIN=1`, `NEXT_PUBLIC_FACEBOOK_SIGNIN=1` | show the Apple / Facebook buttons (the API needs the matching credentials) |

## Docker / deployment

```bash
docker build -t traveldraft-web \
  --build-arg API_URL=https://api.internal.example \
  --build-arg NEXT_PUBLIC_APP_URL=https://traveldraft.app \
  --build-arg NEXT_PUBLIC_GOOGLE_MAPS_KEY=... .
docker run -p 3000:3000 traveldraft-web   # honors PORT (Cloud Run)
```

`NEXT_PUBLIC_*` and the `/api` rewrite target are baked in at build time. Behind a load balancer, route `/api/*` to the API service and everything else to this one; the rewrite then only acts as a fallback. `API_URL` is also read at runtime for server-side fetches. Production builds are made by `deploy/deploy.sh` (it does not pass `NEXT_PUBLIC_APP_NAME`, so the default from `lib/site-config.ts` applies).
