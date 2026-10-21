#!/usr/bin/env bash
# Invite links in production, through the expose-invite Cloud Run job (deploy/README.md, "Invite links"):
#   deploy/invites.sh list
#   deploy/invites.sh create --plan pro [--days 30] [--expires-days 30] [--max-uses 1] [--code SPRING2027] [--note "label"]
#   deploy/invites.sh delete CODE
# Runs the job with these arguments and prints what it wrote (the invites as JSON, or why it failed).
# DRY_RUN=1 only prints the gcloud command. Needs gcloud, logged in to the project.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TFVARS="$ROOT/deploy/terraform/config.auto.tfvars"
tfvar() { sed -nE "s/^$1[[:space:]]*=[[:space:]]*\"([^\"]+)\".*/\1/p" "$TFVARS" | head -1; }
PROJECT="${PROJECT:-$(tfvar project_id)}"
REGION="${REGION:-$(tfvar region)}"
JOB=expose-invite

usage() { sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }
[ $# -ge 1 ] || usage
cmd="$1"; shift
case "$cmd" in
  list) cli=(list-invites) ;;
  create) [ $# -ge 1 ] || usage; cli=(create-invite "$@") ;;
  delete) [ $# -eq 1 ] || usage; cli=(delete-invite "$1") ;;
  -h|--help|help) usage ;;
  *) echo "unknown command: $cmd" >&2; usage ;;
esac

# gcloud --args takes a list; "^|^" makes "|" the separator so a label may contain commas and spaces
args="^|^-m|app.cli"
for a in "${cli[@]}"; do
  case "$a" in *"|"*) echo "an argument must not contain '|': $a" >&2; exit 2 ;; esac
  args="$args|$a"
done
run=(gcloud run jobs execute "$JOB" --project "$PROJECT" --region "$REGION" --wait --args="$args" --format='value(metadata.name)')
if [ -n "${DRY_RUN:-}" ]; then printf '%q ' "${run[@]}"; echo; exit 0; fi

err="$(mktemp)"; trap 'rm -f "$err"' EXIT
ok=1
exec_name="$("${run[@]}" 2>"$err")" || ok=""
# on failure gcloud prints no name, but its message names the execution
[ -n "$exec_name" ] || exec_name="$(grep -oE "$JOB-[a-z0-9]+" "$err" | head -1 || true)"
if [ -z "$exec_name" ]; then cat "$err" >&2; exit 1; fi

# the job's output reaches Cloud Logging a few seconds after it ends; "Container called exit" is its last line
filter="resource.type=\"cloud_run_job\" AND labels.\"run.googleapis.com/execution_name\"=\"$exec_name\" AND textPayload:*"
for _ in $(seq 1 20); do
  out="$(gcloud logging read "$filter" --project "$PROJECT" --freshness=1h --order=asc --format='value(textPayload)' 2>/dev/null || true)"
  if grep -q "Container called exit" <<<"$out"; then
    grep -v "Container called exit" <<<"$out" || true
    [ -n "$ok" ] || { echo "(execution $exec_name failed)" >&2; exit 1; }
    exit 0
  fi
  sleep 3
done
echo "no log output yet for $exec_name; read it later with:" >&2
echo "  gcloud logging read '$filter' --project $PROJECT --freshness=1h --order=asc --format='value(textPayload)'" >&2
[ -n "$ok" ] || exit 1
