# Monitoring: uptime check, alert policies and a monthly cost budget. Every alert goes to the Pub/Sub topic
# `expose-alerts`; the function in deploy/alerts relays it to the Telegram chat of TELEGRAM_BOT_TOKEN /
# TELEGRAM_CHAT_ID. `alert_email` is a second channel that works without the function.

locals {
  telegram_alerts = contains(local.secret_names, "TELEGRAM_BOT_TOKEN") && lookup(var.app_env, "TELEGRAM_CHAT_ID", "") != ""
  alert_channels = concat(
    [google_monitoring_notification_channel.pubsub.id],
    google_monitoring_notification_channel.email[*].id,
  )
  run_services = join("|", [for s in ["api", "worker", "web"] : "expose-${s}"])
  db_id        = "${var.project_id}:${google_sql_database_instance.main.name}"
}

resource "google_pubsub_topic" "alerts" {
  name       = "expose-alerts"
  depends_on = [google_project_service.apis]
}

resource "google_monitoring_notification_channel" "pubsub" {
  display_name = "Telegram (via expose-alerts)"
  type         = "pubsub"
  labels       = { topic = google_pubsub_topic.alerts.id }
  depends_on   = [google_project_service.apis]
}

resource "google_monitoring_notification_channel" "email" {
  count        = var.alert_email == "" ? 0 : 1
  display_name = "E-Mail ${var.alert_email}"
  type         = "email"
  labels       = { email_address = var.alert_email }
  depends_on   = [google_project_service.apis]
}

# Cloud Monitoring publishes as its notification service agent, created together with the first channel.
resource "google_pubsub_topic_iam_member" "monitoring_publishes" {
  topic      = google_pubsub_topic.alerts.id
  role       = "roles/pubsub.publisher"
  member     = "serviceAccount:service-${data.google_project.this.number}@gcp-sa-monitoring-notification.iam.gserviceaccount.com"
  depends_on = [google_monitoring_notification_channel.pubsub]
}

data "google_project" "this" {}

# ---------------------------------------------------------------- uptime
resource "google_monitoring_uptime_check_config" "health" {
  display_name = "API health (${var.domain})"
  timeout      = "10s"
  period       = "60s"
  http_check {
    path         = "/api/health"
    port         = 443
    use_ssl      = true
    validate_ssl = true
  }
  monitored_resource {
    type   = "uptime_url"
    labels = { project_id = var.project_id, host = var.domain }
  }
  depends_on = [google_project_service.apis]
}

resource "google_monitoring_alert_policy" "uptime" {
  display_name = "Website nicht erreichbar"
  combiner     = "OR"
  conditions {
    display_name = "${var.domain}/api/health antwortet nicht"
    condition_threshold {
      filter          = "metric.type=\"monitoring.googleapis.com/uptime_check/check_passed\" AND resource.type=\"uptime_url\" AND metric.label.check_id=\"${google_monitoring_uptime_check_config.health.uptime_check_id}\""
      comparison      = "COMPARISON_GT"
      threshold_value = 1 # more than one checker region fails
      duration        = "120s"
      aggregations {
        alignment_period     = "60s"
        per_series_aligner   = "ALIGN_NEXT_OLDER"
        cross_series_reducer = "REDUCE_COUNT_FALSE"
        group_by_fields      = ["resource.label.host"]
      }
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
}

# ---------------------------------------------------------------- errors
resource "google_monitoring_alert_policy" "errors" {
  display_name = "Fehlerquote hoch (5xx)"
  combiner     = "OR"
  conditions {
    display_name = "mehr als ${var.alert_error_ratio * 100} % 5xx und mindestens 10 in 10 Minuten"
    condition_prometheus_query_language {
      query    = <<-Q
        (
          sum by (service_name) (rate(run_googleapis_com:request_count{monitored_resource="cloud_run_revision",service_name=~"${local.run_services}",response_code_class="5xx"}[10m]))
          / sum by (service_name) (rate(run_googleapis_com:request_count{monitored_resource="cloud_run_revision",service_name=~"${local.run_services}"}[10m]))
          > ${var.alert_error_ratio}
        )
        and
        sum by (service_name) (increase(run_googleapis_com:request_count{monitored_resource="cloud_run_revision",service_name=~"${local.run_services}",response_code_class="5xx"}[10m])) >= 10
      Q
      duration = "0s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
}

resource "google_monitoring_alert_policy" "job_failed" {
  display_name = "Cloud-Run-Job fehlgeschlagen"
  combiner     = "OR"
  conditions {
    display_name = "Ausführung mit Ergebnis failed"
    condition_prometheus_query_language {
      query    = "sum by (job_name) (increase(run_googleapis_com:job_completed_execution_count{monitored_resource=\"cloud_run_job\",result=\"failed\"}[1h])) > 0"
      duration = "0s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "3600s" }
}

# ---------------------------------------------------------------- database
resource "google_monitoring_alert_policy" "db_down" {
  display_name = "Datenbank nicht erreichbar"
  combiner     = "OR"
  conditions {
    display_name = "Cloud SQL ${google_sql_database_instance.main.name} down"
    condition_prometheus_query_language {
      query    = "max(cloudsql_googleapis_com:database_up{monitored_resource=\"cloudsql_database\",database_id=\"${local.db_id}\"}) < 1"
      duration = "180s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
}

resource "google_monitoring_alert_policy" "db_connections" {
  display_name = "Viele Datenbank-Verbindungen"
  combiner     = "OR"
  conditions {
    display_name = "mehr als ${var.alert_db_connections} Verbindungen"
    condition_prometheus_query_language {
      query    = "max(cloudsql_googleapis_com:database_network_connections{monitored_resource=\"cloudsql_database\",database_id=\"${local.db_id}\"}) > ${var.alert_db_connections}"
      duration = "300s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
}

# ---------------------------------------------------------------- budget
# Covers Google Cloud only (not Anthropic, Stripe or Resend). Billing admins also get the default e-mails.
resource "google_billing_budget" "monthly" {
  count           = var.billing_account == "" ? 0 : 1
  billing_account = var.billing_account
  display_name    = "expose ${var.project_id}"
  budget_filter {
    projects = ["projects/${data.google_project.this.number}"]
  }
  amount {
    specified_amount { units = tostring(var.budget_amount) } # in the billing account's currency
  }
  dynamic "threshold_rules" {
    for_each = [0.5, 0.8, 1.0]
    content { threshold_percent = threshold_rules.value }
  }
  threshold_rules {
    threshold_percent = 1.0
    spend_basis       = "FORECASTED_SPEND"
  }
  all_updates_rule {
    pubsub_topic                     = google_pubsub_topic.alerts.id
    monitoring_notification_channels = google_monitoring_notification_channel.email[*].id
  }
  depends_on = [google_project_service.apis]
}

# ---------------------------------------------------------------- Telegram relay (deploy/alerts)
resource "google_service_account" "alerts" {
  account_id   = "expose-alerts"
  display_name = "Alert relay to Telegram"
  depends_on   = [google_project_service.apis]
}

resource "google_service_account" "alerts_build" {
  account_id   = "expose-alerts-build"
  display_name = "Builds the alert relay function"
  depends_on   = [google_project_service.apis]
}

resource "google_project_iam_member" "alerts_build" {
  for_each = toset(["roles/logging.logWriter", "roles/artifactregistry.writer", "roles/storage.objectViewer"])
  project  = var.project_id
  role     = each.value
  member   = "serviceAccount:${google_service_account.alerts_build.email}"
}

resource "google_project_iam_member" "alerts_receives_events" {
  project = var.project_id
  role    = "roles/eventarc.eventReceiver"
  member  = "serviceAccount:${google_service_account.alerts.email}"
}

resource "google_storage_bucket" "alerts" {
  name                        = "${var.project_id}-alerts"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  lifecycle_rule {
    condition {
      age            = 400
      matches_prefix = ["budget/"]
    }
    action { type = "Delete" }
  }
}

resource "google_storage_bucket_iam_member" "alerts_state" {
  bucket = google_storage_bucket.alerts.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.alerts.email}"
}

resource "google_secret_manager_secret_iam_member" "alerts_telegram" {
  count     = local.telegram_alerts ? 1 : 0
  secret_id = google_secret_manager_secret.app["TELEGRAM_BOT_TOKEN"].id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.alerts.email}"
}

data "archive_file" "alerts" {
  type        = "zip"
  source_dir  = "${path.module}/../alerts"
  output_path = "${path.module}/.build/alerts.zip"
  excludes    = ["__pycache__"]
}

resource "google_storage_bucket_object" "alerts_source" {
  name   = "source/alerts-${data.archive_file.alerts.output_md5}.zip"
  bucket = google_storage_bucket.alerts.name
  source = data.archive_file.alerts.output_path
}

resource "google_cloudfunctions2_function" "alerts" {
  count    = local.telegram_alerts ? 1 : 0
  name     = "expose-alerts"
  location = var.region
  build_config {
    runtime         = "python312"
    entry_point     = "relay"
    service_account = google_service_account.alerts_build.id
    source {
      storage_source {
        bucket = google_storage_bucket.alerts.name
        object = google_storage_bucket_object.alerts_source.name
      }
    }
  }
  service_config {
    max_instance_count    = 1
    available_memory      = "256M"
    timeout_seconds       = 30
    service_account_email = google_service_account.alerts.email
    ingress_settings      = "ALLOW_INTERNAL_ONLY"
    environment_variables = {
      TELEGRAM_CHAT_ID      = var.app_env["TELEGRAM_CHAT_ID"]
      STATE_BUCKET          = google_storage_bucket.alerts.name
      CLAUDE_DAILY_WARN_USD = tostring(var.claude_daily_warn_usd)
    }
    dynamic "secret_environment_variables" {
      for_each = google_secret_manager_secret.anthropic_admin[*].secret_id
      content {
        key        = "ANTHROPIC_ADMIN_KEY"
        project_id = var.project_id
        secret     = secret_environment_variables.value
        version    = "latest"
      }
    }
    secret_environment_variables {
      key        = "TELEGRAM_BOT_TOKEN"
      project_id = var.project_id
      secret     = google_secret_manager_secret.app["TELEGRAM_BOT_TOKEN"].secret_id
      version    = "latest"
    }
  }
  event_trigger {
    trigger_region        = var.region
    event_type            = "google.cloud.pubsub.topic.v1.messagePublished"
    pubsub_topic          = google_pubsub_topic.alerts.id
    retry_policy          = "RETRY_POLICY_RETRY"
    service_account_email = google_service_account.alerts.email
  }
  depends_on = [
    google_project_iam_member.alerts_build,
    google_secret_manager_secret_iam_member.alerts_telegram,
    google_storage_bucket_iam_member.alerts_state,
    google_project_iam_member.alerts_receives_events,
    google_secret_manager_secret_iam_member.alerts_anthropic_admin,
    google_secret_manager_secret_version.anthropic_admin,
  ]
}

# The Eventarc trigger calls the function with the relay's own identity.
resource "google_cloud_run_service_iam_member" "alerts_invoker" {
  count    = local.telegram_alerts ? 1 : 0
  location = var.region
  service  = google_cloudfunctions2_function.alerts[0].service_config[0].service
  role     = "roles/run.invoker"
  member   = "serviceAccount:${google_service_account.alerts.email}"
}

# ---------------------------------------------------------------- Claude API (Anthropic)
# Anthropic has no API for the credit balance or auto-reload events. What is visible: calls rejected with
# "credit balance is too low" (logged by api, worker and jobs), and the daily cost report of the Admin API.
resource "google_monitoring_alert_policy" "claude_credit" {
  display_name = "Claude-Guthaben aufgebraucht"
  combiner     = "OR"
  conditions {
    display_name = "Anthropic lehnt Aufrufe ab: credit balance is too low"
    condition_matched_log {
      filter = "resource.type=(\"cloud_run_revision\" OR \"cloud_run_job\") AND textPayload:\"credit balance is too low\""
    }
  }
  notification_channels = local.alert_channels
  alert_strategy {
    notification_rate_limit { period = "3600s" } # at most one message per hour while it lasts
    auto_close = "3600s"
  }
  documentation {
    content = "Guthaben aufladen: https://platform.claude.com/settings/billing (KI-Funktionen fallen bis dahin aus)."
  }
}

resource "google_secret_manager_secret" "anthropic_admin" {
  count     = var.enable_daily_report ? 1 : 0
  secret_id = "expose-anthropic-admin-key"
  replication {
    auto {}
  }
  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "anthropic_admin" {
  count  = var.enable_daily_report ? 1 : 0
  secret = google_secret_manager_secret.anthropic_admin[0].id
  # Seed only (Secret Manager rejects an empty payload); the live key is set via the deploy secret overlay afterwards.
  secret_data = var.anthropic_admin_key != "" ? var.anthropic_admin_key : "set-via-overlay"
  lifecycle {
    ignore_changes = [secret_data]
  }
}

resource "google_secret_manager_secret_iam_member" "alerts_anthropic_admin" {
  count     = var.enable_daily_report ? 1 : 0
  secret_id = google_secret_manager_secret.anthropic_admin[0].id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.alerts.email}"
}

# Daily report: the scheduler publishes {"daily_report": true}, the relay fetches the costs and sends them.
resource "google_cloud_scheduler_job" "daily_report" {
  count     = local.telegram_alerts ? 1 : 0
  name      = "expose-daily-report"
  region    = var.region
  schedule  = var.daily_report_schedule
  time_zone = "Europe/Berlin"
  pubsub_target {
    topic_name = google_pubsub_topic.alerts.id
    data       = base64encode(jsonencode({ daily_report = true }))
  }
  depends_on = [google_project_service.apis]
}

# ---------------------------------------------------------------- failures the app catches (no 5xx)
# Internal errors of background jobs (texts, PDF import, design): the job is marked failed, Cloud Tasks gets a 200.
resource "google_logging_metric" "job_failures" {
  name   = "expose_job_failures"
  filter = "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"expose-worker\" AND textPayload=~\"^ERROR:jobs:job [^ ]+ [(][a-z_]+[)] failed\""
  metric_descriptor {
    metric_kind = "DELTA"
    value_type  = "INT64"
  }
}

resource "google_monitoring_alert_policy" "job_failures" {
  display_name = "KI-Jobs schlagen fehl"
  combiner     = "OR"
  conditions {
    display_name = "mindestens ${var.alert_job_failures} fehlgeschlagene Jobs in 15 Minuten"
    condition_prometheus_query_language {
      query    = "sum(increase(logging_googleapis_com:user_${google_logging_metric.job_failures.name}{monitored_resource=\"cloud_run_revision\"}[15m])) >= ${var.alert_job_failures}"
      duration = "0s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
  documentation {
    content = "Logs: expose-worker, Suche nach \"failed\". Häufige Ursache: Anthropic gestört oder Guthaben leer."
  }
}

# A rejected Stripe webhook (wrong STRIPE_WEBHOOK_SECRET answers 400): customers pay, nothing gets unlocked.
resource "google_monitoring_alert_policy" "stripe_webhook" {
  display_name = "Stripe-Webhook abgelehnt"
  combiner     = "OR"
  conditions {
    display_name = "/api/webhooks/stripe antwortet mit Fehler"
    condition_matched_log {
      filter = "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"expose-api\" AND log_id(\"run.googleapis.com/requests\") AND httpRequest.requestUrl:\"/api/webhooks/stripe\" AND httpRequest.status>=400"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy {
    notification_rate_limit { period = "3600s" }
    auto_close = "3600s"
  }
  documentation {
    content = "Zahlungen werden nicht freigeschaltet. STRIPE_WEBHOOK_SECRET und Stripe-Dashboard > Webhooks prüfen; Stripe wiederholt fehlgeschlagene Events bis zu 3 Tage."
  }
}

# Mails that failed (confirmation, order confirmation, cancellation, support): queued in the outbox and retried.
resource "google_monitoring_alert_policy" "mail_failures" {
  display_name = "E-Mails werden nicht versendet"
  combiner     = "OR"
  conditions {
    display_name = "Versand fehlgeschlagen"
    condition_matched_log {
      filter = "resource.type=(\"cloud_run_revision\" OR \"cloud_run_job\") AND textPayload=~\"could not send verification email|mail failed|notification failed\""
    }
  }
  notification_channels = local.alert_channels
  alert_strategy {
    notification_rate_limit { period = "3600s" }
    auto_close = "3600s"
  }
  documentation {
    content = "Resend-Dashboard (Domain verifiziert? Kontingent?) und SMTP_PASSWORD prüfen."
  }
}

# The mail-retry job logs its counts as JSON; a growing backlog means mail keeps failing (e.g. Resend is down).
# A metric, not a log match: the backlog is a state the job reports every 10 minutes, so the alert can close
# ("Behoben") once it is gone. The other log alarms are single events: no new line does not mean fixed.
resource "google_logging_metric" "mail_backlog" {
  name   = "expose_mail_backlog"
  filter = "resource.type=\"cloud_run_job\" AND resource.labels.job_name=\"expose-mail-retry\" AND jsonPayload.waiting_over_1h>${var.alert_mail_backlog}"
  metric_descriptor {
    metric_kind = "DELTA"
    value_type  = "INT64"
  }
}

resource "google_monitoring_alert_policy" "mail_backlog" {
  display_name = "E-Mails stauen sich"
  combiner     = "OR"
  conditions {
    display_name = "mehr als ${var.alert_mail_backlog} E-Mails warten länger als eine Stunde"
    condition_prometheus_query_language {
      query    = "sum(increase(logging_googleapis_com:user_${google_logging_metric.mail_backlog.name}{monitored_resource=\"cloud_run_job\"}[20m])) > 0"
      duration = "0s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
  documentation {
    content = "Mails werden seit über einer Stunde nicht zugestellt. Resend-Status und SMTP_PASSWORD prüfen; die Mails werden automatisch nachgesendet, sobald der Versand wieder geht."
  }
}

resource "google_monitoring_alert_policy" "mail_given_up" {
  display_name = "E-Mail endgültig nicht zustellbar"
  combiner     = "OR"
  conditions {
    display_name = "nach 24 Stunden Wiederholung aufgegeben"
    condition_matched_log {
      filter = "resource.type=\"cloud_run_job\" AND textPayload:\"mail permanently failed\""
    }
  }
  notification_channels = local.alert_channels
  alert_strategy {
    notification_rate_limit { period = "3600s" }
    auto_close = "3600s"
  }
  documentation {
    content = "Die Mail liegt mit Status failed in der Tabelle mail_outbox (30 Tage). Ursache beheben, dann status = 'pending' setzen, um sie erneut senden zu lassen."
  }
}

# The relay itself: errors go by e-mail only, since Telegram is what is broken.
resource "google_monitoring_alert_policy" "relay" {
  count        = var.alert_email == "" ? 0 : 1
  display_name = "Telegram-Weiterleitung gestört (5xx)"
  combiner     = "OR"
  conditions {
    display_name = "expose-alerts antwortet mit 5xx"
    condition_prometheus_query_language {
      query    = "sum(increase(run_googleapis_com:request_count{monitored_resource=\"cloud_run_revision\",service_name=\"expose-alerts\",response_code_class=\"5xx\"}[15m])) > 0"
      duration = "0s"
    }
  }
  notification_channels = google_monitoring_notification_channel.email[*].id
  alert_strategy { auto_close = "3600s" }
}

resource "google_monitoring_alert_policy" "relay_refused" {
  count        = var.alert_email == "" ? 0 : 1
  display_name = "Telegram lehnt Nachrichten ab"
  combiner     = "OR"
  conditions {
    display_name = "telegram refused the message"
    condition_matched_log {
      filter = "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"expose-alerts\" AND textPayload:\"telegram refused the message\""
    }
  }
  notification_channels = google_monitoring_notification_channel.email[*].id
  alert_strategy {
    notification_rate_limit { period = "3600s" }
    auto_close = "3600s"
  }
  documentation {
    content = "TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID prüfen (Bot aus dem Chat entfernt?)."
  }
}

# ---------------------------------------------------------------- capacity and abuse
resource "google_monitoring_alert_policy" "db_load" {
  for_each     = { cpu = "CPU", memory = "Arbeitsspeicher" }
  display_name = "Datenbank ausgelastet (${each.value})"
  combiner     = "OR"
  conditions {
    display_name = "${each.value} über 90 % (15 Minuten)"
    condition_prometheus_query_language {
      query    = "max(cloudsql_googleapis_com:database_${each.key}_utilization{monitored_resource=\"cloudsql_database\",database_id=\"${local.db_id}\"}) > 0.9"
      duration = "900s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "3600s" }
  documentation {
    content = "Dauerhaft? db_tier in terraform.tfvars erhöhen (z. B. db-custom-1-3840)."
  }
}

resource "google_monitoring_alert_policy" "task_backlog" {
  display_name = "Job-Warteschlange staut sich"
  combiner     = "OR"
  conditions {
    display_name = "mehr als ${var.alert_task_backlog} Aufgaben in der Queue (15 Minuten)"
    condition_prometheus_query_language {
      query    = "max(cloudtasks_googleapis_com:queue_depth{monitored_resource=\"cloud_tasks_queue\",queue_id=\"${google_cloud_tasks_queue.jobs.name}\"}) > ${var.alert_task_backlog}"
      duration = "900s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
}

resource "google_monitoring_alert_policy" "rate_limited" {
  display_name = "Viele abgewiesene Anmeldeversuche (429)"
  combiner     = "OR"
  conditions {
    display_name = "mehr als ${var.alert_rate_limited} Antworten 429 in 10 Minuten"
    condition_prometheus_query_language {
      query    = "sum(increase(run_googleapis_com:request_count{monitored_resource=\"cloud_run_revision\",service_name=\"expose-api\",response_code=\"429\"}[10m])) > ${var.alert_rate_limited}"
      duration = "0s"
    }
  }
  notification_channels = local.alert_channels
  alert_strategy { auto_close = "1800s" }
  documentation {
    content = "Möglicher Brute-Force- oder Bot-Angriff. Dauerhaft? enable_cloud_armor = true setzen."
  }
}
