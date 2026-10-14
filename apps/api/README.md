# staydraft.app API

Backend of the welcome-book generator for holiday-rental hosts: a host enters or imports the facts of a rental
(check-in/out, Wi-Fi, house rules, emergency number, favourite places, photos, floor plans), the API geocodes the
address and finds places nearby, an AI model extracts data from a house-manual PDF or a public listing page and
writes the texts, and Chromium renders the print-ready PDF. Payment via Stripe; a book is locked after its first
download.

FastAPI + SQLAlchemy 2 + Alembic, MySQL 8. Contract: `/docs/API.md`, architecture: `/docs/TECH.md`.
Without any API keys everything runs on fakes (AI, Google Maps, Stripe, Google login, PDF rendering, mail to log).

**Naming.** The product was a real-estate brochure ("exposé") generator before. The table and the API paths are still
called `exposes` (`/api/exposes/{id}`, `app/services/exposes.py`, model `Expose`): **one row = one welcome book**.
Likewise `broker_profiles` holds the host profile (name, company, contact data, logo shown on the contact page) and
`prompts/brochure.md` is the design language. These names are kept on purpose; do not rename them piecemeal.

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

- **Book data** (`exposes.data`, schema `ExposeData` in `app/schemas.py`): `title` (name of the place),
  `property_type` (apartment, house, villa, cabin, room, other), `address`, `guests`, `bedrooms`, `bathrooms`,
  `checkin_from`, `checkin_until`, `checkout_by`, `wifi_name`, `wifi_password`, `parking`, `emergency`,
  `checkin_notes`, `checkout_notes`, `rules` (house rules), `extra` ("good to know" key/value pairs) and up to 10
  `favourites` (name, category food/cafe/bar/shop/sight/nature/activity/other, note). `field_sources` records where
  each value came from (`pdf`, `web`, `manual`, `ai`); manual values are never overwritten by an import.
- **Regions** (`regions/{AU,DE,ES,GB,US}.json`): currency, default emergency number, required and optional fields
  (`missing_required` in the API response).
- **Files** (`expose_files.kind`): `photo` (one is the cover), `floorplan`, `source_pdf` (uploaded house manual),
  `footer_logo`, and `render` (the stored PDF after the first download).
- **Nearby places** (`app/integrations/google_maps.py`): Geocoding API, then Places API (New) Nearby Search per
  category `groceries`, `food`, `transit`, `health`, `sights`, `nature`, `nightlife` (`LOCATION_RADIUS_M`, default
  1500 m; `LOCATION_RESULTS_PER_CATEGORY`, default 3; at most `MAX_LOCATION_ANALYSES` runs per book). Hosts can add
  and remove items by hand.
- **Texts** (`expose_texts`, `TextGenerateIn.kind`): `welcome` (welcome message, may look at up to `TEXT_PHOTOS_MAX`
  photos), `location` (neighbourhood guide from the nearby places and favourites), `contact` (the line on the contact
  page). A manually edited text is only overwritten with `force=true`.
- **Status:** `draft` → `purchased` (paid, free allowance or plan quota) → `downloaded` (first PDF download; the
  book is locked, `409 expose_locked` on edits). `POST /exposes/{id}/duplicate` makes an editable copy that counts as
  a new book.

### What goes to the AI model

- PDF extraction (`services/extraction.py`, job `extract_pdf`) and listing import (`services/listing_import.py`, job
  `import_url`): the document / page text, with e-mail addresses, IBANs and phone numbers blanked by
  `services/redact.py`. Scanned PDFs without text send images of the first pages instead (not redacted).
- Texts (`services/texts.py`, jobs `text_welcome|text_location|text_contact`): the book data **without**
  `PRIVATE_FIELDS` (`wifi_password`, `checkin_notes`, `checkout_notes`, `emergency`), street and number dropped when
  `hide_address` is set, the host's name and company, nearby places, favourites, and photos for `welcome`.
- Design (`services/design.py`): a brief without personal data (type, guests, city, language, brand colour, counts).

### Prompts (`prompts/`, versions in `app/services/prompts.py` `PROMPT_VERSIONS`)

| File | Used for |
|---|---|
| `system.v1.md` | system prompt of all text jobs (language, tone) |
| `welcome.v1.md`, `welcome_photos.v1.md` | welcome message; the photo note is added when photos are sent |
| `location.v2.md` | neighbourhood guide |
| `contact.v2.md` | contact-page line |
| `extract.v1.md` | structured extraction from an uploaded PDF |
| `extract_web.v1.md` | structured extraction from a listing page |
| `design.v1.md` + `brochure.md` | generated designs (design language; `{{FONT_CATALOG}}`/`{{DIRECTIONS}}` are filled in) |

Changing a prompt's meaning: add a new version file and bump `PROMPT_VERSIONS` (stored with every text).

## Real integrations (set the key, the fake is replaced automatically)

| Variable | Effect |
|---|---|
| `OPENAI_API_KEY`, `OPENAI_MODEL_EXTRACT`, `OPENAI_MODEL_TEXT` | structured PDF/listing extraction + text generation |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL_EXTRACT`, `ANTHROPIC_MODEL_TEXT` | same, with Claude (default model `claude-opus-5-5`; `claude-sonnet-5-5` / `claude-haiku-5-5` are cheaper) |
| `AI_PROVIDER=openai\|anthropic` | pick the provider; empty = whichever key is set, OpenAI first if both |
| `SHORT_TEXT_MODEL` | model for the short texts (neighbourhood guide, contact line); empty = the text model |
| `DESIGN_MODEL` | model for design generation with either provider; empty = the text model |
| `GOOGLE_MAPS_API_KEY` | Geocoding + Places (New) Nearby Search |
| `GOOGLE_CLIENT_ID/SECRET` | Google OIDC (callback: `{API_PUBLIC_URL}/api/auth/google/callback`) |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | Sign in with Apple (all four); the web app shows the button with `NEXT_PUBLIC_APPLE_SIGNIN=1` |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Facebook Login; the web app shows the button with `NEXT_PUBLIC_FACEBOOK_SIGNIN=1` |
| `TURNSTILE_SECRET_KEY` / `FRIENDLY_CAPTCHA_API_KEY`, `FRIENDLY_CAPTCHA_SITEKEY`, `FRIENDLY_CAPTCHA_EU` | bot check on sign-up, sign-in, password reset and the support form; `CAPTCHA_PROVIDER` forces one when both are set |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout, portal, webhooks (also set plan `stripe_price_id_*` in table `plans`); `EXPOSE_PRICE_CENTS` (default 3000 = €30 net) or `STRIPE_PRICE_ID_EXPOSE` for a single book; `STRIPE_REQUIRE_TOS` adds Stripe's terms checkbox to the single-book checkout |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | operator notifications about sign-ups and payments (account id only unless `TELEGRAM_SHOW_EMAIL=true`) |
| `PDF_RENDERER=playwright\|remote` | `playwright`: Chromium renders `WEB_INTERNAL_URL/render/{id}?token=` (`uv sync --extra render && uv run playwright install chromium`); `remote`: calls the worker's `/internal/render` (`WORKER_URL`) |
| `STORAGE_BACKEND=gcs`, `GCS_BUCKET` | Cloud Storage (`uv sync --extra gcp`; credentials via ADC) |
| `MAIL_BACKEND=smtp`, `SMTP_*` | real mail; default prints mails to the log |
| `TASK_QUEUE=thread\|inline\|cloud_tasks` | `cloud_tasks` needs `GCP_PROJECT`, `GCP_LOCATION`, `CLOUD_TASKS_QUEUE`, `WORKER_URL`, `TASKS_SERVICE_ACCOUNT` |
| `SERVICE_ROLE=api\|worker\|all` | `worker`/`all` mount `/internal/*` (job runner, PDF render); production API runs as `api` |
| `APP_NAME`, `APP_DOMAIN` | brand name in mails, invoices and the API docs, and the mail domain (default `staydraft.app`); the web app uses `NEXT_PUBLIC_APP_NAME` / `lib/site-config.ts` |
| `REQUIRE_EMAIL_VERIFICATION` | default on: the API answers 403 `email_not_verified` for unconfirmed accounts (all routes except me, logout, verify/resend, delete account, support). Dev: the link is printed in the log |
| `SUPPORT_EMAIL` | mailbox that receives the support form (default `support@APP_DOMAIN`); messages are also stored in `support_messages` |
| `SIGNUP_MAX_PER_IP`, `SIGNUP_WINDOW_HOURS` | new accounts per client address in a rolling window (default 5 in 12 h, 0 = off); needs a correct `TRUSTED_PROXY_HOPS` |
| `AI_JOBS_MAX_CONCURRENT`, `AI_JOBS_PER_HOUR`, `AI_JOBS_PER_DAY` | per account, across all books: jobs that call the AI model (texts, PDF extraction, listing import). Default 3 at once, 6 per minute, 30 per hour, 120 per day (rolling; `AI_JOBS_PER_MINUTE`); 0 = off. Over the limit: 429 `ai_rate_limited` |
| `EXPOSES_PER_HOUR`, `EXPOSES_PER_DAY` | new books per account, duplicates included (default 20 / 60, 0 = off). Over the limit: 429 `expose_rate_limited` |
| `TEXT_PHOTOS_MAX` | photos sent with the welcome-message prompt (default 8, 0 = facts only) |
| `URL_IMPORTS_MAX_PER_EXPOSE`, `URL_IMPORT_MAX_IMAGES`, `PDF_IMPORT_MAX_IMAGES` | limits of the listing-URL import (default 5 imports, 12 photos) and pictures taken over from an uploaded PDF (default 20) |
| `FREE_EXPOSES_PER_USER`, `REFERRAL_*` | free books per account (default 1) and referral rewards |
| `TRUSTED_PROXY_HOPS` | X-Forwarded-For entries (from the right) added by our load balancer; 2 behind the Google LB. Used for rate limiting |

Retention (`app/services/cleanup.py`): `INACTIVITY_MONTHS` (6) without login → warning mail → deletion after
`INACTIVITY_WARNING_DAYS` (30); subscribers: deletion `GRACE_DAYS` (30) after the subscription ended, reminder
`SUBSCRIPTION_REMINDER_DAYS_BEFORE_DELETION` (7) days before; orders/invoices of deleted accounts are kept
`BILLING_RETENTION_YEARS` (10), support messages `SUPPORT_RETENTION_DAYS` (365). The legal texts
(`apps/web/content/legal/`) quote these values: update them together.

## Tests, schema, jobs

```bash
uv run pytest                                  # SQLite, all fakes
TEST_DATABASE_URL="mysql+pymysql://expose:expose@127.0.0.1:3306/expose?charset=utf8mb4" uv run pytest   # against MySQL
uv run python scripts/export_openapi.py        # writes openapi.json
uv run python -m app.cli cleanup               # daily retention job (Cloud Scheduler), idempotent
uv run alembic revision --autogenerate -m "..."
```

## Layout

`app/routers` (HTTP) -> `app/services` (logic) -> `app/repositories` (queries); `app/integrations` (one interface plus
real and fake implementation each, chosen in `registry.py`); `prompts/` (versioned prompt templates);
`regions/*.json` (per-country fields and defaults).
