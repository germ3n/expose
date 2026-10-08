# Deployment: first deploy, checks and open items

Architecture and commands: `deploy/README.md`. Infrastructure: `deploy/terraform/`. Release: `deploy/deploy.sh`.

Status when this was written: code and Terraform are complete and tested locally (API tests, Docker builds,
`terraform validate`). Nothing has been applied to a real GCP project yet, so everything below is still open.

## 1. Before the first deploy

- [ ] GCP project exists, billing enabled, you are `Owner` (or equivalent) on it.
- [ ] `gcloud auth login` and `gcloud auth application-default login`, `gcloud config set project <id>`.
- [ ] Tools installed locally: `terraform` (>= 1.6), `docker` with `buildx`, `gcloud`.
- [ ] `deploy/terraform/terraform.tfvars` created from the `.example` (project, region, domain, secrets). It is gitignored.
- [ ] Domain is under your control and you can create an `A` record.
- [ ] Optional: GCS bucket for Terraform state, and a `backend "gcs"` block in `versions.tf` (otherwise state stays local; do this before a second person applies).
- [ ] Org policy check: `allUsers` Cloud Run invoker bindings must be allowed (domain restricted sharing blocks them, and then the load balancer cannot reach api/web).
- [ ] Third-party accounts ready: OpenAI key and model names, Stripe live keys and price ids, Google OAuth client, Google Maps keys (server key and a referrer-restricted public key), SMTP provider.

## 2. First deploy

- [ ] Run `deploy/deploy.sh`. It applies base infra, builds and pushes `api`, `worker`, `web` (linux/amd64), runs the migration job, then applies the rest.
- [ ] Create the `A` record for the domain pointing at `terraform output lb_ip`.
- [ ] Wait for the managed certificate to become `ACTIVE` (up to about an hour after DNS resolves):
      `gcloud compute ssl-certificates describe expose-cert --global --format='value(managed.status)'`.
- [ ] https://<domain> loads, http redirects to https.

## 3. Configure external services

- [ ] Stripe: add the webhook endpoint `terraform output stripe_webhook_url`, copy its signing secret into `app_secrets.STRIPE_WEBHOOK_SECRET`, re-run `deploy.sh`.
- [ ] Stripe: set the plan price ids in table `plans` (`stripe_price_id_month` / `_year`) and `STRIPE_PRICE_ID_EXPOSE` in `app_env`.
- [ ] Plans are seeded with TBD quota and price. Set them with `python -m app.cli set-plan <starter|pro|ultra> --quota … --price-month-cents …` (from a workstation via the Cloud SQL Auth Proxy, or as a one-off Cloud Run job).
- [ ] Google OAuth: add `terraform output google_oauth_redirect_uri` as an authorized redirect URI.
- [ ] Google Maps: restrict the public key (`next_public_google_maps_key`) by HTTP referrer to the domain, and restrict the server key to Geocoding / Places.
- [ ] SMTP: set `SMTP_HOST`, `SMTP_USER`, `MAIL_FROM` in `app_env` and `SMTP_PASSWORD` in `app_secrets`. Without `SMTP_HOST` the app only logs mails. Set up SPF / DKIM for the sending domain.
- [ ] OpenAI: set `OPENAI_MODEL_EXTRACT` and `OPENAI_MODEL_TEXT` in `app_env` (the defaults are placeholders).

## 4. Verify after the first deploy

- [ ] **Client IP / rate limiting.** `TRUSTED_PROXY_HOPS=2` assumes `X-Forwarded-For` ends in `<client>, <LB ip>`. Read a request log of `expose-api` (Logs Explorer, `httpRequest` / headers) and confirm the entry at position -2 is your real IP. Adjust `backend_env` in `deploy/terraform/run.tf` if not. Then hit `/api/auth/login` more than `AUTH_RATE_LIMIT_PER_MINUTE` times and confirm a 429, and that a different network is not affected.
- [ ] **Health:** `GET /api/health` returns ok through the domain.
- [ ] **Ingress:** `expose-api` and `expose-web` run.app URLs are NOT reachable directly (403/404); only the domain works.
- [ ] **Worker auth:** calling `expose-worker`'s run.app URL without a token returns 403.
- [ ] **Web to API:** register, log in (session cookie is `Secure`), log out. Google login works.
- [ ] **Background jobs:** upload a PDF; the extraction job moves `pending` → `running` → `done` (Cloud Tasks queue `jobs` shows the task, worker logs show the run).
- [ ] **Storage:** uploaded files and rendered PDFs appear in the bucket `<project>-expose-files`; the bucket is not public.
- [ ] **PDF download:** a full purchase / download produces a PDF. The worker's Chromium opens `https://<domain>/render/{id}?token=…` through the load balancer, so DNS and the certificate must be live first. Check that Cloud Armor does not block it.
- [ ] **Stripe:** test-mode checkout end to end (webhook arrives, expose becomes `purchased`), then repeat in live mode with a small amount.
- [ ] **Cleanup job:** run it once manually: `gcloud run jobs execute expose-cleanup --region <region> --wait`; confirm the Scheduler job `expose-cleanup-daily` exists and succeeds at 03:17 Europe/Berlin.
- [ ] **Migrations:** `gcloud run jobs executions list --job expose-migrate` shows a successful run; a second `deploy.sh` run with no schema change succeeds.
- [ ] **Cloud Armor:** the limit (`armor_rate_limit_per_minute`, default 600/min per IP) suits real traffic and does not hit your own team or Stripe webhooks (check the backend logs for 429s).
- [ ] **Sizing:** after some traffic review Cloud Run CPU/memory, `db_tier`, and the DB connection budget: instances × `DB_POOL_SIZE` (3) across api + worker must stay below the Cloud SQL connection limit.
- [ ] **Cold starts:** if first-request latency matters, set `api_min_instances` / `web_min_instances` to 1.

## 5. Known gaps (not implemented)

- [ ] No monitoring or alerting (uptime check on `/api/health`, alerts on 5xx rate, Cloud Tasks queue depth / failures, failed `expose-cleanup` runs, Cloud SQL CPU/storage). Logs are available by default.
- [ ] No CI/CD pipeline: deploys are manual via `deploy.sh`. A GitHub Actions or Cloud Build trigger would replace it.
- [ ] Stale jobs: a job whose instance dies mid-run stays `running` forever, because retries only pick up `pending` jobs. Add a sweep (for example in the cleanup job) that fails or re-queues old `running` jobs.
- [ ] Terraform state is local until a GCS backend is added (see section 1).
- [ ] No staging environment. The Terraform can be reused with a second tfvars / workspace, but nothing is set up.
- [ ] Cloud SQL uses a public IP with no authorized networks (connector only). Private IP with a VPC connector is stricter if required.
- [ ] Cloud CDN is off (`enable_cdn = false`). Enable it only after checking the `Cache-Control` headers of authenticated Next.js pages.
- [ ] Backups and restore have not been rehearsed. Automated backups and point-in-time recovery are on; do a restore test.
- [ ] `deletion_protection` is on for Cloud SQL and the bucket; set `deletion_protection = false` in tfvars to tear down.
- [ ] Legal and content items outside this deployment still open per `todo.md` (for example region rules marked `todo_legal_review`).
