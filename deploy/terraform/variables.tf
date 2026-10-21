variable "project_id" {
  type        = string
  description = "GCP project id"
}

variable "region" {
  type        = string
  default     = "europe-west3"
  description = "Region for Cloud Run, Cloud SQL, GCS, Cloud Tasks and Scheduler"
}

variable "domain" {
  type        = string
  description = "Public domain served by the load balancer, e.g. expose.example.com (no scheme)"
}

variable "www_redirect" {
  type        = bool
  default     = true
  description = "Also answer on www.<domain> (own managed certificate, permanent redirect to <domain>). Needs a DNS A record for www pointing at the load balancer IP. Ignored when domain already starts with www."
}

variable "image_tag" {
  type        = string
  default     = "latest"
  description = "Tag of the api/worker/web images in Artifact Registry (deploy.sh passes the git sha)"
}

variable "app_secrets" {
  type        = map(string)
  default     = {}
  sensitive   = true
  description = <<-E
    Third-party secrets stored in Secret Manager and injected as env vars. Supported keys:
    OPENAI_API_KEY, ANTHROPIC_API_KEY, GOOGLE_MAPS_API_KEY, GEOAPIFY_API_KEY, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
    GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SMTP_PASSWORD, TELEGRAM_BOT_TOKEN, TURNSTILE_SECRET_KEY, FRIENDLY_CAPTCHA_API_KEY, APPLE_PRIVATE_KEY, FACEBOOK_APP_SECRET,
    OPS_GITHUB_CLIENT_SECRET (ops dashboard; with OPS_GITHUB_CLIENT_ID + OPS_GITHUB_USERS in app_env). Unset keys keep the app on its fakes.
    E2E_TEST_TOKEN switches on the test-only endpoints for `npm run e2e:live` (apps/api/app/e2e.py): remove it before real customers sign up.
  E
  validation {
    condition = alltrue([for k in nonsensitive(keys(var.app_secrets)) : contains([
      "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_MAPS_API_KEY", "GEOAPIFY_API_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET",
      "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SMTP_PASSWORD", "TELEGRAM_BOT_TOKEN", "TURNSTILE_SECRET_KEY", "FRIENDLY_CAPTCHA_API_KEY", "APPLE_PRIVATE_KEY", "FACEBOOK_APP_SECRET", "OPS_GITHUB_CLIENT_SECRET", "E2E_TEST_TOKEN",
    ], k)])
    error_message = "app_secrets contains an unsupported key."
  }
}

variable "app_env" {
  type        = map(string)
  default     = {}
  description = "Extra non-secret env vars for api, worker and jobs (e.g. AI_PROVIDER, OPENAI_MODEL_EXTRACT, ANTHROPIC_MODEL_EXTRACT, STRIPE_PRICE_ID_EXPOSE, SMTP_HOST, SMTP_USER, MAIL_FROM, TELEGRAM_CHAT_ID; OSM tuning when maps_provider=osm: OSM_CONTACT, OSM_NOMINATIM_URL, OSM_OVERPASS_URL; ops dashboard: OPS_GITHUB_CLIENT_ID, OPS_GITHUB_USERS, OPS_SESSION_HOURS) and the limits (AUTH_RATE_LIMIT_PER_MINUTE, SIGNUP_MAX_PER_IP, EXPOSES_PER_HOUR, AI_JOBS_PER_HOUR, ...): terraform.tfvars.example lists them with their defaults."
}

variable "design_model" {
  type        = string
  default     = ""
  description = "Model for brochure design generation, e.g. \"claude-sonnet-5-5\" or an OpenAI model name. Empty = the text model of the active provider (see app_env: *_MODEL_TEXT)."
}

variable "short_text_model" {
  type        = string
  default     = ""
  description = "Model for the short texts (location text, contact line); the property description keeps using the text model. Empty = the text model. A cheaper model fits here, e.g. \"claude-haiku-5-5\"."
}

variable "next_public_google_maps_key" {
  type        = string
  default     = ""
  description = "Only used by deploy.sh as a web build arg (it is public by design; restrict it by HTTP referrer)"
}

variable "maps_provider" {
  type        = string
  default     = ""
  description = "Which maps backend the location analysis + exposé map use: \"google\", \"osm\" (OpenStreetMap: Nominatim geocoding, Overpass POIs, OSM raster tiles), or \"\" = auto (Google when next_public_google_maps_key is set, otherwise OSM/fake). Feeds both the API (MAPS_PROVIDER env) and the web image (NEXT_PUBLIC_MAPS_PROVIDER build arg) so one value switches the whole app. OSM needs no API key; tune its endpoints with the osm_* app_env keys and next_public_map_tile_url below."
  validation {
    condition     = contains(["", "google", "osm", "geoapify"], var.maps_provider)
    error_message = "maps_provider must be \"\", \"google\", \"osm\" or \"geoapify\"."
  }
}

variable "next_public_map_tile_url" {
  type        = string
  default     = ""
  description = "OSM-style {z}/{x}/{y} raster tile template for the exposé map when not on Google. Web build arg. Empty = the public OpenStreetMap tiles, which are rate limited and not for heavy production use — point this at your own or a hosted (MapTiler/Stadia/Geoapify) endpoint in production."
}

variable "next_public_map_tile_attribution" {
  type        = string
  default     = ""
  description = "Attribution shown on the OSM tile map (required by the tile usage policy). Web build arg. Empty = \"© OpenStreetMap contributors\"."
}

variable "next_public_ga_id" {
  type        = string
  default     = ""
  description = "Google Analytics 4 measurement id (G-XXXXXXXXXX); only used by deploy.sh as a web build arg. Empty = no analytics (the cookie banner is shown either way)."
}

variable "next_public_turnstile_site_key" {
  type        = string
  default     = ""
  description = "Cloudflare Turnstile site key; only used by deploy.sh as a web build arg. Set it together with app_secrets.TURNSTILE_SECRET_KEY: the site key shows the widget, the secret makes the API enforce it. Both empty = no bot check."
}

variable "next_public_friendly_sitekey" {
  type        = string
  default     = ""
  description = "Friendly Captcha site key (public). Used by deploy.sh as a web build arg and passed to the API as FRIENDLY_CAPTCHA_SITEKEY for verification. Set it together with app_secrets.FRIENDLY_CAPTCHA_API_KEY."
}

variable "captcha_provider" {
  type        = string
  default     = ""
  description = "Bot-check provider: \"turnstile\", \"friendly\", or empty to auto-pick whichever one's credentials are set (Turnstile first). Only needed to choose when both are configured."
  validation {
    condition     = contains(["", "turnstile", "friendly"], var.captcha_provider)
    error_message = "captcha_provider must be \"turnstile\", \"friendly\", or empty."
  }
}

variable "db_tier" {
  type    = string
  default = "db-g1-small"
}

variable "db_high_availability" {
  type    = bool
  default = false
}

variable "api_min_instances" {
  type    = number
  default = 0
}

variable "api_max_instances" {
  type    = number
  default = 10
}

variable "web_min_instances" {
  type    = number
  default = 0
}

variable "web_max_instances" {
  type    = number
  default = 10
}

variable "worker_max_instances" {
  type        = number
  default     = 5
  description = "Each worker instance holds DB connections and a Chromium; keep this low"
}

variable "enable_cdn" {
  type        = bool
  default     = false
  description = "Cloud CDN on the web backend (respects Cache-Control from Next.js)"
}

variable "enable_cloud_armor" {
  type        = bool
  default     = true
  description = "Per-IP rate limit at the load balancer (Cloud Armor). New projects can have a quota of 0 for security policy rules: request an increase, or set this to false (the API still rate-limits logins itself)."
}

variable "armor_rate_limit_per_minute" {
  type        = number
  default     = 600
  description = "Cloud Armor per-IP request limit across the whole site"
}

variable "deletion_protection" {
  type        = bool
  default     = true
  description = "Protects the Cloud SQL instance and bucket from terraform destroy"
}

variable "alert_email" {
  type        = string
  default     = ""
  description = "Second channel for alerts and budget notifications besides Telegram (empty = Telegram only)."
}

variable "budget_amount" {
  type        = number
  default     = 100
  description = "Monthly Google Cloud budget in the billing account's currency; alerts at 50/80/100 % and a forecast of 100 %."
}

variable "alert_error_ratio" {
  type        = number
  default     = 0.05
  description = "Share of 5xx responses per Cloud Run service (over 10 minutes, at least 10 errors) that raises an alert."
}

variable "alert_db_connections" {
  type        = number
  default     = 150
  description = "Open Cloud SQL connections that raise an alert (api + worker instances x (DB_POOL_SIZE + overflow) must stay below the tier's max_connections)."
}

variable "billing_account" {
  type        = string
  default     = ""
  description = "Billing account id (XXXXXX-XXXXXX-XXXXXX, `gcloud billing projects describe <project>`) for the cost budget; empty = no budget."
}

variable "anthropic_admin_key" {
  type        = string
  default     = ""
  sensitive   = true
  description = "Anthropic Admin API key (sk-ant-admin01-..., Console > Settings > Admin keys; organizations only) for the Claude costs in the daily Telegram report. Seeds the secret on first create only; the live value is owned by Secret Manager (see enable_daily_report)."
}

variable "enable_daily_report" {
  type        = bool
  default     = false
  description = <<-E
    Whether the daily Telegram cost report runs (creates the ANTHROPIC_ADMIN_KEY secret, scheduler and IAM). The key's
    VALUE is managed in Secret Manager out of band (deploy secret overlay / console), not from tfvars, so CI needs no
    admin key in the repo. Set the value once via the overlay after enabling.
  E
}

variable "claude_daily_warn_usd" {
  type        = number
  default     = 20
  description = "Claude spend (USD) on one day above which the daily report adds a warning (0 = no warning)."
}

variable "daily_report_schedule" {
  type        = string
  default     = "0 8 * * *"
  description = "Cron (Europe/Berlin) of the daily Telegram report."
}

variable "alert_job_failures" {
  type        = number
  default     = 3
  description = "Failed background jobs (internal errors) within 15 minutes that raise an alert."
}

variable "alert_task_backlog" {
  type        = number
  default     = 50
  description = "Tasks waiting in the Cloud Tasks queue for 15 minutes that raise an alert."
}

variable "alert_rate_limited" {
  type        = number
  default     = 100
  description = "429 answers of the API within 10 minutes that raise an alert (brute force, bots)."
}

variable "alert_mail_backlog" {
  type        = number
  default     = 5
  description = "Mails waiting in the outbox for more than an hour that raise an alert."
}
