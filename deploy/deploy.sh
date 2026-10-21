#!/usr/bin/env bash
# Build, push and roll out all services:  deploy/deploy.sh [--notelegram] [image-tag]
#   --notelegram   do not post this deploy's success/failure to the Telegram chat
# Needs: gcloud (logged in: `gcloud auth login && gcloud auth application-default login`), terraform, docker buildx.
# Config comes from deploy/terraform/config.auto.tfvars (committed). Secret VALUES come from terraform.tfvars and are
# pushed to Secret Manager by the secret-sync step below: edit a value in terraform.tfvars and re-run to rotate it.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TF="$ROOT/deploy/terraform"
TELEGRAM=1
TAG=""
for arg in "$@"; do
  case "$arg" in
    --notelegram) TELEGRAM="" ;;
    -*) echo "unknown option: $arg (usage: deploy/deploy.sh [--notelegram] [image-tag])" >&2; exit 2 ;;
    *) [ -z "$TAG" ] || { echo "only one image tag allowed (got '$TAG' and '$arg')" >&2; exit 2; }; TAG="$arg" ;;
  esac
done
TAG="${TAG:-$(git -C "$ROOT" rev-parse --short HEAD)}"

cd "$TF"
terraform init -input=false >/dev/null
tfvar() { echo "var.$1" | terraform console | tr -d '"'; }
PROJECT="$(tfvar project_id)"; REGION="$(tfvar region)"; DOMAIN="$(tfvar domain)"
MAPS_KEY="$(tfvar next_public_google_maps_key)"
MAPS_PROVIDER="$(tfvar maps_provider)"
MAP_TILE_URL="$(tfvar next_public_map_tile_url)"
MAP_TILE_ATTR="$(tfvar next_public_map_tile_attribution)"
GA_ID="$(tfvar next_public_ga_id)"
TURNSTILE_SITE_KEY="$(tfvar next_public_turnstile_site_key)"
FRIENDLY_SITEKEY="$(tfvar next_public_friendly_sitekey)"
CAPTCHA_PROVIDER="$(tfvar captcha_provider)"
FRIENDLY_EU="$(echo 'lookup(var.app_env, "FRIENDLY_CAPTCHA_EU", "")' | terraform console | tr -d '"')"
# the button is shown exactly when the API has the Apple key
APPLE_SIGNIN="$(echo 'contains(nonsensitive(keys(var.app_secrets)), "APPLE_PRIVATE_KEY") ? "1" : ""' | terraform console | tr -d '"')"
FACEBOOK_SIGNIN="$(echo 'contains(nonsensitive(keys(var.app_secrets)), "FACEBOOK_APP_SECRET") ? "1" : ""' | terraform console | tr -d '"')"
REGISTRY="$REGION-docker.pkg.dev/$PROJECT/expose"
APPLY=(terraform apply -input=false -var "image_tag=$TAG")

# ---- Telegram notification on success/failure (off with --notelegram) ------------------------------------------------
TG_CHAT="" TG_TOKEN=""
if [ -n "$TELEGRAM" ]; then
  TG_CHAT="$(echo 'lookup(var.app_env, "TELEGRAM_CHAT_ID", "")' | terraform console | tr -d '"')"
  TG_TOKEN="$(gcloud secrets versions access latest --secret=expose-telegram-bot-token --project "$PROJECT" 2>/dev/null \
    || { echo 'lookup(var.app_secrets, "TELEGRAM_BOT_TOKEN", "")' | terraform console | tr -d '"'; })"
else
  echo "==> --notelegram: no Telegram message for this deploy"
fi
notify() {
  [ -n "$TG_TOKEN" ] && [ -n "$TG_CHAT" ] || return 0
  curl -s -o /dev/null --max-time 10 "https://api.telegram.org/bot$TG_TOKEN/sendMessage" \
    --data-urlencode "chat_id=$TG_CHAT" --data-urlencode "text=$1" || true
}
trap 'rc=$?; if [ $rc -eq 0 ]; then notify "✅ Deploy $TAG erfolgreich ($DOMAIN)"; else notify "🔴 Deploy $TAG fehlgeschlagen (Schritt \"${STAGE:-?}\", exit $rc)"; fi' EXIT

bash "$ROOT/deploy/config-summary.sh" show || true   # value-level diff of config.auto.tfvars vs last deploy

STAGE="base infrastructure + secret containers"
echo "==> 1/5 $STAGE"
"${APPLY[@]}" \
  -target=google_project_service.apis \
  -target=google_artifact_registry_repository.main \
  -target=google_secret_manager_secret.app \
  -target=google_secret_manager_secret_version.app \
  -target=google_secret_manager_secret.anthropic_admin \
  -target=google_secret_manager_secret_version.anthropic_admin
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet

STAGE="secret sync"
echo "==> 2/5 $STAGE (push changed values from terraform.tfvars; unchanged keys are left alone)"
# nonsensitive() around the whole expression: without it `terraform console` prints "(sensitive value)" for a
# sensitive input (app_secrets), which is not JSON and breaks the decode below. The value is only captured into a
# variable (never echoed), and the python prints key names, not values.
SECRETS_JSON="$(echo 'nonsensitive(jsonencode(merge(var.app_secrets, var.anthropic_admin_key == "" ? {} : { ANTHROPIC_ADMIN_KEY = var.anthropic_admin_key })))' | terraform console)"
SECRETS_JSON="$SECRETS_JSON" PROJECT="$PROJECT" python3 - <<'PY'
import json, os, subprocess
data = json.loads(json.loads(os.environ["SECRETS_JSON"]))  # console returns a JSON-encoded string literal
project = os.environ["PROJECT"]
for key, value in data.items():
    sid = "expose-" + key.lower().replace("_", "-")
    cur = subprocess.run(["gcloud", "secrets", "versions", "access", "latest", "--secret", sid,
                          "--project", project], capture_output=True, text=True)
    if cur.returncode != 0:
        print(f"  seeded   {key} (created by terraform)")  # brand-new secret: value came from the stage-1 seed
        continue
    if cur.stdout == value:
        print(f"  kept     {key}")
        continue
    add = subprocess.run(["gcloud", "secrets", "versions", "add", sid, "--project", project, "--data-file=-"],
                         input=value, capture_output=True, text=True)
    print(f"  updated  {key}" if add.returncode == 0 else f"  FAILED   {key}: {add.stderr.strip()}")
    if add.returncode != 0:
        raise SystemExit(1)
PY

STAGE="build and push images"
echo "==> 3/5 $STAGE ($TAG)"
# Build locally, then push with plain `docker push`: pushing from buildx gives up on slow uploads (DeadlineExceeded),
# while `docker push` retries layers and skips the ones already in the registry.
push() {
  for attempt in 1 2 3; do
    docker push "$1" && return 0
    echo "push of $1 failed (attempt $attempt), retrying"
  done
  return 1
}
docker buildx build --platform linux/amd64 --load --target api    -t "$REGISTRY/api:$TAG"    "$ROOT/apps/api"
push "$REGISTRY/api:$TAG"
docker buildx build --platform linux/amd64 --load --target worker -t "$REGISTRY/worker:$TAG" "$ROOT/apps/api"
push "$REGISTRY/worker:$TAG"
docker buildx build --platform linux/amd64 --load -t "$REGISTRY/web:$TAG" \
  --build-arg "API_URL=https://$DOMAIN" \
  --build-arg "NEXT_PUBLIC_APP_URL=https://$DOMAIN" \
  --build-arg "NEXT_PUBLIC_GOOGLE_MAPS_KEY=$MAPS_KEY" \
  --build-arg "NEXT_PUBLIC_MAPS_PROVIDER=$MAPS_PROVIDER" \
  --build-arg "NEXT_PUBLIC_MAP_TILE_URL=$MAP_TILE_URL" \
  --build-arg "NEXT_PUBLIC_MAP_TILE_ATTRIBUTION=$MAP_TILE_ATTR" \
  --build-arg "NEXT_PUBLIC_GA_ID=$GA_ID" \
  --build-arg "NEXT_PUBLIC_TURNSTILE_SITE_KEY=$TURNSTILE_SITE_KEY" \
  --build-arg "NEXT_PUBLIC_FRIENDLY_SITEKEY=$FRIENDLY_SITEKEY" \
  --build-arg "NEXT_PUBLIC_FRIENDLY_EU=$FRIENDLY_EU" \
  --build-arg "NEXT_PUBLIC_CAPTCHA_PROVIDER=$CAPTCHA_PROVIDER" \
  --build-arg "NEXT_PUBLIC_APPLE_SIGNIN=$APPLE_SIGNIN" \
  --build-arg "NEXT_PUBLIC_FACEBOOK_SIGNIN=$FACEBOOK_SIGNIN" \
  "$ROOT/apps/web"
push "$REGISTRY/web:$TAG"

STAGE="database migrations"
echo "==> 4/5 $STAGE (before the new revisions receive traffic)"
"${APPLY[@]}" -target=google_cloud_run_v2_job.job
# A freshly created IAM binding (Cloud SQL client) can take a minute to take effect, so retry once.
gcloud run jobs execute expose-migrate --region "$REGION" --project "$PROJECT" --wait || {
  echo "migration failed, retrying in 60s (new IAM permissions may still be propagating)"
  sleep 60
  gcloud run jobs execute expose-migrate --region "$REGION" --project "$PROJECT" --wait
}

STAGE="roll out services, load balancer, scheduler"
echo "==> 5/5 $STAGE"
"${APPLY[@]}"
terraform output
bash "$ROOT/deploy/config-summary.sh" save || true   # record the deployed config for the next diff
