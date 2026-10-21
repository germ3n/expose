"""Application settings (env / .env). All secrets are optional: a missing key selects a fake integration."""
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    env: str = "dev"
    database_url: str = "mysql+pymysql://expose:expose@localhost:3306/expose?charset=utf8mb4"
    db_pool_size: int = 5

    # --- domain / URLs -------------------------------------------------
    app_name: str = "exposé-ai.app"  # brand name in mails, invoices and the API docs (web: NEXT_PUBLIC_APP_NAME)
    app_domain: str = "expose-ai.app"
    app_base_url: str = "http://localhost:3000"  # public URL of the web app (redirects, mail links)
    api_public_url: str = "http://localhost:8000"  # public URL of this API (OAuth callback)
    web_internal_url: str = "http://localhost:3000"  # used by the PDF renderer to open /render/{id}
    cors_origins: str = "http://localhost:3000"  # comma separated, also accepted by the CSRF origin check
    mail_from: str = ""  # defaults to noreply@APP_DOMAIN
    support_email: str = ""  # receives the support form; defaults to support@APP_DOMAIN
    support_messages_per_hour: int = 5  # per client IP
    # Mails that could not be sent wait in the outbox (app/services/outbox.py) and are retried for this long
    mail_retry_hours: int = 24
    mail_failed_retention_days: int = 30  # mails that never went out are kept this long to resend or check, then deleted

    # --- sessions / security ------------------------------------------------
    secret_key: str = "dev-insecure-change-me"
    session_cookie_name: str = "session"
    session_days: int = 30
    email_verify_hours: int = 48
    require_email_verification: bool = True  # the API refuses unconfirmed accounts (see deps.verified_user)
    cookie_secure: bool = False
    password_reset_minutes: int = 60
    auth_rate_limit_per_minute: int = 10
    # New accounts per client address in a rolling window (limits abuse of the free exposé). 0 = no limit.
    signup_max_per_ip: int = 5
    signup_window_hours: int = 12
    # Number of trusted proxies appended to X-Forwarded-For (0 = use the socket peer). Behind the Google
    # external HTTPS LB: 2 (client IP, LB address). Verify with a request log before relying on it.
    trusted_proxy_hops: int = 0
    render_token_ttl_seconds: int = 300

    # --- OpenAI ----------------------------------------------------------------
    # Which provider serves extraction + texts: "openai", "anthropic", or empty = whichever API key is set (OpenAI first).
    ai_provider: str = ""
    openai_api_key: str = ""
    openai_model_extract: str = "cheapest-extract-model-placeholder"
    openai_model_text: str = "cheapest-text-model-placeholder"
    text_generation_max_per_expose: int = 10
    # New exposés per account (created or duplicated), fixed windows. 0 = no limit.
    exposes_per_hour: int = 20
    exposes_per_day: int = 60
    # Per account, across all its exposés: jobs that call the AI model (texts, PDF extraction, listing import).
    # 0 switches a limit off.
    ai_jobs_max_concurrent: int = 3  # the wizard has three text buttons; more at once is not a person clicking
    ai_jobs_per_minute: int = 6
    ai_jobs_per_hour: int = 30
    ai_jobs_per_day: int = 120
    text_photos_max: int = 8  # photos sent along with the description prompt (0 = facts only)
    url_imports_max_per_expose: int = 5
    url_import_max_images: int = 12
    pdf_import_max_images: int = 20  # pictures taken over from an uploaded source PDF (0 = none)
    anthropic_api_key: str = ""
    anthropic_model_extract: str = "claude-opus-5-5"
    anthropic_model_text: str = "claude-opus-5-5"
    # Model for brochure design generation (whichever provider is active). Empty = the provider's text model.
    design_model: str = ""
    # Model for the short texts (location text, contact line). Empty = the text model, which keeps writing the
    # property description. A cheaper model (e.g. claude-haiku-5-5) fits here: facts in, a few sentences out.
    short_text_model: str = ""

    # --- Maps / surroundings --------------------------------------------------
    # Which backend the location analysis uses: "google", "osm" (OpenStreetMap: Nominatim + Overpass),
    # "geoapify" (hosted, keyed, OSM-based — reliable), or empty = auto (Google when google_maps_api_key is set,
    # otherwise the deterministic fake).
    maps_provider: str = ""
    geoapify_api_key: str = ""  # server-side key for maps_provider="geoapify" (keep in Secret Manager)
    # OpenStreetMap: a contact (email or URL) put in the User-Agent, and the endpoints. The public servers are
    # rate limited and not meant for heavy production load; point these at your own or a hosted instance there.
    osm_contact: str = ""
    osm_nominatim_url: str = "https://nominatim.openstreetmap.org/search"
    osm_overpass_url: str = "https://overpass-api.de/api/interpreter"

    # --- Google ---------------------------------------------------------------
    google_maps_api_key: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""
    # Sign in with Apple: Services ID (client id), team id, and a "Sign in with Apple" key (id + .p8 contents; line
    # breaks may be written as \n). All four set = enabled. The web app shows the button with NEXT_PUBLIC_APPLE_SIGNIN=1.
    apple_client_id: str = ""
    apple_team_id: str = ""
    apple_key_id: str = ""
    apple_private_key: str = ""
    # Facebook Login (Meta): app id and app secret of a Meta app with the "Facebook Login" product. Both set =
    # enabled. The web app shows the button with NEXT_PUBLIC_FACEBOOK_SIGNIN=1.
    facebook_app_id: str = ""
    facebook_app_secret: str = ""

    # --- Ops dashboard (/api/ops) --------------------------------------------------
    # Read-only numbers and outages, aggregates only: no personal data is shown. Sign-in with GitHub through an OAuth
    # App (callback URL: <API_PUBLIC_URL>/api/ops/auth/callback); only the numeric GitHub user ids in ops_github_users
    # get in (ids, not logins: a login can be renamed and re-registered, and the dashboard never needs a name).
    # Without client id + secret the dashboard is off (404), except for a mock sign-in in dev/test.
    ops_github_client_id: str = ""
    ops_github_client_secret: str = ""
    ops_github_users: str = ""
    ops_session_hours: int = 12

    # --- Stripe ----------------------------------------------------------------
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = "whsec_dev_fake"
    stripe_price_id_expose: str = ""  # optional; otherwise an inline price of expose_price_cents is used
    expose_price_cents: int = 3000  # net
    design_options_per_hour: int = 60  # per exposé: "show me new suggestions" clicks
    design_generations_per_hour: int = 20  # per exposé; each call may use the AI model
    free_exposes_per_user: int = 1  # lifetime allowance; used only when no plan quota is available
    # Referral rewards: free exposés for the account that shared the link and for the new account. 0 = no reward.
    referral_free_exposes_inviter: int = 5  # decided 14.10.2026: 5 free brochures for each referred customer
    referral_free_exposes_invitee: int = 0
    # When they are granted: "signup" = once the invited account has a confirmed e-mail address,
    # "payment" = only once the invited account has paid for something (single exposé or a plan).
    referral_reward_after: Literal["signup", "payment"] = "signup"
    # how many invited sign-ups can earn the inviter a reward (limits farming with throw-away accounts); 0 = no cap
    referral_max_rewarded_signups: int = 10
    stripe_require_tos: bool = False
    # Redirect targets after Stripe Checkout / Portal (relative to APP_BASE_URL)
    checkout_expose_return_path: str = "/{locale}/wizard/{expose_id}?step=6"
    checkout_billing_return_path: str = "/{locale}/account/billing"

    # --- storage / mail / pdf / queue --------------------------------------------
    storage_backend: str = "local"  # local | gcs
    storage_local_dir: str = "var/storage"
    gcs_bucket: str = ""
    mail_backend: str = "log"  # log | smtp
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    pdf_renderer: str = "fake"  # fake | playwright | remote
    # Operator notifications (sign-ups, payments) to one Telegram chat; without both values they are only logged.
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""
    # Cloudflare Turnstile on sign-up, password reset and the support form. Empty = no bot check.
    # Bot check on the public forms. "" = auto (whichever provider's credential is set, Turnstile first);
    # otherwise force one. The web app needs the matching NEXT_PUBLIC_* site key to show the widget.
    captcha_provider: Literal["", "turnstile", "friendly"] = ""
    turnstile_secret_key: str = ""  # Cloudflare Turnstile
    # Friendly Captcha (v2, frcapi.com): API key (secret) + public site key; friendly_captcha_eu uses the EU-only
    # endpoint. A privacy-friendly, GDPR-focused alternative to Turnstile.
    friendly_captcha_api_key: str = ""
    friendly_captcha_sitekey: str = ""
    friendly_captcha_eu: bool = False
    telegram_show_email: bool = False  # False: messages carry only the account id, never an address
    task_queue: str = "thread"  # thread | inline | cloud_tasks
    # End-to-end tests against this deployment (app/e2e.py). Empty = off, which it must be once real customers
    # sign up; it also switches itself off when STRIPE_SECRET_KEY is a live key.
    e2e_test_token: str = ""
    e2e_email_domain: str = "e2e.example.com"  # only accounts on this domain can be touched by the test endpoints

    # --- GCP (prod) ----------------------------------------------------------------
    # api: public API only; worker: also serves /internal/* (jobs, PDF rendering); all: dev default
    service_role: str = "all"
    gcp_project: str = ""
    gcp_location: str = ""  # Cloud Tasks region
    cloud_tasks_queue: str = "jobs"
    worker_url: str = ""  # base URL of the worker Cloud Run service (task target, remote PDF renderer)
    tasks_service_account: str = ""  # SA whose OIDC token Cloud Tasks attaches (needs run.invoker on the worker)
    max_upload_mb: int = 20
    max_image_mb: int = 15
    max_photos_per_expose: int = 60

    # --- business rules (tech.md) -------------------------------------------------
    max_location_analyses: int = 2
    grace_days: int = 30
    support_retention_days: int = 365  # support messages are deleted after this
    # invoices and orders of deleted accounts are deleted after the statutory retention period (8 years since 2025)
    billing_retention_years: int = 8
    # consents before a purchase and cancellations: kept as proof until the 3-year limitation period has surely ended
    proof_retention_years: int = 4
    inactivity_months: int = 6
    inactivity_warning_days: int = 30
    subscription_reminder_days_before_deletion: int = 7
    location_results_per_category: int = 3
    location_radius_m: int = 1500

    @property
    def cors_origin_list(self) -> list[str]:
        origins = {o.strip().rstrip("/") for o in self.cors_origins.split(",") if o.strip()}
        origins.add(self.app_base_url.rstrip("/"))
        return sorted(origins)

    @property
    def sender(self) -> str:
        return self.mail_from or f"noreply@{self.app_domain}"

    @property
    def support_address(self) -> str:
        return self.support_email or f"support@{self.app_domain}"

    @property
    def google_configured(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)

    @property
    def facebook_configured(self) -> bool:
        return bool(self.facebook_app_id and self.facebook_app_secret)

    @property
    def ops_github_configured(self) -> bool:
        return bool(self.ops_github_client_id and self.ops_github_client_secret)

    @property
    def apple_configured(self) -> bool:
        return bool(self.apple_client_id and self.apple_team_id and self.apple_key_id and self.apple_private_key)

    @property
    def prompts_dir(self) -> Path:
        return BASE_DIR / "prompts"

    @property
    def regions_dir(self) -> Path:
        return BASE_DIR / "regions"


@lru_cache
def get_settings() -> Settings:
    return Settings()

