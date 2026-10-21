# Non-secret configuration. Committed and auto-loaded by Terraform. Edit a value here, commit, and run the deploy
# workflow (or deploy.sh) to apply it. SECRETS DO NOT BELONG IN THIS FILE: app_secrets and the Anthropic admin key
# live only in Secret Manager and are changed through the deploy's secret overlay. See deploy/README.md.

project_id = "expose-ai-project"
region     = "europe-west3"
domain     = "homepage.gs"

app_env = {
  AI_PROVIDER                   = "anthropic" # openai | anthropic; empty = whichever key is set
  ANTHROPIC_MODEL_EXTRACT       = "claude-sonnet-5-5"
  ANTHROPIC_MODEL_TEXT          = "claude-sonnet-5-5"
  SHORT_TEXT_MODEL              = "claude-haiku-5-5"
  SMTP_HOST                     = "smtp.resend.com"
  SMTP_USER                     = "resend"
  MAIL_BACKEND                  = "smtp"
  MAIL_FROM                     = "homepage.gs <noreply@homepage.gs>"
  TELEGRAM_CHAT_ID              = "-5465997866"
  REFERRAL_FREE_EXPOSES_INVITER = "5"
  REFERRAL_FREE_EXPOSES_INVITEE = "0"
  REFERRAL_MAX_REWARDED_SIGNUPS = "0"
  REFERRAL_REWARD_AFTER         = "payment"

  # --- ops dashboard at https://<domain>/api/ops (aggregates only, no personal data; off until set up) ---
  # GitHub OAuth App callback: https://<domain>/api/ops/auth/callback. Secret: OPS_GITHUB_CLIENT_SECRET in
  # app_secrets. OPS_GITHUB_USERS: numeric GitHub user ids, comma-separated (deploy/README.md, "Ops dashboard").
  OPS_GITHUB_CLIENT_ID = "Ov23liqJVv6AAs7WlBtb"          # paste the Client ID of the GitHub OAuth App, then uncomment
  OPS_GITHUB_USERS = "185808187"       # germ3n

  # --- limits (values shown are the defaults; uncomment to change; "0" switches a limit off unless noted) ---
  # AUTH_RATE_LIMIT_PER_MINUTE     = "10"
  # SIGNUP_MAX_PER_IP              = "5"
  # SIGNUP_WINDOW_HOURS            = "12"
  # SUPPORT_MESSAGES_PER_HOUR      = "5"
  # EXPOSES_PER_HOUR               = "20"
  # EXPOSES_PER_DAY                = "60"
  # AI_JOBS_MAX_CONCURRENT         = "3"
  # AI_JOBS_PER_MINUTE             = "6"
  # AI_JOBS_PER_HOUR               = "30"
  # AI_JOBS_PER_DAY                = "120"
  # TEXT_GENERATION_MAX_PER_EXPOSE = "10"
  # URL_IMPORTS_MAX_PER_EXPOSE     = "5"
  # DESIGN_OPTIONS_PER_HOUR        = "60"
  # DESIGN_GENERATIONS_PER_HOUR    = "20"
  # FREE_EXPOSES_PER_USER          = "1"
}

enable_cloud_armor          = false
next_public_google_maps_key = "AIzaSyBswRxbpB1aMjabo7BceGUQGC9uTbxhlyQ" # public key (restrict by referrer), web build arg
# Maps backend for the location analysis (geocoding + nearby POIs). One switch for the whole app (API + web).
#   "" = auto (Google, since the key above is set) · "google" · "osm" (OpenStreetMap, keyless, public servers) ·
#   "geoapify" (hosted, keyed, OSM-based — reliable; set GEOAPIFY_API_KEY in app_secrets via the overlay).
maps_provider = "google"
# The map IMAGE in the PDF/preview is a separate knob: Google draws a static image, every other backend draws a
# tile mosaic from this URL. Set it to MapTiler or Geoapify for a reliable, styled basemap (key is public):
# next_public_map_tile_url         = "https://api.maptiler.com/maps/basic-v2/256/{z}/{x}/{y}.png?key=iyy5DNAAfJ0wekDUGbb5 "
# next_public_map_tile_attribution = "© MapTiler © OpenStreetMap contributors"
#   (Geoapify tiles: "https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=YOUR_KEY",
#    attribution "Powered by Geoapify | © OpenStreetMap contributors"; plain OSM default is the public tile server.)
# For maps_provider = "osm" (public Nominatim/Overpass — rate limited, not for heavy load), in app_env:
#   OSM_CONTACT = "mailto:you@example.com" (Nominatim usage policy), OSM_NOMINATIM_URL / OSM_OVERPASS_URL for a
#   self-hosted or hosted endpoint.
design_model                = "claude-sonnet-5-5"
# next_public_ga_id          = "G-XXXXXXXXXX"

# monitoring / billing
alert_email         = "info@be-you.pro"
budget_amount       = 100 # Google Cloud per month, in the billing-account currency
billing_account     = "014CAE-EDE8F7-43F92C"
enable_daily_report = true # Claude cost report; set the admin key once via the secret overlay (key ANTHROPIC_ADMIN_KEY)
# claude_daily_warn_usd = 20

# ---- everything below is optional; shown with its default. Uncomment a line to override. ----

# bot check (set the site key here + the matching secret via the overlay: key.sh / SECRET_OVERLAY)
# next_public_turnstile_site_key = ""   # Cloudflare Turnstile site key  (+ secret TURNSTILE_SECRET_KEY)
# next_public_friendly_sitekey   = ""   # Friendly Captcha site key       (+ secret FRIENDLY_CAPTCHA_API_KEY)
# captcha_provider               = ""   # "turnstile" | "friendly" | "" (auto; only needed when both are set)

# models
# short_text_model = ""   # short texts (location/contact); empty = text model. (Or set SHORT_TEXT_MODEL in app_env.)

# domain / CDN
# www_redirect = true    # also serve www.<domain> and redirect to <domain> (needs a www DNS A record to the LB IP)
# enable_cdn   = false   # Cloud CDN on the web backend (honours Next.js Cache-Control)

# database
# db_tier              = "db-g1-small"
# db_high_availability = false
# deletion_protection  = true   # protect the Cloud SQL instance and bucket from `terraform destroy`

# scaling (Cloud Run instances)
# api_min_instances    = 0
# api_max_instances    = 10
# web_min_instances    = 0
# web_max_instances    = 10
# worker_max_instances = 5      # each holds DB connections + a Chromium; keep this low

# Cloud Armor (needs enable_cloud_armor = true)
# armor_rate_limit_per_minute = 600   # per-IP request limit across the whole site

# alert thresholds (defaults shown)
# alert_error_ratio     = 0.05        # share of 5xx per service (10 min, >=10 errors)
# alert_db_connections  = 150         # open Cloud SQL connections
# alert_job_failures    = 3           # failed background jobs in 15 min
# alert_task_backlog    = 50          # tasks queued for 15 min
# alert_rate_limited    = 100         # 429 answers in 10 min
# alert_mail_backlog    = 5           # mails waiting >1h in the outbox
# daily_report_schedule = "0 8 * * *" # cron (Europe/Berlin) for the daily Telegram report
