# eventdraft.app API

Backend of the planning-packet generator for weddings, celebrations and other events: an organiser (a couple or
another private person, or a business such as an event planner) enters the facts of an event or imports them from a
PDF (brief, venue offer), the API geocodes the venue and finds places nearby, an AI model extracts data from the PDF,
writes the plan (planning timeline, run-of-show, budget split, vendor inquiry templates) and the texts, the organiser
keeps a guest list (with an optional public RSVP link), and Chromium renders the print-ready PDF with a seating
chart. Payment via Stripe; a packet is locked after its first download, the guest list stays editable.

FastAPI + SQLAlchemy 2 + Alembic, MySQL 8. Contract: `/docs/API.md`, architecture: `/docs/TECH.md`.
Without any API keys everything runs on fakes (AI, Google Maps, Stripe, Google login, PDF rendering, mail to log).

**Naming.** The product was a real-estate brochure ("exposé") generator and then a holiday-rental welcome-book
generator before. The table and the API paths are still called `exposes` (`/api/exposes/{id}`,
`app/services/exposes.py`, model `Expose`, settings such as `EXPOSES_PER_HOUR`, `FREE_EXPOSES_PER_USER`): **one row
= one event / one planning packet**. Likewise `broker_profiles` holds the organiser profile (name, company, contact
data, logo shown on the contact page), `prompts/brochure.md` is the design language and the download is named
`expose-<id>.pdf`. These names are kept on purpose; do not rename them piecemeal.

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
An active plan is also what unlocks the RSVP link (see below).

## Domain

- **Packet data** (`exposes.data`, schema `ExposeData` in `app/schemas.py`):
  - the event: `title` ("Anna & Ben's wedding"), `event_type` (wedding, birthday, anniversary, corporate,
    conference, party, other), `hosts`, `date` (ISO), `start_time`, `end_time`, `guests` (expected, 1-5000),
    `budget`, `currency` (EUR, GBP, USD, CHF), `vibe` (theme, style, colours), `venue_name`, `address` (the venue),
    `table_size` (seats per table for the seating chart, 2-30, unset = 8);
  - lists the organiser fills in: `key_dates` (`date`, `label`; up to 20) and `vendors` (`VendorPref`: `category`
    venue/catering/photo/video/music/flowers/cake/attire/beauty/decor/transport/stationery/rentals/officiant/
    lodging/other, `name`, `note`, `booked`; up to 30; empty rows are stored but never printed);
  - the plan, written by the AI and then edited by hand: `timeline` (`when`, `task`, `done`; up to 60), `schedule`
    (run-of-show: `time`, `item`, `who`; up to 60), `budget_split` (`category`, `percent`, `note`; up to 16; scaled
    to 100 %), `inquiries` (vendor e-mail templates: `category`, `subject`, `body`; up to 12).

  `field_sources` records where each value came from (`pdf`, `manual`, `ai`; `web` is a leftover of the removed
  listing import); manual values are never overwritten by an import. `hide_address` (on the row, not in `data`)
  drops street and number from the printed packet and the AI texts.
- **Guests** (table `event_guests`, model `EventGuest`, migration `0008_event_guests`): one row per invited guest or
  party: `name`, `email` (optional), `group` (column `guest_group`; family, friends, colleagues, kept together at the
  tables), `plus_ones` (0-5), `dietary`, `rsvp` (`pending` | `yes` | `no`), `note`, `source` (`manual` | `rsvp`).
  They live outside `exposes.data` on purpose: the packet locks with its first download, the guest list keeps
  changing until the day. FK `expose_id` with `ON DELETE CASCADE`, so deleting a packet or an account removes its
  guests. At most 1000 guests per event (`services/guests.py` `MAX_GUESTS`), 500 per add request. Duplicating a
  packet copies the guest list with every answer reset to `pending`. Schemas: `GuestIn` (add), `GuestPatch` (partial
  update), `GuestOut` (adds `id`, `source`, `updated_at`), `GuestsIn` (`{"guests": [...]}`). `ExposeOut` carries
  `guest_list` and `rsvp_link`; the render/preview payload (`to_out(public=True)`) strips `email` and `note` from
  every guest and leaves out `rsvp_link`, so e-mail addresses are never printed.
- **RSVP link** (premium; migration `0008` adds `exposes.rsvp_token`, unique, `secrets.token_urlsafe(24)`): creating
  it needs an active plan (`billing.plan_state`, else 402 `plan_required`); asking again returns the same link;
  deleting it switches it off (answers stay; a new link gets a new token). An existing link keeps working after the
  plan ended. The public page `/rsvp/<token>` reads `RsvpEventOut` (title, type, hosts, date, start time, venue name,
  city, language, accent colour: no guest data, no street) and posts `RsvpIn` (`name`, `email`, `attending`,
  `plus_ones`, `dietary`, `note`, `captcha`). The answer updates the guest with the same e-mail address, else the
  same name (case-insensitive), else adds one with `source="rsvp"`; declining sets `plus_ones` to 0. Protected by the
  captcha (when configured) and 30 answers per client address and event per hour (`RSVP_PER_HOUR`, 429
  `rsvp_rate_limited`). No mails are sent to guests. Known gaps (see the legal drafts): the rate-limit key holds the
  raw client IP (the other limiters use `security.ip_token`), and matching by name lets anyone with the link
  overwrite another guest's answer.
- **Regions** (`regions/{AU,DE,ES,GB,US}.json`): currency and required/optional fields (`missing_required` in the API
  response). Required everywhere: `title`, `event_type`, `date`, `guests`.
- **Files** (`expose_files.kind`): `photo` (one is the cover; venue photos or a moodboard), `floorplan` (venue plan),
  `source_pdf` (uploaded brief or offer; up to `PDF_IMPORT_MAX_IMAGES` pictures from it become photos when the
  packet has none yet), `footer_logo`, and `render` (the PDF stored at the first download and served unchanged on
  every re-download; later guest-list changes do not reach it).
- **Nearby places** (`app/integrations/google_maps.py`): Geocoding API, then Places API (New) Nearby Search per
  category `lodging` (rooms for guests), `florists`, `bakeries`, `beauty` (hair and beauty), `restaurants`,
  `transit`, `parking` (`LOCATION_RADIUS_M`, default 3000 m; `LOCATION_RESULTS_PER_CATEGORY`, default 3; at most
  `MAX_LOCATION_ANALYSES` runs per packet). Photographers, DJs and caterers have no reliable Places type; the
  organiser lists them as vendor wishes. Organisers can add and remove items by hand.
- **Plan** (`services/plan.py`, job `plan`, `POST /exposes/{id}/plan/generate`): one model call
  (`ai.generate_plan`, structured output `PlanDraft` in `app/plan_schema.py`) that writes `timeline`, `schedule`,
  `budget_split` and `inquiries`; a new plan replaces those four lists (manual edits included) and leaves everything
  else alone. Needs `event_type` and `date` (422 `plan_needs_basics`), an editable packet, and counts against the AI
  job limits; at most `MAX_PLANS` (10) per event (429 `plan_limit_reached`).
- **Texts** (`expose_texts`, `TextGenerateIn.kind`): `welcome` (the introduction; may look at up to `TEXT_PHOTOS_MAX`
  photos), `location` (venue text from the nearby places), `contact` (the line on the contact page). A manually
  edited text is only overwritten with `force=true`.
- **Status:** `draft` → `purchased` (paid, free allowance or plan quota) → `downloaded` (first PDF download; the
  packet is locked, `409 expose_locked` on edits and on plan generation; the guest endpoints keep working).
  `POST /exposes/{id}/duplicate` makes an editable copy that counts as a new packet.

### Event endpoints (`app/routers/events.py`)

| Method and path | Auth | Purpose |
|---|---|---|
| `POST /exposes/{id}/plan/generate` | owner | start the plan job, returns `JobRef` |
| `GET /exposes/{id}/guests` | owner | the guest list (`GuestOut[]`) |
| `POST /exposes/{id}/guests` | owner | add one guest or a pasted list (`GuestsIn`), 201; also on downloaded packets |
| `PATCH /exposes/{id}/guests/{guest_id}` | owner | partial update (`GuestPatch`) |
| `DELETE /exposes/{id}/guests/{guest_id}` | owner | remove a guest, 204 |
| `PUT /exposes/{id}/rsvp-link` | owner, active plan | create (or return) the RSVP link, `{"path": "/rsvp/<token>"}` |
| `DELETE /exposes/{id}/rsvp-link` | owner | switch the link off, `{"path": null}` |
| `GET /rsvp/{token}` | public | `RsvpEventOut` for the RSVP page, 404 `rsvp_not_found` |
| `POST /rsvp/{token}` | public, captcha, rate limit | a guest's answer (`RsvpIn`), 204 |

### What goes to the AI model

- PDF extraction (`services/extraction.py`, job `extract_pdf`): the text of the first 30 pages, cut to 60,000
  characters, with e-mail addresses, IBANs and phone numbers blanked by `services/redact.py`. Scanned PDFs without
  text send images of the first 4 pages instead (not redacted). Names in the document go through.
- Plan (`services/plan.py` `facts()`): the packet data without the four plan lists, the address reduced to `city`
  and `country`, and from the guest list **only numbers**: invited people (guests plus plus-ones), people per group
  label, and up to 20 distinct `dietary` values. Never guest names, e-mail addresses, notes or per-guest answers.
  Group labels and dietary values are free text the organiser or guest typed, so they can still carry personal or
  Art. 9 GDPR data; the legal drafts flag this.
- Texts (`services/texts.py`, jobs `text_welcome|text_location|text_contact`): the packet data **without**
  `PRIVATE_FIELDS` (the plan lists), street and number dropped when `hide_address` is set, the organiser's name and
  company, nearby places, and photos for `welcome`. No guest data.
- Design (`services/design.py` `build_brief`): event type, expected guests, vibe, city, language, brand colour,
  photo count, floor plan yes/no.

### Prompts (`prompts/`, versions in `app/services/prompts.py` `PROMPT_VERSIONS`)

| File | Used for |
|---|---|
| `system.v1.md` | system prompt of the text jobs (language, tone) |
| `welcome.v1.md`, `welcome_photos.v1.md` | the introduction; the photo note is added when photos are sent |
| `location.v1.md` | venue text |
| `contact.v1.md` | contact-page line |
| `plan_system.v1.md`, `plan.v1.md` | the plan: planner persona and hard rules (no invented vendors or prices, role names instead of people in "who"), then the facts as JSON |
| `extract.v1.md` | structured extraction from an uploaded PDF (`app/extraction_schema.py` `ExtractedData`) |
| `design.v1.md` + `brochure.md` | generated designs (design language; `{{FONT_CATALOG}}`/`{{DIRECTIONS}}` are filled in) |

The version counter restarted at `v1` for the event prompts (the welcome-book `*.v2.md` files and
`extract_web.v1.md` were removed). Changing a prompt's meaning: add a new version file and bump `PROMPT_VERSIONS`
(stored with every text).

### Removed with the switch to events

- Listing-URL import (`services/listing_import.py`, job `import_url`, `prompts/extract_web.v1.md`). The settings
  `URL_IMPORTS_MAX_PER_EXPOSE` and `URL_IMPORT_MAX_IMAGES` are still declared in `app/config.py` but unused.
- The welcome-book fields (Wi-Fi, check-in/out, house rules, emergency number, "good to know", favourite places) and
  with them the Wi-Fi QR code and their editors in the web app.

## Real integrations (set the key, the fake is replaced automatically)

| Variable | Effect |
|---|---|
| `OPENAI_API_KEY`, `OPENAI_MODEL_EXTRACT`, `OPENAI_MODEL_TEXT` | structured PDF extraction, plan and text generation |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL_EXTRACT`, `ANTHROPIC_MODEL_TEXT` | same, with Claude (default model `claude-opus-5-5`; `claude-sonnet-5-5` / `claude-haiku-5-5` are cheaper) |
| `AI_PROVIDER=openai\|anthropic` | pick the provider; empty = whichever key is set, OpenAI first if both |
| `SHORT_TEXT_MODEL` | model for the short texts (venue text, contact line); empty = the text model |
| `DESIGN_MODEL` | model for design generation with either provider; empty = the text model |
| `GOOGLE_MAPS_API_KEY` | Geocoding + Places (New) Nearby Search |
| `GOOGLE_CLIENT_ID/SECRET` | Google OIDC (callback: `{API_PUBLIC_URL}/api/auth/google/callback`) |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | Sign in with Apple (all four); the web app shows the button with `NEXT_PUBLIC_APPLE_SIGNIN=1` |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Facebook Login; the web app shows the button with `NEXT_PUBLIC_FACEBOOK_SIGNIN=1` |
| `TURNSTILE_SECRET_KEY` / `FRIENDLY_CAPTCHA_API_KEY`, `FRIENDLY_CAPTCHA_SITEKEY`, `FRIENDLY_CAPTCHA_EU` | bot check on sign-up, sign-in, password reset, the support form and the public RSVP answer; `CAPTCHA_PROVIDER` forces one when both are set |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout, portal, webhooks (also set plan `stripe_price_id_*` in table `plans`); `EXPOSE_PRICE_CENTS` (default 3000 = €30 net) or `STRIPE_PRICE_ID_EXPOSE` for a single packet; `STRIPE_REQUIRE_TOS` adds Stripe's terms checkbox to the single-packet checkout |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | operator notifications about sign-ups and payments (account id only unless `TELEGRAM_SHOW_EMAIL=true`) |
| `PDF_RENDERER=playwright\|remote` | `playwright`: Chromium renders `WEB_INTERNAL_URL/render/{id}?token=` (`uv sync --extra render && uv run playwright install chromium`); `remote`: calls the worker's `/internal/render` (`WORKER_URL`) |
| `STORAGE_BACKEND=gcs`, `GCS_BUCKET` | Cloud Storage (`uv sync --extra gcp`; credentials via ADC) |
| `MAIL_BACKEND=smtp`, `SMTP_*` | real mail; default prints mails to the log |
| `TASK_QUEUE=thread\|inline\|cloud_tasks` | `cloud_tasks` needs `GCP_PROJECT`, `GCP_LOCATION`, `CLOUD_TASKS_QUEUE`, `WORKER_URL`, `TASKS_SERVICE_ACCOUNT` |
| `SERVICE_ROLE=api\|worker\|all` | `worker`/`all` mount `/internal/*` (job runner, PDF render); production API runs as `api` |
| `APP_NAME`, `APP_DOMAIN` | brand name in mails, invoices and the API docs, and the mail domain (default `eventdraft.app`); the web app uses `NEXT_PUBLIC_APP_NAME` / `lib/site-config.ts` |
| `REQUIRE_EMAIL_VERIFICATION` | default on: the API answers 403 `email_not_verified` for unconfirmed accounts (all routes except me, logout, verify/resend, delete account, support; the public RSVP routes need no account). Dev: the link is printed in the log |
| `SUPPORT_EMAIL` | mailbox that receives the support form (default `support@APP_DOMAIN`); messages are also stored in `support_messages` |
| `SIGNUP_MAX_PER_IP`, `SIGNUP_WINDOW_HOURS` | new accounts per client address in a rolling window (default 5 in 12 h, 0 = off); needs a correct `TRUSTED_PROXY_HOPS` |
| `AI_JOBS_MAX_CONCURRENT`, `AI_JOBS_PER_HOUR`, `AI_JOBS_PER_DAY` | per account, across all packets: jobs that call the AI model (texts, plan, PDF extraction). Default 3 at once, 6 per minute, 30 per hour, 120 per day (rolling; `AI_JOBS_PER_MINUTE`); 0 = off. Over the limit: 429 `ai_rate_limited` |
| `EXPOSES_PER_HOUR`, `EXPOSES_PER_DAY` | new packets per account, duplicates included (default 20 / 60, 0 = off). Over the limit: 429 `expose_rate_limited` |
| `TEXT_PHOTOS_MAX` | photos sent with the introduction prompt (default 8, 0 = facts only) |
| `PDF_IMPORT_MAX_IMAGES` | pictures taken over from an uploaded PDF (default 20, 0 = none) |
| `LOCATION_RADIUS_M`, `LOCATION_RESULTS_PER_CATEGORY`, `MAX_LOCATION_ANALYSES` | area search around the venue (default 3000 m, 3 per category, 2 runs per packet) |
| `FREE_EXPOSES_PER_USER`, `REFERRAL_*` | free packets per account (default 1) and referral rewards |
| `TRUSTED_PROXY_HOPS` | X-Forwarded-For entries (from the right) added by our load balancer; 2 behind the Google LB. Used for rate limiting, including the RSVP limit |

Retention (`app/services/cleanup.py`): `INACTIVITY_MONTHS` (6) without login → warning mail → deletion after
`INACTIVITY_WARNING_DAYS` (30); subscribers: deletion `GRACE_DAYS` (30) after the subscription ended, reminder
`SUBSCRIPTION_REMINDER_DAYS_BEFORE_DELETION` (7) days before; account deletion purges every packet, which cascades to
its files, texts, location results and guests; orders/invoices of deleted accounts are kept
`BILLING_RETENTION_YEARS` (10), support messages `SUPPORT_RETENTION_DAYS` (365); rate-limit counters are purged
after 2 days. There is no retention rule for guest data tied to the event date yet, and the self-service data
export (`services/data_export.py`) does not include guests. The legal texts (`apps/web/content/legal/`) quote these
values: update them together.

## Tests, schema, jobs

```bash
uv run pytest                                  # SQLite, all fakes (tests/test_events.py: plan, guests, RSVP)
TEST_DATABASE_URL="mysql+pymysql://expose:expose@127.0.0.1:3306/expose?charset=utf8mb4" uv run pytest   # against MySQL
uv run python scripts/export_openapi.py        # writes openapi.json
uv run python -m app.cli cleanup               # daily retention job (Cloud Scheduler), idempotent
uv run alembic revision --autogenerate -m "..."
```

Latest migration: `0008_event_guests` (table `event_guests`, column `exposes.rsvp_token`). It does not touch
`exposes.data`; packets created as welcome books keep their old keys, which `ExposeData` ignores.

## Layout

`app/routers` (HTTP; `events.py` holds plan, guests and RSVP) -> `app/services` (logic; `plan.py`, `guests.py`) ->
`app/repositories` (queries); `app/integrations` (one interface plus real and fake implementation each, chosen in
`registry.py`); `prompts/` (versioned prompt templates); `regions/*.json` (per-country fields and defaults).
