#!/usr/bin/env bash
# Local test instance: SQLite + local file storage + Mailpit as fake SMTP server + API + web. Everything else runs on fakes.
#   ./test.sh            start (keeps data from the last run)
#   ./test.sh --reset    wipe the test database and stored files first
# Ports (override with env): WEB_PORT=3000 API_PORT=8000 SMTP_PORT=1025 MAIL_UI_PORT=8025
# Needs: uv, node/npm, openssl, and either the `mailpit` binary (brew install mailpit) or a running Docker.
# Ctrl-C stops everything.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
API="$ROOT/apps/api"
WEB="$ROOT/apps/web"
DATA="$API/var/test"          # gitignored (var/)

WEB_PORT="${WEB_PORT:-3000}"
API_PORT="${API_PORT:-8000}"
SMTP_PORT="${SMTP_PORT:-1025}"
MAIL_UI_PORT="${MAIL_UI_PORT:-8025}"

[[ "${1:-}" == "--reset" ]] && { echo "==> wiping $DATA"; rm -rf "$DATA"; }

for cmd in uv npm openssl; do
  command -v "$cmd" >/dev/null || { echo "missing: $cmd" >&2; exit 1; }
done
for port in "$WEB_PORT" "$API_PORT" "$SMTP_PORT" "$MAIL_UI_PORT"; do
  if lsof -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "port $port is already in use (stop the other process or override, e.g. WEB_PORT=3100 API_PORT=8100 ./test.sh)" >&2
    exit 1
  fi
done

mkdir -p "$DATA/storage" "$DATA/tls"
PIDS=(); MAILPIT_CONTAINER=""
cleanup() {
  trap - EXIT INT TERM
  echo; echo "==> stopping"
  for pid in "${PIDS[@]:-}"; do [[ -n "$pid" ]] && kill "$pid" 2>/dev/null || true; done
  [[ -n "$MAILPIT_CONTAINER" ]] && docker rm -f "$MAILPIT_CONTAINER" >/dev/null 2>&1 || true
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# --- fake SMTP server (Mailpit). The app always does STARTTLS, so Mailpit gets a self-signed certificate.
if [[ ! -f "$DATA/tls/cert.pem" ]]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=localhost" \
    -keyout "$DATA/tls/key.pem" -out "$DATA/tls/cert.pem" >/dev/null 2>&1
fi
echo "==> mail: starting Mailpit"
if command -v mailpit >/dev/null; then
  mailpit --smtp "127.0.0.1:$SMTP_PORT" --listen "127.0.0.1:$MAIL_UI_PORT" \
    --smtp-tls-cert "$DATA/tls/cert.pem" --smtp-tls-key "$DATA/tls/key.pem" >"$DATA/mailpit.log" 2>&1 &
  PIDS+=($!)
elif docker info >/dev/null 2>&1; then
  MAILPIT_CONTAINER="expose-test-mailpit"
  docker rm -f "$MAILPIT_CONTAINER" >/dev/null 2>&1 || true
  docker run -d --name "$MAILPIT_CONTAINER" \
    -p "127.0.0.1:$SMTP_PORT:1025" -p "127.0.0.1:$MAIL_UI_PORT:8025" \
    -v "$DATA/tls:/tls:ro" \
    -e MP_SMTP_TLS_CERT=/tls/cert.pem -e MP_SMTP_TLS_KEY=/tls/key.pem \
    axllent/mailpit:latest >/dev/null
else
  echo "need either the mailpit binary (brew install mailpit) or a running Docker" >&2
  exit 1
fi

# --- API: SQLite, local storage, mail to Mailpit. Empty keys force the fakes even if apps/api/.env has real ones.
export DATABASE_URL="sqlite:///./var/test/test.db"
export STORAGE_BACKEND=local STORAGE_LOCAL_DIR="var/test/storage"
export MAIL_BACKEND=smtp SMTP_HOST=127.0.0.1 SMTP_PORT="$SMTP_PORT" SMTP_USER= SMTP_PASSWORD=
export MAIL_FROM="noreply@test.local"
export APP_BASE_URL="http://localhost:$WEB_PORT" CORS_ORIGINS="http://localhost:$WEB_PORT"
export API_PUBLIC_URL="http://localhost:$API_PORT" WEB_INTERNAL_URL="http://localhost:$WEB_PORT"
export OPENAI_API_KEY= GOOGLE_MAPS_API_KEY= GOOGLE_CLIENT_ID= GOOGLE_CLIENT_SECRET= STRIPE_SECRET_KEY=
export PDF_RENDERER=fake TASK_QUEUE=thread COOKIE_SECURE=false ENV=dev SERVICE_ROLE=all

# Optional real integrations: put KEY=value lines (OPENAI_API_KEY, GOOGLE_MAPS_API_KEY, STRIPE_SECRET_KEY, PDF_RENDERER=playwright, ...)
# in apps/api/.env.test (gitignored). They override the fakes above.
if [[ -f "$API/.env.test" ]]; then
  echo "==> using real settings from apps/api/.env.test"
  set -a; . "$API/.env.test"; set +a
fi

cd "$API"
echo "==> api: installing deps, migrating"
if [[ "$PDF_RENDERER" == "playwright" ]]; then
  uv sync --quiet --extra render       # plain `uv sync` would uninstall playwright again
  uv run playwright install chromium   # no-op when already installed
else
  uv sync --quiet
fi
uv run alembic upgrade head
# Plans are seeded with TBD quota/price; give them test values.
uv run python -m app.cli set-plan starter --quota 5  --price-month-cents 1900 >/dev/null
uv run python -m app.cli set-plan pro     --quota 20 --price-month-cents 4900 >/dev/null
uv run python -m app.cli set-plan ultra   --quota 100 --price-month-cents 9900 >/dev/null

echo "==> api: starting on :$API_PORT"
uv run uvicorn app.main:app --port "$API_PORT" >"$DATA/api.log" 2>&1 &
PIDS+=($!)

# --- web
cd "$WEB"
[[ -d node_modules ]] || { echo "==> web: npm install"; npm install --silent; }
echo "==> web: starting on :$WEB_PORT"
API_URL="http://localhost:$API_PORT" NEXT_PUBLIC_MOCK_API= NEXT_PUBLIC_APP_URL="http://localhost:$WEB_PORT" \
  npm run dev -- --port "$WEB_PORT" >"$DATA/web.log" 2>&1 &
PIDS+=($!)
WEB_PID=$!
sleep 4
if ! kill -0 "$WEB_PID" 2>/dev/null; then
  echo "web failed to start (Next allows one dev server per checkout; stop your own \`npm run dev\` first):" >&2
  tail -5 "$DATA/web.log" >&2
  exit 1
fi

echo "==> waiting for the API"
for _ in $(seq 1 60); do
  curl -fs "http://localhost:$API_PORT/api/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fs "http://localhost:$API_PORT/api/health" >/dev/null || { echo "API did not start, see $DATA/api.log" >&2; exit 1; }

cat <<EOF

  web         http://localhost:$WEB_PORT
  api docs    http://localhost:$API_PORT/api/docs
  mail inbox  http://localhost:$MAIL_UI_PORT   (all outgoing mail lands here: register, password reset, ...)
  logs        $DATA/{api,web,mailpit}.log
  data        $DATA  (./test.sh --reset to wipe)

  Ctrl-C to stop.
EOF
wait


# ./test.sh is in the repo root and runs a local test instance with SQLite, local file storage and Mailpit as the fake mail server. The tool you were thinking of is Mailpit. Mail sent by the app lands in its web inbox and never goes out.

# I tested it on alternate ports: the migrations ran, and the API came up. I registered a user and requested a password reset. The "Reset your password" mail showed up in Mailpit, so the STARTTLS path works. I couldn't confirm the web app starts, because your own npm run dev is running on :3000. Next allows only one dev server per checkout, so the script now stops with a clear message if the web server dies at startup. The test processes are stopped and the Mailpit container is removed.

# Running it
# ./test.sh            # start; keeps data from the last run
# ./test.sh --reset    # wipe the test DB and stored files first
# Stop your own npm run dev and uvicorn first. Otherwise ports 3000 and 8000 are busy and the script refuses to start. You can pick other ports instead, for example WEB_PORT=3100 API_PORT=8100 ./test.sh.

# What you get
# - Web on :3000.
# - API docs on :8000/api/docs.
# - Mail inbox on :8025. This is where signup and password-reset mails appear.
# - Data and logs in apps/api/var/test/, which is gitignored.

# What it does
# - It overrides your apps/api/.env with empty API keys, so no real OpenAI, Stripe or Maps calls happen.
# - It gives the three plans (starter, pro, ultra) test quotas and prices, because the migration seeds them as TBD.
# - It uses the mailpit binary if you have it (brew install mailpit), and otherwise runs the axllent/mailpit Docker image, which needs Docker running.
# - It generates a self-signed cert for Mailpit, because the app's mailer always does STARTTLS.
# - Ctrl-C stops everything.

# The first run pulls the Mailpit image and runs uv sync, so it takes a while.

# ✻ Cogitated for 2m 39s · done 1:02 PM

# ❯ what if i wanted to test it with actual api key? alos, what does fake pdf_RENDERER mean?

#   Ran 1 shell command

# Real API keys

# I added support for this to test.sh. Create apps/api/.env.test (gitignored) with the keys you want to try:

# OPENAI_API_KEY=sk-...
# OPENAI_MODEL_EXTRACT=...
# OPENAI_MODEL_TEXT=...
# GOOGLE_MAPS_API_KEY=...
# STRIPE_SECRET_KEY=sk_test_...

# The script reads it, prints "using real settings", and it overrides the fakes. Leave out any key you want to keep faked. Each integration switches independently.

# Notes:
# - Use Stripe test keys (sk_test_...), not live ones. Checkout then goes to a real Stripe page, but the webhook that marks a purchase as paid can't reach your laptop. Run stripe listen --forward-to localhost:8000/api/stripe/webhook and put the signing secret it prints in .env.test as STRIPE_WEBHOOK_SECRET. I haven't checked that webhook path, so look it up in API.md or terraform output stripe_webhook_url.
# - Google login needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, and http://localhost:8000/api/auth/google/callback added as a redirect URI in the Google console.
# - OpenAI and Maps keys cost real money per call, but test usage is small.

# What PDF_RENDERER=fake means

# The finished exposé is a PDF. The real renderer opens the exposé's /render/{id} page in a headless Chromium browser and prints it to PDF. The fake renderer skips that and returns a placeholder PDF, so the flow works (purchase, download) without Chromium installed. You'd see a dummy file, not your real layout.

# To get real PDFs, add this to .env.test:
# PDF_RENDERER=playwright
# and run this once: cd apps/api && uv sync --extra render && uv run playwright install chromium. The renderer opens the web app at WEB_INTERNAL_URL, which the script sets to the web port, so the web server has to be running. That's the case under test.sh.

# ✻ Worked for 18s · done 1:03 PM

# ❯ when i deploy to gcloud, does it use an actual renderer or also fake?

#   Ran 1 shell command

# Production uses the real renderer, so you don't need to configure anything.

# - The worker Cloud Run service runs PDF_RENDERER=playwright (run.tf:123). Its Docker image includes Chromium (apps/api/Dockerfile, the worker target).
# - The API service runs PDF_RENDERER=remote (run.tf:68). It doesn't render itself. It calls the worker's internal render endpoint using WORKER_URL.
# - Chromium in the worker opens https://expose-ai.app/render/{id}?token=... through the public load balancer (WEB_INTERNAL_URL is set to the public URL). So the PDF step only works once DNS and the TLS certificate are live. Your checklist already notes that Cloud Armor must not block this request.

# Production doesn't use the fake for the other integrations either, but those switch on by key. Anything you leave out of app_secrets (OpenAI, Stripe, Maps, Google login) stays on its fake, as the tfvars comment says.
