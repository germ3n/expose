#!/usr/bin/env bash
# Print a value-level diff of the non-secret config (config.auto.tfvars) against the last deployed snapshot, or
# save the current values as the new snapshot. The snapshot is a small JSON object in the Terraform state bucket.
#   deploy/config-summary.sh show   # print "==> config changes" (budget 100 -> 150, EXPOSES_PER_DAY set, ...)
#   deploy/config-summary.sh save   # store the current values (run after a successful apply)
# Only non-secret variables are snapshotted; no secret value is ever read or written here.
set -euo pipefail

action="${1:?usage: config-summary.sh show|save}"
cd "$(dirname "$0")/terraform"
PROJECT="$(echo var.project_id | terraform console | tr -d '"')"
SNAP="gs://${PROJECT}-tfstate/expose/config-snapshot.json"

# current config as JSON (one-line expression, no trailing comma: terraform console returns a JSON string literal)
EXPR='jsonencode({app_env=var.app_env,budget_amount=var.budget_amount,billing_account=var.billing_account,alert_email=var.alert_email,enable_cloud_armor=var.enable_cloud_armor,enable_daily_report=var.enable_daily_report,design_model=var.design_model,next_public_google_maps_key=var.next_public_google_maps_key,next_public_ga_id=var.next_public_ga_id,captcha_provider=var.captcha_provider,daily_report_schedule=var.daily_report_schedule,claude_daily_warn_usd=var.claude_daily_warn_usd,domain=var.domain,region=var.region})'
CUR_RAW="$(echo "$EXPR" | terraform console)"
[ -n "$CUR_RAW" ] || { echo "==> config changes"; echo "  (could not read config)"; exit 0; }

if [ "$action" = "save" ]; then
  CONFIG_JSON="$(printf '%s' "$CUR_RAW" | python3 -c 'import sys,json; sys.stdout.write(json.loads(sys.stdin.read()))')"
  # Best-effort: the snapshot only feeds the next deploy's config diff. Don't let a `gcloud storage` problem
  # (e.g. the PROTOCOL_TLSv1 crash under Python 3.12+) surface as a scary trace — the deploy itself is done.
  if printf '%s' "$CONFIG_JSON" | gcloud storage cp - "$SNAP" --quiet 2>/dev/null; then
    :
  else
    echo "  (could not save the config snapshot — skipped; the next config diff restarts its baseline here)" >&2
  fi
  exit 0
fi

PREV_RAW="$(gcloud storage cat "$SNAP" 2>/dev/null || true)"
CUR_RAW="$CUR_RAW" PREV_RAW="$PREV_RAW" python3 - <<'PY'
import json, os

cur = json.loads(json.loads(os.environ["CUR_RAW"]))  # decode the JSON-encoded string, then the object
prev_raw = os.environ.get("PREV_RAW") or ""
print("==> config changes")
if not prev_raw.strip():
    print("  (no previous snapshot — baseline will be saved after this deploy)")
    raise SystemExit
prev = json.loads(prev_raw)

def flat(d, out, prefix=""):
    for k, v in d.items():
        if isinstance(v, dict):
            flat(v, out, prefix + k + ".")
        else:
            out[prefix + k] = v

fc, fp = {}, {}
flat(cur, fc); flat(prev, fp)

def show(v):
    return '""' if v == "" else str(v)

lines = []
for k in sorted(set(fc) | set(fp)):
    if k not in fp:
        lines.append(f"  + {k} = {show(fc[k])}  (new)")
    elif k not in fc:
        lines.append(f"  - {k}  (removed, was {show(fp[k])} → app default)")
    elif fc[k] != fp[k]:
        lines.append(f"  ~ {k}: {show(fp[k])} → {show(fc[k])}")
print("\n".join(lines) if lines else "  (no config changes)")
PY
