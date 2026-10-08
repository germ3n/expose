# expose.ai API

FastAPI + SQLAlchemy 2 + Alembic, MySQL 8. Contract: `/API.md`, architecture: `/tech.md`.
Without any API keys everything runs on fakes (OpenAI, Google Maps, Stripe, Google login, PDF rendering, mail to log).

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
| `OPENAI_API_KEY`, `OPENAI_MODEL_EXTRACT`, `OPENAI_MODEL_TEXT` | structured PDF extraction + text generation |
| `GOOGLE_MAPS_API_KEY` | Geocoding + Places (New) Nearby Search |
| `GOOGLE_CLIENT_ID/SECRET` | Google OIDC (callback: `{API_PUBLIC_URL}/api/auth/google/callback`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Checkout, portal, webhooks (also set plan `stripe_price_id_*` in table `plans`) |
| `PDF_RENDERER=playwright` | Chromium renders `WEB_INTERNAL_URL/render/{id}?token=` (`uv sync --extra render && uv run playwright install chromium`) |
| `STORAGE_BACKEND=gcs`, `GCS_BUCKET` | Cloud Storage (`uv sync --extra gcs`, untested stub) |
| `MAIL_BACKEND=smtp`, `SMTP_*` | real mail; default prints mails to the log |
| `TASK_QUEUE=thread\|inline\|cloud_tasks` | `cloud_tasks` is a stub |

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
`regions/*.json` (per-country rules, `todo_legal_review` marks placeholders).
