# traveldraft.app API

Backend of the travel-guide generator: a traveller (or a business such as a travel agency preparing a trip for a
client) enters the facts of a trip or imports them from a PDF (booking confirmations, an itinerary, notes), the API
geocodes the accommodation and finds places nearby, an AI model extracts data from the PDF, writes the plan (day
plans, places with map links, key phrases, safety tips, packing list, budget split) and the texts, and Chromium
renders the print-ready PDF field guide. Payment via Stripe (€30 net per guide, the first one free, plus
subscriptions); a guide is locked after its first download.

FastAPI + SQLAlchemy 2 + Alembic, MySQL 8. Contract: `/docs/API.md`, architecture: `/docs/TECH.md`.
Without any API keys everything runs on fakes (AI, Google Maps, Stripe, Google login, PDF rendering, mail to log).

**Naming.** The product was a real-estate brochure ("exposé") generator, then a holiday-rental welcome-book
generator, then an event planning-packet generator (eventdraft.app) before. The table and the API paths are still
called `exposes` (`/api/exposes/{id}`, `app/services/exposes.py`, model `Expose`, settings such as
`EXPOSES_PER_HOUR`, `FREE_EXPOSES_PER_USER`): **one row = one trip / one travel guide**. Likewise `broker_profiles`
holds the profile (name, company, contact data, logo shown on the contact page), `prompts/brochure.md` is the design
language and the download is named `expose-<id>.pdf`. These names are kept on purpose; do not rename them piecemeal.

## Run locally

```bash
cd apps/api
cp .env.example .env                     # optional
uv sync                                  # Python 3.12+, installs into .venv
docker compose -f ../../docker-compose.yml up -d db     # MySQL 8 (DB_PORT=3307 if 3306 is taken)
uv run alembic upgrade head              # creates tables + seeds plans (starter/pro/ultra, prices TBD)
uv run uvicorn app.main:app --reload     # http://localhost:8000/api/docs
```

Quick start without MySQL: `DATABASE_URL=sqlite:///./dev.db`.
Everything in Docker: `docker compose up` in the repo root (db + api on :8000).

The web app proxies `/api/*` to `:8000` so cookies stay first-party. Fake Stripe: `POST /api/exposes/{id}/checkout`
returns a URL on `/api/dev/stripe/checkout/...`; opening it simulates the paid webhook and redirects back.
Plans have no quota/price yet (TBD): `uv run python -m app.cli set-plan starter --quota 5 --price-month-cents 1900`.

## Domain

- **Trip data** (`exposes.data`, schema `ExposeData` in `app/schemas.py`):
  - the trip: `title` ("Ten days in Portugal"), `destination`, `start_date` (ISO), `days` (1-60), `travellers`
    (1-50), `style` (budget, comfort, luxury, family, adventure, culture, relax), `pace` (relaxed, balanced, packed),
    `interests`, `budget`, `currency` (EUR, GBP, USD, CHF), `stay_name` and `address` (the accommodation, or the
    destination's centre);
  - `key_dates`: bookings and reminders (`date`, `label`: flight out, check-in, a tour, the train back; up to 20);
  - **sensitive, Art. 9 GDPR:** `dietary` and `mobility` (free text, up to 300 characters each) and
    `sensitive_consent`. Without `sensitive_consent` the API drops both fields on every PATCH, and unticking the
    consent deletes them (`services/exposes.py` `SENSITIVE`). They are never printed, never sent for the texts
    (`services/texts.py` `PRIVATE_FIELDS`) and reach the AI only for the plan, and only with consent
    (`services/plan.py` `facts()`). The PDF extraction schema has no such fields;
  - the plan, written by the AI and then edited by hand: `day_plans` (`title`, `date`, `plan` with one stop per line,
    `tip`; up to 60), `places` (`name`, `day`, `note`; up to 80; printed with a Google Maps search link),
    `phrases` (`phrase`, `translation`, `pronunciation`; up to 40), `safety` (up to 20 lines), `packing` (`item`,
    `category`, `packed`; up to 80), `budget_split` (`category`, `percent`, `note`; up to 16; scaled to 100 %).

  `field_sources` records where each value came from (`pdf`, `manual`, `ai`); manual values are never overwritten by
  an import. `hide_address` (on the row, not in `data`) drops street and number from the printed guide and the AI
  texts.
- **Regions** (`regions/{AU,DE,ES,GB,US}.json`): currency and required/optional fields (`missing_required` in the API
  response). Required everywhere: `title`, `destination`, `days`.
- **Files** (`expose_files.kind`): `photo` (one is the cover; photos of the destination or the accommodation),
  `floorplan` (legacy kind, still accepted), `source_pdf` (uploaded booking confirmation or itinerary; up to
  `PDF_IMPORT_MAX_IMAGES` pictures from it become photos when the guide has none yet), `footer_logo`, and `render`
  (the PDF stored at the first download and served unchanged on every re-download).
- **Nearby places** (`app/integrations/google_maps.py`): Geocoding API, then Places API (New) Nearby Search per
  category `sights`, `museums`, `food` (restaurants), `cafes` (cafés, bakeries), `nature` (parks, beaches, hiking
  areas, gardens), `transit`, `pharmacy` (pharmacies, hospitals) (`LOCATION_RADIUS_M`, default 3000 m;
  `LOCATION_RESULTS_PER_CATEGORY`, default 3; at most `MAX_LOCATION_ANALYSES` runs per guide). Travellers can add and
  remove items by hand.
- **Plan** (`services/plan.py`, job `plan`, `POST /exposes/{id}/plan/generate` in `app/routers/trips.py`): one model
  call (`ai.generate_plan`, structured output `PlanDraft` in `app/plan_schema.py`) that writes `day_plans`, `places`,
  `phrases`, `safety`, `packing` and `budget_split`; days get their dates from `start_date`. A new plan replaces those
  lists (manual edits included) and leaves everything else alone. Needs `destination` and `days` (422
  `plan_needs_basics`), an editable guide, and counts against the AI job limits; at most `MAX_PLANS` (10) per guide
  (429 `plan_limit_reached`).
- **Texts** (`expose_texts`, `TextGenerateIn.kind`): `welcome` (the introduction; may look at up to `TEXT_PHOTOS_MAX`
  photos), `location` (text about the accommodation and its area from the nearby places), `contact` (the line on the
  contact page). A manually edited text is only overwritten with `force=true`.
- **Status:** `draft` → `purchased` (paid, free allowance or plan quota) → `downloaded` (first PDF download; the
  guide is locked, `409 expose_locked` on edits and on plan generation). `POST /exposes/{id}/duplicate` makes an
  editable copy that counts as a new guide.

### Endpoints

All under `/api`. The guest-list and RSVP routes of the event product (`/exposes/{id}/guests`,
`/exposes/{id}/rsvp-link`, `/rsvp/{token}`) are gone, together with `app/routers/events.py` and
`app/services/guests.py`.

| Area | Routes (router) |
|---|---|
| Auth and account | `POST /auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me`, `POST /auth/verify-email`, `/auth/resend-verification`, `/auth/forgot-password`, `/auth/reset-password`, Google/Apple/Facebook `start` + `callback`, `GET /account/export`, `DELETE /account` (`auth.py`) |
| Profile | `GET/PATCH /profile`, `POST/GET /profile/logo`, `POST/GET /profile/photo` (`profile.py`) |
| Guides | `GET/POST /exposes`, `GET/PATCH/DELETE /exposes/{id}`, `POST /exposes/{id}/duplicate` (`exposes.py`) |
| Import and area | `POST /exposes/{id}/source-pdf` (job), `POST /exposes/{id}/location/analyze` (job), `POST/DELETE /exposes/{id}/location/items[/{item_id}]` (`exposes.py`) |
| Plan | `POST /exposes/{id}/plan/generate` (job; `trips.py`) |
| Texts and design | `POST /exposes/{id}/texts/generate` (job), `POST /exposes/{id}/design`, `/design/options`, `/design/select`, `GET /design/palettes` (`exposes.py`) |
| Files | `POST/PATCH /exposes/{id}/files`, `DELETE /exposes/{id}/files/{file_id}`, `GET /files/{file_id}`, `PUT/DELETE /exposes/{id}/footer-logo`, `GET /exposes/{id}/brand/{which}` (`exposes.py`) |
| Preview, purchase, download | `GET /exposes/{id}/preview`, `GET /exposes/{id}/render-data`, `POST /exposes/{id}/checkout`, `POST/GET /exposes/{id}/download`, `POST /exposes/{id}/html-export` (`exposes.py`) |
| Billing | `GET /billing/plans`, `POST /billing/subscribe`, `/billing/change-plan`, `/billing/cancel`, `/billing/resume`, `/billing/portal`, `GET /billing/invoices`, `GET /billing/invoices/{id}/pdf`, `POST /webhooks/stripe` (`misc.py`) |
| Misc | `GET /health`, `GET /regions/{code}`, `GET /jobs/{job_id}`, `GET/POST /affiliate`, `POST /support` (`misc.py`) |
| Internal (worker only) | `POST /internal/jobs/{job_id}/run`, `POST /internal/render` (`internal.py`); `e2e.py` only with the e2e hooks enabled |

### What goes to the AI model

- PDF extraction (`services/extraction.py`, job `extract_pdf`): the text of the first 30 pages, cut to 60,000
  characters, with e-mail addresses, IBANs and phone numbers blanked by `services/redact.py`. Scanned PDFs without
  text send images of the first 4 pages instead (not redacted). Names, booking and flight numbers in the document go
  through. The schema (`app/extraction_schema.py` `ExtractedData`) only asks for title, destination, dates, days,
  travellers, accommodation, address and bookings.
- Plan (`services/plan.py` `facts()`): the trip data without the plan lists and without `sensitive_consent`, the
  address reduced to `city` and `country`, and `dietary` / `mobility` **only when `sensitive_consent` is set**.
- Texts (`services/texts.py`, jobs `text_welcome|text_location|text_contact`): the trip data **without**
  `PRIVATE_FIELDS` (the plan lists, `dietary`, `mobility`, `sensitive_consent`), street and number dropped when
  `hide_address` is set, the profile's name and company, nearby places, and photos for `welcome`.
- Design (`services/design.py` `build_brief`): travel style, interests, destination, language, brand colour, photo
  count.

### Prompts (`prompts/`, versions in `app/services/prompts.py` `PROMPT_VERSIONS`)

| File | Used for |
|---|---|
| `system.v1.md` | system prompt of the text jobs (language, tone) |
| `welcome.v1.md`, `welcome_photos.v1.md` | the introduction; the photo note is added when photos are sent |
| `location.v1.md` | text about the accommodation and its area |
| `contact.v1.md` | contact-page line |
| `plan_system.v1.md`, `plan.v1.md` | the plan: travel-planner persona and hard rules (no invented addresses, prices or opening hours), then the facts as JSON |
| `extract.v1.md` | structured extraction from an uploaded PDF (`app/extraction_schema.py` `ExtractedData`) |
| `design.v1.md` + `brochure.md` | generated designs (design language; `{{FONT_CATALOG}}`/`{{DIRECTIONS}}` are filled in) |

Changing a prompt's meaning: add a new version file and bump `PROMPT_VERSIONS` (stored with every text).

### Removed with the switch to travel guides

- The event fields (event type, hosts, times, guests, vibe, venue, table size, vendors, timeline, run-of-show,
  vendor inquiries), the guest list, the RSVP link and the seating chart (migration `0010_travel_guides` drops
  `event_guests` and `exposes.rsvp_token`).
- Earlier: the listing-URL import (`URL_IMPORTS_MAX_PER_EXPOSE` and `URL_IMPORT_MAX_IMAGES` are still declared in
  `app/config.py` but unused) and the welcome-book fields.

## Real integrations (set the key, the fake is replaced automatically)

| Variable | Effect |
|---|---|
| `OPENAI_API_KEY`, `OPENAI_MODEL_EXTRACT`, `OPENAI_MODEL_TEXT` | structured PDF extraction, plan and text generation (the provider named in the privacy policy) |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL_EXTRACT`, `ANTHROPIC_MODEL_TEXT` | same, with Claude (default model `claude-opus-5-5`; `claude-sonnet-5-5` / `claude-haiku-5-5` are cheaper) |
| `AI_PROVIDER=openai\|anthropic` | pick the provider; empty = whichever key is set, OpenAI first if both |
| `SHORT_TEXT_MODEL` | model for the short texts (accommodation text, contact line); empty = the text model |
| `DESIGN_MODEL` | model for design generation with either provider; empty = the text model |
| `GOOGLE_MAPS_API_KEY` | Geocoding + Places (New) Nearby Search |
| `GOOGLE_CLIENT_ID/SECRET` | Google OIDC (callback: `{API_PUBLIC_URL}/api/auth/google/callback`) |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | Sign in with Apple (all four); the web app shows the button with `NEXT_PUBLIC_APPLE_SIGNIN=1` |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Facebook Login; the web app shows the button with `NEXT_PUBLIC_FACEBOOK_SIGNIN=1` |
| `TURNSTILE_SECRET_KEY` / `FRIENDLY_CAPTCHA_API_KEY`, `FRIENDLY_CAPTCHA_SITEKEY`, `FRIENDLY_CAPTCHA_EU` | bot check on sign-up, sign-in, password reset, and the support form; `CAPTCHA_PROVIDER` forces one when both are set |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout, portal, webhooks (also set plan `stripe_price_id_*` in table `plans`); `EXPOSE_PRICE_CENTS` (default 3000 = €30 net) or `STRIPE_PRICE_ID_EXPOSE` for a single guide; `STRIPE_REQUIRE_TOS` adds Stripe's terms checkbox to the single-guide checkout |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | operator notifications about sign-ups and payments (account id only unless `TELEGRAM_SHOW_EMAIL=true`) |
| `PDF_RENDERER=playwright\|remote` | `playwright`: Chromium renders `WEB_INTERNAL_URL/render/{id}?token=` (`uv sync --extra render && uv run playwright install chromium`); `remote`: calls the worker's `/internal/render` (`WORKER_URL`) |
| `STORAGE_BACKEND=gcs`, `GCS_BUCKET` | Cloud Storage (`uv sync --extra gcp`; credentials via ADC) |
| `MAIL_BACKEND=smtp`, `SMTP_*` | real mail; default prints mails to the log |
| `TASK_QUEUE=thread\|inline\|cloud_tasks` | `cloud_tasks` needs `GCP_PROJECT`, `GCP_LOCATION`, `CLOUD_TASKS_QUEUE`, `WORKER_URL`, `TASKS_SERVICE_ACCOUNT` |
| `SERVICE_ROLE=api\|worker\|all` | `worker`/`all` mount `/internal/*` (job runner, PDF render); production API runs as `api` |
| `APP_NAME`, `APP_DOMAIN` | brand name in mails, invoices and the API docs, and the mail domain (default `traveldraft.app`); the web app uses `NEXT_PUBLIC_APP_NAME` / `lib/site-config.ts` |
| `REQUIRE_EMAIL_VERIFICATION` | default on: the API answers 403 `email_not_verified` for unconfirmed accounts (all routes except me, logout, verify/resend, delete account, support). Dev: the link is printed in the log |
| `SUPPORT_EMAIL` | mailbox that receives the support form (default `support@APP_DOMAIN`); messages are also stored in `support_messages` |
| `SIGNUP_MAX_PER_IP`, `SIGNUP_WINDOW_HOURS` | new accounts per client address in a rolling window (default 5 in 12 h, 0 = off); needs a correct `TRUSTED_PROXY_HOPS` |
| `AI_JOBS_MAX_CONCURRENT`, `AI_JOBS_PER_HOUR`, `AI_JOBS_PER_DAY` | per account, across all guides: jobs that call the AI model (texts, plan, PDF extraction). Default 3 at once, 6 per minute, 30 per hour, 120 per day (rolling; `AI_JOBS_PER_MINUTE`); 0 = off. Over the limit: 429 `ai_rate_limited` |
| `EXPOSES_PER_HOUR`, `EXPOSES_PER_DAY` | new guides per account, duplicates included (default 20 / 60, 0 = off). Over the limit: 429 `expose_rate_limited` |
| `TEXT_PHOTOS_MAX` | photos sent with the introduction prompt (default 8, 0 = facts only) |
| `PDF_IMPORT_MAX_IMAGES` | pictures taken over from an uploaded PDF (default 20, 0 = none) |
| `LOCATION_RADIUS_M`, `LOCATION_RESULTS_PER_CATEGORY`, `MAX_LOCATION_ANALYSES` | area search around the accommodation (default 3000 m, 3 per category, 2 runs per guide) |
| `FREE_EXPOSES_PER_USER`, `REFERRAL_*` | free guides per account (default 1) and referral rewards |
| `TRUSTED_PROXY_HOPS` | X-Forwarded-For entries (from the right) added by our load balancer; 2 behind the Google LB. Used for rate limiting |

Retention (`app/services/cleanup.py`): `INACTIVITY_MONTHS` (6) without login → warning mail → deletion after
`INACTIVITY_WARNING_DAYS` (30); subscribers: deletion `GRACE_DAYS` (30) after the subscription ended, reminder
`SUBSCRIPTION_REMINDER_DAYS_BEFORE_DELETION` (7) days before; account deletion purges every guide, which cascades to
its files, texts and location results; orders/invoices of deleted accounts are kept
`BILLING_RETENTION_YEARS` (10), support messages `SUPPORT_RETENTION_DAYS` (365); rate-limit counters are purged
after 2 days. Unticking `sensitive_consent` deletes `dietary` and `mobility` at once. The legal texts (`apps/web/content/legal/`) quote these
values: update them together.

## Tests, schema, jobs

```bash
uv run pytest                                  # SQLite, all fakes (tests/test_trips.py: plan and consent)
TEST_DATABASE_URL="mysql+pymysql://expose:expose@127.0.0.1:3306/expose?charset=utf8mb4" uv run pytest   # against MySQL
uv run python scripts/export_openapi.py        # writes openapi.json
uv run python -m app.cli cleanup               # daily retention job (Cloud Scheduler), idempotent
uv run alembic revision --autogenerate -m "..."
```

Latest migration: `0010_travel_guides` (drops `event_guests` and `exposes.rsvp_token`). It does not touch
`exposes.data`; guides created as event packets keep their old keys, which `ExposeData` ignores.

## Layout

`app/routers` (HTTP; `trips.py` holds the plan) -> `app/services` (logic; `plan.py`) ->
`app/repositories` (queries); `app/integrations` (one interface plus real and fake implementation each, chosen in
`registry.py`); `prompts/` (versioned prompt templates); `regions/*.json` (per-country fields and defaults).
