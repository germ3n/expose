# Deploying to Google Cloud

This deploys traveldraft.app (personalised travel guides as PDF). The resource names still say `expose` (the
product's original name, see `apps/api/README.md`); they are not product-specific and are not renamed.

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

## Running traveldraft.app next to the other products

All resource names in `terraform/*.tf` and `deploy.sh` are fixed (`expose-api`, `expose-web`, `expose-worker`,
`expose-migrate`, `expose-cleanup`, `expose-mysql`, secrets `expose-*`, Artifact Registry repo `expose`, queue `jobs`,
LB and certificate `expose-*`), so a second product cannot share a GCP project with them. Use a **separate GCP project**
and, before the first `terraform init`, a separate state location: the backend in `terraform/versions.tf` is
hard-coded to the bucket `expose-ai-project-tfstate`, prefix `expose`. Pointing a new project at that state would
make Terraform try to replace the existing deployment.

Per deployment, set or create:

- `terraform.tfvars`: `project_id`, `domain` (e.g. `traveldraft.app`), `MAIL_FROM` (e.g.
  `traveldraft.app <noreply@traveldraft.app>`), `AI_PROVIDER` and the model names, `TELEGRAM_CHAT_ID`.
  `APP_DOMAIN` comes from `domain`; `APP_NAME` and `NEXT_PUBLIC_APP_NAME` default to `traveldraft.app` in code.
- Mail: verify the sender domain with the mail provider (SPF, DKIM); `SUPPORT_EMAIL` defaults to
  `support@<domain>`, so that mailbox must exist.
- Stripe: own products and prices (single guide `STRIPE_PRICE_ID_EXPOSE` or `EXPOSE_PRICE_CENTS`, plan prices in the
  `plans` table), a webhook endpoint at the output `stripe_webhook_url` with its own `STRIPE_WEBHOOK_SECRET`. Prefer a
  separate Stripe account: an endpoint receives every event of its account.
- Google OAuth client (redirect URI from `google_oauth_redirect_uri`), Apple Services ID and Facebook app domains,
  Google Maps key restricted to the new domain, Turnstile or Friendly Captcha site for the new domain.
- The privacy policy names the AI provider (OpenAI): keep `AI_PROVIDER` in line with it or update
  `apps/web/content/legal/*/privacy.md`.

## Things to verify after the first deploy

- **Client IP for rate limiting.** `TRUSTED_PROXY_HOPS=2` assumes `X-Forwarded-For` ends in `<client>, <LB ip>`.
  Check a request log from the API service; if the client IP is at another position, adjust `backend_env` in `run.tf`.
- **Org policy.** If `allUsers` invoker bindings are blocked (domain restricted sharing), the LB cannot reach api/web.
- **State.** Add a GCS backend to `versions.tf` before more than one person applies.
- Cloud SQL and the bucket have `deletion_protection` on; set `deletion_protection = false` to destroy.

## Not covered

Terraform was validated (`terraform validate`) but not applied against a real project here. No monitoring or alert
policies yet; Cloud Run and LB logs are enabled by default.
