#!/usr/bin/env bash
# Build, push and roll out all services:  deploy/deploy.sh [image-tag]
# Needs: gcloud (logged in: `gcloud auth login && gcloud auth application-default login`), terraform, docker buildx.
# Settings come from deploy/terraform/terraform.tfvars (copy terraform.tfvars.example).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TF="$ROOT/deploy/terraform"
TAG="${1:-$(git -C "$ROOT" rev-parse --short HEAD)}"

cd "$TF"
terraform init -input=false >/dev/null
tfvar() { echo "var.$1" | terraform console | tr -d '"'; }
PROJECT="$(tfvar project_id)"; REGION="$(tfvar region)"; DOMAIN="$(tfvar domain)"
MAPS_KEY="$(tfvar next_public_google_maps_key)"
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

echo "==> 1/4 base infrastructure (APIs, Artifact Registry)"
"${APPLY[@]}" -target=google_project_service.apis -target=google_artifact_registry_repository.main
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet

echo "==> 2/4 build and push images ($TAG)"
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
  --build-arg "NEXT_PUBLIC_GA_ID=$GA_ID" \
  --build-arg "NEXT_PUBLIC_TURNSTILE_SITE_KEY=$TURNSTILE_SITE_KEY" \
  --build-arg "NEXT_PUBLIC_FRIENDLY_SITEKEY=$FRIENDLY_SITEKEY" \
  --build-arg "NEXT_PUBLIC_FRIENDLY_EU=$FRIENDLY_EU" \
  --build-arg "NEXT_PUBLIC_CAPTCHA_PROVIDER=$CAPTCHA_PROVIDER" \
  --build-arg "NEXT_PUBLIC_APPLE_SIGNIN=$APPLE_SIGNIN" \
  --build-arg "NEXT_PUBLIC_FACEBOOK_SIGNIN=$FACEBOOK_SIGNIN" \
  "$ROOT/apps/web"
push "$REGISTRY/web:$TAG"

echo "==> 3/4 database migrations (before the new revisions receive traffic)"
"${APPLY[@]}" -target=google_cloud_run_v2_job.job
# A freshly created IAM binding (Cloud SQL client) can take a minute to take effect, so retry once.
gcloud run jobs execute expose-migrate --region "$REGION" --project "$PROJECT" --wait || {
  echo "migration failed, retrying in 60s (new IAM permissions may still be propagating)"
  sleep 60
  gcloud run jobs execute expose-migrate --region "$REGION" --project "$PROJECT" --wait
}

echo "==> 4/4 roll out services, load balancer, scheduler"
"${APPLY[@]}"
terraform output
