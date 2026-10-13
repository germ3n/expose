#!/usr/bin/env bash
# Throwaway stack for the end-to-end tests: API on :8100 (SQLite, every integration faked, no mail leaves the machine)
# and the web app on :3100. Runs the given command against it and tears everything down afterwards.
#
#   cypress/stack.sh npx cypress run            # what `npm run e2e` does
#   cypress/stack.sh npx cypress open
#   E2E_KEEP=1 cypress/stack.sh sleep 100000    # just the stack, e.g. to click around by hand
#
# E2E_BUILD=1 serves a production build (`next build && next start`) instead of the dev server: slower to start,
# faster and steadier to test against (use it in CI).
set -euo pipefail

WEB="$(cd "$(dirname "$0")/.." && pwd)"
API="$WEB/../api"
DIR="${E2E_DIR:-$WEB/cypress/.stack}"
API_PORT="${E2E_API_PORT:-8100}"
WEB_PORT="${E2E_WEB_PORT:-3100}"
PY="$API/.venv/bin/python"

[ -x "$PY" ] || { echo "apps/api/.venv is missing: run 'uv sync --extra render' in apps/api first" >&2; exit 1; }
for port in "$API_PORT" "$WEB_PORT"; do
  if lsof -tiTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "port $port is in use (an old stack?): lsof -tiTCP:$port -sTCP:LISTEN | xargs kill" >&2; exit 1
  fi
done

rm -rf "$DIR"; mkdir -p "$DIR"
PIDS=()
cleanup() { for pid in "${PIDS[@]:-}"; do pkill -P "$pid" 2>/dev/null || true; kill "$pid" 2>/dev/null || true; done; }
trap cleanup EXIT

# Real PDFs when Chromium for Playwright is installed (`uv sync --extra render && playwright install chromium`),
# else the placeholder renderer; the specs that look inside the PDF skip themselves then.
RENDERER=fake
if "$PY" -c "from playwright.sync_api import sync_playwright as p; b=p().start().chromium.launch(); b.close()" >/dev/null 2>&1; then RENDERER=playwright; fi

# Everything the API could read from apps/api/.env is set here, so no real key ever reaches a test run.
# The specs reach mails and a few shortcuts through the test endpoints (apps/api/app/e2e.py), as on a deployment.
export E2E_TEST_TOKEN="${E2E_TEST_TOKEN:-local-e2e-token}"
export ENV=test DATABASE_URL="sqlite:///$DIR/e2e.db" SECRET_KEY=e2e-not-a-secret COOKIE_SECURE=false \
  APP_BASE_URL="http://localhost:$WEB_PORT" API_PUBLIC_URL="http://localhost:$API_PORT" \
  WEB_INTERNAL_URL="http://localhost:$WEB_PORT" CORS_ORIGINS="http://localhost:$WEB_PORT" \
  STORAGE_BACKEND=local STORAGE_LOCAL_DIR="$DIR/storage" MAIL_BACKEND=log TASK_QUEUE=thread SERVICE_ROLE=all \
  PDF_RENDERER="$RENDERER" REQUIRE_EMAIL_VERIFICATION=true FREE_EXPOSES_PER_USER=1 \
  OPENAI_API_KEY= ANTHROPIC_API_KEY= AI_PROVIDER= GOOGLE_MAPS_API_KEY= GOOGLE_CLIENT_ID= GOOGLE_CLIENT_SECRET= \
  APPLE_CLIENT_ID= APPLE_PRIVATE_KEY= FACEBOOK_APP_ID= FACEBOOK_APP_SECRET= STRIPE_SECRET_KEY= \
  TURNSTILE_SECRET_KEY= TELEGRAM_BOT_TOKEN= TELEGRAM_CHAT_ID= \
  SIGNUP_MAX_PER_IP=0 AUTH_RATE_LIMIT_PER_MINUTE=100000 SUPPORT_MESSAGES_PER_HOUR=100000 \
  EXPOSES_PER_HOUR=0 EXPOSES_PER_DAY=0 AI_JOBS_MAX_CONCURRENT=0 AI_JOBS_PER_MINUTE=0 AI_JOBS_PER_HOUR=0 AI_JOBS_PER_DAY=0 \
  DESIGN_OPTIONS_PER_HOUR=100000 DESIGN_GENERATIONS_PER_HOUR=100000 \
  REFERRAL_FREE_EXPOSES_INVITER=0 REFERRAL_FREE_EXPOSES_INVITEE=0

echo "==> database + plans (pdf renderer: $RENDERER)"
(cd "$API" && "$PY" -m alembic upgrade head >"$DIR/migrate.log" 2>&1 \
  && "$PY" -m app.cli set-plan starter --quota 5 --price-month-cents 1900 >>"$DIR/migrate.log" 2>&1 \
  && "$PY" -m app.cli set-plan pro --quota 20 --price-month-cents 4900 >>"$DIR/migrate.log" 2>&1 \
  && "$PY" -m app.cli set-plan ultra --quota 60 --price-month-cents 9900 >>"$DIR/migrate.log" 2>&1) \
  || { cat "$DIR/migrate.log" >&2; exit 1; }

echo "==> api on :$API_PORT"
(cd "$API" && exec "$PY" -m uvicorn app.main:app --port "$API_PORT" --log-level info) >"$DIR/api.log" 2>&1 &
PIDS+=($!)

echo "==> web on :$WEB_PORT"
export API_URL="http://localhost:$API_PORT" NEXT_PUBLIC_APP_URL="http://localhost:$WEB_PORT" \
  NEXT_PUBLIC_MOCK_API= NEXT_PUBLIC_GA_ID= NEXT_PUBLIC_TURNSTILE_SITE_KEY="${E2E_TURNSTILE_SITE_KEY:-}" NEXT_PUBLIC_GOOGLE_MAPS_KEY= \
  NEXT_PUBLIC_APPLE_SIGNIN= NEXT_PUBLIC_FACEBOOK_SIGNIN= NEXT_TELEMETRY_DISABLED=1
if [ -n "${E2E_BUILD:-}" ]; then
  (cd "$WEB" && npx next build >"$DIR/web-build.log" 2>&1) || { tail -40 "$DIR/web-build.log" >&2; exit 1; }
  (cd "$WEB" && exec npx next start --port "$WEB_PORT") >"$DIR/web.log" 2>&1 &
else
  (cd "$WEB" && exec npx next dev --port "$WEB_PORT") >"$DIR/web.log" 2>&1 &
fi
PIDS+=($!)

wait_for() { # url, name
  for _ in $(seq 1 120); do curl -fs -o /dev/null "$1" && return 0; sleep 1; done
  echo "$2 did not come up, see $DIR" >&2; exit 1
}
wait_for "http://localhost:$API_PORT/api/health" api
wait_for "http://localhost:$WEB_PORT/en" web

echo "==> $*"
E2E_DIR="$DIR" E2E_PDF_RENDERER="$RENDERER" CYPRESS_BASE_URL="http://localhost:$WEB_PORT" "$@"
