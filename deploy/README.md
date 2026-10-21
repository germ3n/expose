# Deploying to Google Cloud

```
Internet ── Global HTTPS LB (managed cert, Cloud Armor, http→https)
             ├─ /api/*  → Cloud Run  expose-api     (ingress: LB only)
             └─ /*      → Cloud Run  expose-web     (ingress: LB only)

expose-api ──► expose-worker   POST /internal/render  (PDF, Chromium; IAM ID token)
expose-api ──► Cloud Tasks ──► expose-worker  POST /internal/jobs/{id}/run  (OIDC)
Cloud Scheduler (daily) ──► Cloud Run job expose-cleanup     (retention mails/deletion)
deploy.sh ──► Cloud Run job expose-migrate                    (alembic upgrade head)
api / worker / jobs ──► Cloud SQL MySQL 8 (connector socket), GCS bucket (uploads + PDFs), Secret Manager
```

The worker is the API image plus Chromium (`--target worker`). It requires IAM invocation; only the API and
Cloud Tasks service accounts may call it. Chromium opens `https://<domain>/render/{id}?token=…` through the LB.

## First deploy

1. `cp terraform/terraform.tfvars.example terraform/terraform.tfvars`, fill in project, domain and secrets.
2. `gcloud auth login && gcloud auth application-default login && gcloud config set project <id>`
3. `deploy/deploy.sh` (tag defaults to the git sha). It applies the base infra, builds and pushes the three
   images (linux/amd64), runs the migration job, then applies everything else.
4. Point an `A` record for the domain at `terraform output lb_ip`. The managed certificate becomes active
   within about an hour of DNS resolving.
   www: `www.<domain>` is served too (its own certificate, permanent redirect to `<domain>`). Create a second A record
   for `www` pointing at the same IP (`terraform output www_dns`), or set `www_redirect = false`.
5. Configure the outputs `stripe_webhook_url` (Stripe dashboard) and `google_oauth_redirect_uri` (Google OAuth client).
6. Plans are seeded with TBD values: set them with the CLI inside a job or from a workstation connected via the
   Cloud SQL Auth Proxy (`python -m app.cli set-plan …`).

Every later release is just `deploy/deploy.sh`.

## Things to verify after the first deploy

- **Client IP for rate limiting.** `TRUSTED_PROXY_HOPS=2` assumes `X-Forwarded-For` ends in `<client>, <LB ip>`.
  The header is not logged; test it as in `docs/DEPLOY.md` section 4 and adjust `backend_env` in `run.tf` if needed.
- **Org policy.** If `allUsers` invoker bindings are blocked (domain restricted sharing), the LB cannot reach api/web.
- **State.** Add a GCS backend to `versions.tf` before more than one person applies.
- Cloud SQL and the bucket have `deletion_protection` on; set `deletion_protection = false` to destroy.

## Not covered

Cloud Run and LB logs are enabled by default.

## Monitoring

`terraform/monitoring.tf` sets up an uptime check on `/api/health`, alerts (site down, 5xx rate per service, failed
Cloud Run job, database down, too many DB connections) and a monthly budget (`budget_amount`, `billing_account`).
Everything is published to the Pub/Sub topic `expose-alerts`; the function in `alerts/` relays it to the Telegram chat
of `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID`, and `alert_email` gets the alerts directly. Test the chain with
`gcloud pubsub topics publish expose-alerts --message '{"incident":{"policy_name":"Test","state":"open"}}'`.

## Invite links

An invite grants N days of a plan for free (a complimentary subscription with nothing at Stripe; it is not renewed,
and buying a paid plan replaces it). Every invite expires; by default it can be used once. The link is
`https://<domain>/?invite=<CODE>` (the web app forwards it to `/api/invite/<CODE>`, which can also be shared as is;
any case): signed in, the plan is added at once; otherwise the code is kept in a cookie and
redeemed after sign-up + e-mail confirmation, a login or a Google/Apple/Facebook sign-in. Each redemption is posted to
Telegram. Create, list and delete them with `deploy/invites.sh`, which runs the `expose-invite` Cloud Run job and
prints its output (about a minute; `DRY_RUN=1` only shows the gcloud command):

    deploy/invites.sh list
    deploy/invites.sh create --plan pro --days 30 --expires-days 14 --max-uses 1 --note "spring launch"
    deploy/invites.sh create --plan pro --code SPRING2027 --max-uses 100     # a chosen code (6-16 letters/digits)
    deploy/invites.sh delete <CODE>

Without the script: `gcloud run jobs execute expose-invite --region europe-west3 --wait --args='^|^-m|app.cli|create-invite|--plan|pro'`
(`--args` replaces the job's arguments for one run; `^|^` makes `|` the separator; without `--args` it lists), then
read the output from the log: `gcloud logging read 'resource.type="cloud_run_job" AND resource.labels.job_name="expose-invite"' --freshness=10m --format='value(textPayload)'`.

## Ops dashboard

`https://<domain>/api/ops`: uptime and outages (from the uptime check and the 5xx counts in Cloud Monitoring),
application health (mail delivery, failed or stuck jobs, payment failures, production on a stand-in or an insecure
setting), sign-ups and accounts, revenue and plans, usage and invite numbers, integrations. Read-only and aggregates
only: it shows no e-mail addresses, names, account ids or invite codes (a mail failure appears by its error class).
Sign-in is with GitHub; the dashboard is off (404) until it is set up:

1. GitHub → Settings → Developer settings → **OAuth Apps** → New: homepage `https://<domain>`, callback
   `https://<domain>/api/ops/auth/callback`. Copy the client id and generate a client secret.
2. `config.auto.tfvars` → `app_env`: `OPS_GITHUB_CLIENT_ID`, and `OPS_GITHUB_USERS` with the numeric GitHub user id
   of each operator, comma-separated (ids, not logins: a login can be renamed and registered by someone else). Your
   id: `curl -s https://api.github.com/users/<login> | jq .id`, or sign in once: the refusal page shows it.
3. The secret as `OPS_GITHUB_CLIENT_SECRET`: locally in `terraform.tfvars` → `app_secrets`; for the GitHub workflow
   add the key to the `APP_SECRET_KEYS` variable and the value once through `SECRET_OVERLAY`.
4. Deploy (it also grants the API's service account `roles/monitoring.viewer` for the outage data). Use two-factor
   authentication on every GitHub account on the list: it is the dashboard's only login.

Sign-ins and refused attempts are posted to Telegram without saying who; the API log keeps the GitHub id.
