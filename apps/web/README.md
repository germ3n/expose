# eventdraft.app web

Front end of the planning-packet generator for weddings, celebrations and other events: marketing site, account
area, the six-step wizard (the event, venue & photos, guests & seating, plan & texts, layout, review & buy), the live
A4 preview, the public RSVP page `/rsvp/[token]` for guests, and the `/render/[id]` page that the API's Chromium turns
into the print-ready PDF.

Next.js 16 (App Router), Tailwind 4, shadcn/ui, next-intl (de/en/es).

```bash
npm install
npm run dev            # /api proxied to API_URL (default http://localhost:8000): start apps/api first
npm run check          # typecheck + lint + i18n:check + vitest (tests/seating.test.ts covers the seating chart)
npm run build
npm run e2e            # Cypress against a local stack (cypress/stack.sh)
```

There is no in-process mock API any more: the dev server always talks to the real backend, which runs on fakes when
no keys are set (see `apps/api/README.md`).

See `COMPONENTS.md` (component register, mandatory) and `.env.example`.

**Naming.** The product used to generate real-estate brochures ("exposés") and then holiday-rental welcome books.
Types, components and API paths are still called `expose` (`ExposeDocument`, `lib/expose/*`, `/api/exposes/{id}`,
`xp-*` CSS classes): one exposé is one event / one planning packet. Data model: `ExposeData`, `Guest`, `RsvpEvent` in
`lib/types.ts` (mirror `apps/api/app/schemas.py` `ExposeData`, `GuestOut`, `RsvpEventOut`); page list: `PageSpec`
in `lib/expose/model.ts`; seating chart: `lib/expose/seating.ts`.

**Guests and RSVP.** Step 3 (`components/wizard/StepGuests.tsx`) edits the guest list through its own endpoints
(`api.guests`/`addGuests`/`updateGuest`/`deleteGuest` in `lib/api.ts`), not through the autosaved packet data, so
it stays editable after the packet is locked. Pasting a list takes one guest per line, "Name, Group" (comma,
semicolon or tab), and "+N" after the name for N companions (max 5). With an active plan the step creates the RSVP link
(`PUT /exposes/{id}/rsvp-link`); guests answer on `app/[locale]/(marketing)/rsvp/[token]/page.tsx`
(`components/common/RsvpForm.tsx`, captcha via `useCaptcha("rsvp")`, `noindex`). The page shows a one-line privacy
note (`messages/*.json` `rsvp.privacy`) that does not link the privacy policy yet; see the TODOs in
`content/legal/*/privacy.md` section 7.

Legal pages are Markdown in `content/legal/<locale>/{imprint,privacy,terms,withdrawal}.md` (read by `lib/legal.ts`
at build time; passages between `<!-- if:NAME -->` and `<!-- endif -->` appear only when that service is switched on:
`turnstile`, `friendly`, `apple`, `facebook`). They are drafts for legal review.

## Environment (build time)

| Variable | Effect |
|---|---|
| `API_URL` | target of the `/api` rewrite and of server-side fetches (also read at runtime) |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME` | public base URL (metadata, hreflang) and brand name; defaults `https://eventdraft.app` / `eventdraft.app` (`lib/site-config.ts`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | interactive map in the wizard and the static map in the packet; without it a stylised placeholder map. In the browser Google is contacted only after consent (`lib/maps-consent.ts`). The RSVP page has no map |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4, loads only after consent (the consent banner also shows on the RSVP page) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_FRIENDLY_SITEKEY`, `NEXT_PUBLIC_FRIENDLY_EU`, `NEXT_PUBLIC_CAPTCHA_PROVIDER` | bot check on sign-up, sign-in, password reset, support form and the RSVP page |
| `NEXT_PUBLIC_APPLE_SIGNIN=1`, `NEXT_PUBLIC_FACEBOOK_SIGNIN=1` | show the Apple / Facebook buttons (the API needs the matching credentials) |

## Docker / deployment

```bash
docker build -t eventdraft-web \
  --build-arg API_URL=https://api.internal.example \
  --build-arg NEXT_PUBLIC_APP_URL=https://eventdraft.app \
  --build-arg NEXT_PUBLIC_GOOGLE_MAPS_KEY=... .
docker run -p 3000:3000 eventdraft-web   # honors PORT (Cloud Run)
```

`NEXT_PUBLIC_*` and the `/api` rewrite target are baked in at build time. Behind a load balancer, route `/api/*` to the API service and everything else to this one; the rewrite then only acts as a fallback. `API_URL` is also read at runtime for server-side fetches. Production builds are made by `deploy/deploy.sh` (it does not pass `NEXT_PUBLIC_APP_NAME`, so the default from `lib/site-config.ts` applies).
