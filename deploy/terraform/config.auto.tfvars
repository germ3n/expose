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
design_model                = "claude-sonnet-5-5"
# next_public_ga_id          = "G-XXXXXXXXXX"

# monitoring / billing
alert_email         = "info@be-you.pro"
budget_amount       = 100 # Google Cloud per month, in the billing-account currency
billing_account     = "014CAE-EDE8F7-43F92C"
enable_daily_report = true # Claude cost report; set the admin key once via the secret overlay (key ANTHROPIC_ADMIN_KEY)
# claude_daily_warn_usd = 20
