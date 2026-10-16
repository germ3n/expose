#!/usr/bin/env bash
# Manage one secret in Secret Manager directly.
#   deploy/key.sh add    <KEY> <VALUE|->   create the secret and set its value (fails if it already exists)
#   deploy/key.sh update <KEY> <VALUE|->   rotate: add a new version (fails if it does not exist); "update" = "rotate"
#   deploy/key.sh delete <KEY>             delete the secret and all its versions
#
# <KEY> is the env-var name, e.g. STRIPE_SECRET_KEY (stored as the secret "expose-stripe-secret-key").
# Pass the value as the last argument, or "-" to read it from stdin (use this for multi-line keys like APPLE_PRIVATE_KEY).
# Add --deploy (anywhere) to roll the change out right after, e.g. deploy/key.sh update STRIPE_SECRET_KEY sk-new --deploy.
# Without it, Cloud Run keeps the old value until the next deploy (it reads "latest" only when a revision starts).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

DEPLOY=0
args=()
for a in "$@"; do
  if [ "$a" = "--deploy" ]; then DEPLOY=1; else args+=("$a"); fi
done
set -- "${args[@]:-}"
cmd="${1:-}"; KEY="${2:-}"

usage() { sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
[ -n "$cmd" ] && [ -n "$KEY" ] || usage
case "$KEY" in *[!A-Z0-9_]*) echo "KEY must be UPPER_SNAKE_CASE (env-var name), got: $KEY" >&2; exit 1;; esac

PROJECT="$(cd "$ROOT/deploy/terraform" && echo var.project_id | terraform console | tr -d '"')"
SID="expose-$(echo "$KEY" | tr 'A-Z_' 'a-z-')"
exists() { gcloud secrets describe "$SID" --project "$PROJECT" >/dev/null 2>&1; }

read_value() { # the value arg, or stdin when it is "-"
  if [ "${1:-}" = "-" ]; then cat; else printf '%s' "${1:-}"; fi
}
set_version() { read_value "${1:-}" | gcloud secrets versions add "$SID" --project "$PROJECT" --data-file=- >/dev/null; }
rollout() { [ "$DEPLOY" = 1 ] && { echo "==> rolling out"; exec "$ROOT/deploy/deploy.sh"; } || true; }

case "$cmd" in
  add)
    [ $# -ge 3 ] || usage
    exists && { echo "secret $SID already exists — use 'update' to rotate it" >&2; exit 1; }
    gcloud secrets create "$SID" --project "$PROJECT" --replication-policy=automatic >/dev/null
    set_version "$3"
    echo "added $KEY ($SID)"
    echo "note: also add $KEY to app_secrets in terraform.tfvars and to APP_SECRET_KEYS in GitHub, then deploy so the app reads it."
    rollout
    ;;
  update | rotate)
    [ $# -ge 3 ] || usage
    exists || { echo "secret $SID does not exist — use 'add' to create it" >&2; exit 1; }
    set_version "$3"
    echo "rotated $KEY ($SID)"
    rollout
    ;;
  delete)
    exists || { echo "secret $SID does not exist, nothing to delete" >&2; exit 0; }
    printf 'delete secret %s and ALL its versions? [y/N] ' "$SID"; read -r ans
    [ "$ans" = "y" ] || [ "$ans" = "Y" ] || { echo "aborted"; exit 1; }
    gcloud secrets delete "$SID" --project "$PROJECT" --quiet
    echo "deleted $KEY ($SID)"
    echo "note: also remove $KEY from app_secrets in terraform.tfvars and from APP_SECRET_KEYS in GitHub, then deploy."
    rollout
    ;;
  *) usage ;;
esac
