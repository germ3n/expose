# Deployment: first deploy, checks and open items

Architecture and commands: `deploy/README.md`. Infrastructure: `deploy/terraform/`. Release: `deploy/deploy.sh`.

Status when this was written: code and Terraform are complete and tested locally (API tests, Docker builds,
`terraform validate`). Nothing has been applied to a real GCP project yet, so everything below is still open.

## 1. Before the first deploy

- [x] GCP project exists, billing enabled, you are `Owner` (or equivalent) on it.
- [x] `gcloud auth login` and `gcloud auth application-default login`, `gcloud config set project <id>`.
- [x] Tools installed locally: `terraform` (>= 1.6), `docker` with `buildx`, `gcloud`.
- [ ] `deploy/terraform/terraform.tfvars` created from the `.example` (project, region, domain, secrets). It is gitignored.
- [x] Domain is under your control and you can create an `A` record.
- [ ] Optional: GCS bucket for Terraform state, and a `backend "gcs"` block in `versions.tf` (otherwise state stays local; do this before a second person applies).
- [x] Org policy check: `allUsers` Cloud Run invoker bindings must be allowed (domain restricted sharing blocks them, and then the load balancer cannot reach api/web).
- [x] Third-party accounts ready: OpenAI key and model names, Stripe live keys and price ids, Google OAuth client, Google Maps keys (server key and a referrer-restricted public key), SMTP provider.

┌────────────────────────────────┬───────────────────────────────────────────────────────┐
│              Key               │                    Where to get it                    │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ OPENAI_API_KEY                 │ platform.openai.com, then API keys                    │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ OPENAI_MODEL_EXTRACT,          │ model names you choose, such as a cheaper one for     │
│ OPENAI_MODEL_TEXT              │ extraction and a stronger one for text. I can check   │
│                                │ what the code expects.                                │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ STRIPE_SECRET_KEY              │ Stripe Dashboard, then Developers, then API keys      │
│                                │ (live key, sk_live_...)                               │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│                                │ Stripe Dashboard, then Webhooks, after you add an     │
│ STRIPE_WEBHOOK_SECRET          │ endpoint at your deployed API URL. This is only       │
│                                │ available after the first deploy, so skip it for now. │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ STRIPE_PRICE_ID_EXPOSE         │ Stripe Dashboard, then Product catalog, then the      │
│                                │ price (price_...)                                     │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ GOOGLE_CLIENT_ID,              │ Google Cloud Console, then APIs & Services, then      │
│ GOOGLE_CLIENT_SECRET           │ Credentials, then OAuth client. Add the redirect URI  │
│                                │ for expose-ai.app.                                    │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ GOOGLE_MAPS_API_KEY            │ Google Cloud Console, then Credentials, then API key  │
│                                │ (server key, restrict by API)                         │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ next_public_google_maps_key    │ A second Maps key, restricted by HTTP referrer to     │
│                                │ expose-ai.app/*                                       │
└────────────────────────────────┴──────────────────────────────────────────────────

## 2. First deploy

- [ ] Run `deploy/deploy.sh`. It applies base infra, builds and pushes `api`, `worker`, `web` (linux/amd64), runs the migration job, then applies the rest.
- [ ] Create the `A` record for the domain pointing at `terraform -chdir=deploy/terraform output lb_ip`.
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
- [ ] Telegram notifications (optional; sign-ups, affiliate sign-ups, payments received and failed): create a bot with @BotFather, send it a message (or add it to a group), read the chat id from `https://api.telegram.org/bot<token>/getUpdates`, then set `TELEGRAM_BOT_TOKEN` in `app_secrets` and `TELEGRAM_CHAT_ID` in `app_env`. Without both, the messages are only logged. Messages carry only the account id; `TELEGRAM_SHOW_EMAIL=true` adds the e-mail address (then Telegram receives personal data in clear text, see `docs/DSGVO.md`). For failed payments the Stripe webhook endpoint must also send `invoice.payment_failed`, `payment_intent.payment_failed` and `checkout.session.async_payment_failed`.
- [ ] Bot check (optional; Cloudflare Turnstile on sign-up, password reset and the contact form): create a widget in the Cloudflare dashboard (Turnstile, mode "Managed", your domain as hostname), then set `next_public_turnstile_site_key` in tfvars and `TURNSTILE_SECRET_KEY` in `app_secrets` and run `deploy.sh`. Always set or remove both together: the site key (build-time, web) shows the widget, the secret (API) enforces it; with only the secret, the forms are refused. To switch the check off quickly, remove the secret; the site key can follow with the next build. With the site key set, the cookie banner and the privacy policy mention Turnstile automatically. Local test keys from Cloudflare that always pass: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
- [ ] Sign in with Apple (optional; needs a paid Apple Developer account). In the Apple developer portal: (1) register an App ID with "Sign in with Apple"; (2) create a Services ID (this is `APPLE_CLIENT_ID`), enable "Sign in with Apple" on it, and enter the domain and the return URL `https://<domain>/api/auth/apple/callback`; (3) create a key with "Sign in with Apple" and download the `.p8` once. Then set `APPLE_CLIENT_ID`, `APPLE_TEAM_ID` and `APPLE_KEY_ID` in `app_env` and `APPLE_PRIVATE_KEY` (contents of the `.p8`, line breaks as `\n`) in `app_secrets`, and run `deploy.sh`: with the key present the web build shows the button and the privacy policy gains its Apple paragraph. Test with a real Apple ID, once with "Share My Email" and once with "Hide My Email".
- [ ] Referral rewards (optional): set `REFERRAL_FREE_EXPOSES_INVITER` and `REFERRAL_FREE_EXPOSES_INVITEE` in `app_env` (free exposés per sign-up through a referral link; default 0 = off). `REFERRAL_REWARD_AFTER` decides when they are granted: `signup` (default; once the invited account has confirmed its e-mail address) or `payment` (only once the invited account has paid for an exposé or a plan) and, if wanted, `REFERRAL_MAX_REWARDED_SIGNUPS` (default 10; how many sign-ups can earn one inviter a reward, 0 = no cap). Needs the database migration `0007` (deploy.sh runs migrations). The values apply to sign-ups confirmed from then on; nothing is granted retroactively.
- [ ] Facebook Login (optional, free). At developers.facebook.com: create an app, add the product "Facebook Login", and under its settings enter the valid OAuth redirect URI `https://<domain>/api/auth/facebook/callback`. In the app's basic settings enter the privacy policy URL (`https://<domain>/de/legal/privacy`) and a data deletion instructions URL (the same page works: accounts are deleted in the profile); Meta requires both before the app can go live. Switch the app to "Live" (in development mode only the app's own admins and testers can sign in). Then set `FACEBOOK_APP_ID` in `app_env` and `FACEBOOK_APP_SECRET` in `app_secrets` and run `deploy.sh`: with the secret present the web build shows the button and the privacy policy gains its Facebook paragraph. Only the `email` permission is requested.
- [ ] OpenAI: set `OPENAI_MODEL_EXTRACT` and `OPENAI_MODEL_TEXT` in `app_env` (the defaults are placeholders).

## 4. Verify after the first deploy .

- [ ] **Client IP / rate limiting.** `TRUSTED_PROXY_HOPS=2` assumes `X-Forwarded-For` ends in `<client>, <LB ip>`. The logs do not show that header, so test the behaviour: POST `/api/auth/login` more than `AUTH_RATE_LIMIT_PER_MINUTE` times with curl (add `-H "Origin: https://<domain>"`, otherwise 403 `csrf_origin_mismatch`) and confirm a 429; repeat with a different `-H "X-Forwarded-For: 1.2.3.$i"` per request and confirm the 429 still comes (else hops is too high); log in from a different network (phone on mobile data) during the block and confirm it works (else hops is too low). Adjust `backend_env` in `deploy/terraform/run.tf` if a check fails.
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









───────────────────────────────────── 1 new message ────────────────────────────────────────

Terraform keeps a state file, terraform.tfstate. It records which real GCP resources it created, such as the Cloud Run services, database, load balancer and bucket. Terraform compares that file against your .tf files to work out what to change on the next deploy.sh.

"Stays local" means the file sits on your laptop, in deploy/terraform/, and nowhere else.

What goes wrong with local state:
- You lose or wipe the laptop or folder. Terraform then no longer knows the resources exist. It tries to create them again and fails with "already exists" errors, and you have to import everything by hand.
- Someone else, or you from another computer, runs deploy.sh. They have no state, so they hit the same problem. Or two people apply with different copies and overwrite each other.
- The file contains secrets in plain text, including your API keys and the DB password. It's gitignored, which is good. But a copy sitting around on a laptop isn't great.

Is it needed?
- Not for the first deploy, and not if you're the only person deploying from one machine. It works fine for testing.
- Yes, before real use. It's a cheap safeguard once the app has users, since losing state on a production setup is painful. Do it at least before anyone else deploys, or before you rely on this setup for real.

How to switch later:
1. Create a bucket: gcloud storage buckets create gs://expose-ai-project-tfstate --location=europe-west3, then turn on versioning with gcloud storage buckets update gs://expose-ai-project-tfstate --versioning.
2. Add this to versions.tf:
hcl
terraform {
  backend "gcs" {
    bucket = "expose-ai-project-tfstate"
    prefix = "terraform/state"
  }
}
3. Run terraform init -migrate-state. It offers to copy your local state to the bucket. Answer yes.

Migrating later is safe and easy, so skip it for the first test deploy. In the meantime, copy terraform.tfstate somewhere safe after each deploy. I can add the backend block for you whenever you want it.








Google Analytics 4 support is in. It only loads after the visitor accepts a cookie banner. I haven't tried it in a browser, so it hasn't been seen running. The type check, lint, i18n check and tests pass, and terraform validate passes.

How it works
- Set your measurement ID (G-XXXXXXXXXX, from GA, Admin, then Data streams). Without one there is no tracking; the consent banner is shown either way.
- With an ID set, the banner's analytics switch takes effect (the banner itself always shows, in German, English and Spanish, with one switch each for analytics, the referral cookie and Google Maps). The choice is remembered in the browser. The GA script loads only after the visitor allowed analytics.
- Declining after accepting stops measurement and clears the _ga cookies.
- A new "Cookie settings" link in the footer's legal list lets visitors change their choice.
- The PDF render route sits outside this layout, so the Chromium renderer never loads analytics.

Where it lives
- apps/web/lib/analytics.ts holds the consent logic.
- apps/web/components/common/Analytics.tsx has the banner and the footer button.
- The banner is mounted in app/[locale]/layout.tsx.
- The banner text is in messages/{de,en,es}.json.

Turning it on
- In production: uncomment next_public_ga_id = "G-..." in terraform.tfvars and run deploy/deploy.sh. The ID is baked in when the web image is built, like the Maps key. I wired it through the Dockerfile, deploy.sh and variables.tf.
- Locally: set NEXT_PUBLIC_GA_ID in apps/web/.env.local, or NEXT_PUBLIC_GA_ID=G-... ./test.sh, then check the banner.

Things to be aware of
- Privacy policy. The page is still a placeholder (todo.md). Before going live with GA, it must mention Google Analytics. The banner links to it.
- Page views. GA4 tracks navigation within the site automatically, so there's no custom page-view code.
- Banner wording. It's my wording. Have it checked if you need a stricter legal text.

The changes are uncommitted, like the earlier ones.




Google has refused the quota increase for now. Its message says it can't grant 20 "at this moment", so 0 stays in place. This happens on brand-new projects and usually clears after some billing history.

What to do now: set enable_cloud_armor = false in terraform.tfvars and run deploy/deploy.sh. The site works without Cloud Armor. The app still limits login, registration and password-reset attempts per IP on its own, so brute-force protection is covered. Only the site-wide per-IP request cap is missing.

Getting it later:
- The quota request stays on file. If Google grants it, you don't need to do anything except remove the enable_cloud_armor = false line and redeploy.
- Check for it with gcloud beta quotas preferences list --project=expose-ai-project. When grantedValue becomes 20 or more, you can redeploy with Cloud Armor on.
- If it hasn't been granted after a week or two, ask in the console: Quotas page, find the quota, Edit quota. A short note that this is a production deploy helps.

I'd put "re-enable Cloud Armor" on your post-launch list in DEPLOY.md. I can add the line if you'd like.



limit amount of drafts maybe