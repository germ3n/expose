# draftcv.app API

FastAPI + SQLAlchemy 2 + Alembic, MySQL 8. Contract: `/API.md`, architecture: `/tech.md`.
Without any API keys everything runs on fakes (AI, Stripe, Google login, PDF rendering, mail to log).

The product is a CV generator. A CV is one row of the `exposes` table (the name is from the product's first
version, a property-brochure generator); its content is `app/cv.py`, stored in the row's `data` column.

An **application kit** (cover letter, 30-60-90 day plan, LinkedIn messages for one job) is its own row with
`data.kind == "kit"` (`app/kit.py`): it keeps a copy of the CV it was made from, the job (ad text, optional company
page read by `services/web_fetch.py`, which refuses private addresses), and the texts the AI wrote
(`services/kit_svc.py`, prompts `kit_system` / `kit_generate`). Payment, download, lock and duplicate are shared with
CVs; its price is `KIT_PRICE_CENTS` (0 = the CV price). Endpoints: `routers/kits.py`; the PDF renderer reads both
kinds from `GET /exposes/{id}/render-data`.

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

## Real integrations (set the key, the fake is replaced automatically)

| Variable | Effect |
|---|---|
| `OPENAI_API_KEY`, `OPENAI_MODEL_TEXT` | writes CVs (structured output: `CvDraft` in `app/cv.py`) |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL_TEXT` | same, with Claude (default model `claude-opus-5-5`; `claude-sonnet-5-5` / `claude-haiku-5-5` are cheaper) |
| `AI_PROVIDER=openai\|anthropic` | pick the provider; empty = whichever key is set, OpenAI first if both |
| `GOOGLE_CLIENT_ID/SECRET` | Google OIDC (callback: `{API_PUBLIC_URL}/api/auth/google/callback`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout, portal, webhooks (also set plan `stripe_price_id_*` in table `plans`) |
| `PDF_RENDERER=playwright\|remote` | `playwright`: Chromium renders `WEB_INTERNAL_URL/render/{id}?token=` (`uv sync --extra render && uv run playwright install chromium`); `remote`: calls the worker's `/internal/render` (`WORKER_URL`) |
| `STORAGE_BACKEND=gcs`, `GCS_BUCKET` | Cloud Storage (`uv sync --extra gcp`; credentials via ADC) |
| `MAIL_BACKEND=smtp`, `SMTP_*` | real mail; default prints mails to the log |
| `SERVICE_ROLE=api\|worker\|all` | `worker`/`all` mount `/internal/*` (PDF render); production API runs as `api` |
| `APP_NAME` | brand name in mails, invoices and the API docs (default `draftcv.app`); the web app uses `NEXT_PUBLIC_APP_NAME` / `lib/site-config.ts` |
| `REQUIRE_EMAIL_VERIFICATION` | default on: the API answers 403 `email_not_verified` for unconfirmed accounts (all routes except me, logout, verify/resend, delete account, support). Dev: the link is printed in the log |
| `SUPPORT_EMAIL` | mailbox that receives the support form (default `support@APP_DOMAIN`); messages are also stored in `support_messages` |
| `SIGNUP_MAX_PER_IP`, `SIGNUP_WINDOW_HOURS` | new accounts per client address in a rolling window (default 5 in 12 h, 0 = off); needs a correct `TRUSTED_PROXY_HOPS` |
| `AI_JOBS_PER_MINUTE`, `AI_JOBS_PER_HOUR`, `AI_JOBS_PER_DAY` | per account, across all CVs: calls of the AI model (write a CV, read an uploaded one, rewrite a section). Default 6 per minute, 30 per hour, 120 per day; 0 = off. Over the limit: 429 `ai_rate_limited` |
| `EXPOSES_PER_HOUR`, `EXPOSES_PER_DAY` | new CVs per account, duplicates included (default 20 / 60, 0 = off). Over the limit: 429 `expose_rate_limited` |
| `TRUSTED_PROXY_HOPS` | X-Forwarded-For entries (from the right) added by our load balancer; 2 behind the Google LB. Used for rate limiting |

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
real and fake implementation each, chosen in `registry.py`); `prompts/` (versioned prompt templates).
