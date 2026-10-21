locals {
  registry = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.main.repository_id}"
  images = {
    api    = "${local.registry}/api:${var.image_tag}"
    worker = "${local.registry}/worker:${var.image_tag}"
    web    = "${local.registry}/web:${var.image_tag}"
  }
  public_url = "https://${var.domain}"
  cloudsql   = google_sql_database_instance.main.connection_name

  # Cloud Run reads a secret's "latest" version only when an instance starts. Putting a fingerprint of the current
  # secret versions on the revision template makes every secret change roll out a new revision.
  secrets_revision = substr(sha256(join(",", [for k, v in google_secret_manager_secret_version.app : "${k}:${v.version}"])), 0, 12)

  # env shared by api, worker and jobs (the API adds WORKER_URL itself; the worker cannot reference its own URL)
  backend_env = merge(
    {
      ENV                   = "prod"
      APP_DOMAIN            = var.domain
      APP_BASE_URL          = local.public_url
      API_PUBLIC_URL        = local.public_url
      CORS_ORIGINS          = local.public_url
      WEB_INTERNAL_URL      = local.public_url # Chromium in the worker opens the public site
      COOKIE_SECURE         = "true"
      TRUSTED_PROXY_HOPS    = "2" # X-Forwarded-For: <client>, <LB>; verified 2026-10-15 (docs/DEPLOY.md section 4)
      DB_POOL_SIZE          = "3"
      STORAGE_BACKEND       = "gcs"
      GCS_BUCKET            = google_storage_bucket.uploads.name
      TASK_QUEUE            = "cloud_tasks"
      GCP_PROJECT           = var.project_id
      GCP_LOCATION          = var.region
      CLOUD_TASKS_QUEUE     = google_cloud_tasks_queue.jobs.name
      TASKS_SERVICE_ACCOUNT = google_service_account.tasks.email
      MAIL_BACKEND          = contains(keys(var.app_env), "SMTP_HOST") ? "smtp" : "log"
    },
    var.captcha_provider == "" ? {} : { CAPTCHA_PROVIDER = var.captcha_provider },
    var.next_public_friendly_sitekey == "" ? {} : { FRIENDLY_CAPTCHA_SITEKEY = var.next_public_friendly_sitekey },
    var.design_model == "" ? {} : { DESIGN_MODEL = var.design_model },
    var.maps_provider == "" ? {} : { MAPS_PROVIDER = var.maps_provider },
    var.short_text_model == "" ? {} : { SHORT_TEXT_MODEL = var.short_text_model },
    var.app_env,
  )
}

# ---------------------------------------------------------------- API (public via LB only)
resource "google_cloud_run_v2_service" "api" {
  name                = "expose-api"
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"
  deletion_protection = false

  template {
    labels                           = { secrets = local.secrets_revision }
    service_account                  = google_service_account.api.email
    max_instance_request_concurrency = 40
    timeout                          = "120s" # PDF download renders synchronously via the worker

    scaling {
      min_instance_count = var.api_min_instances
      max_instance_count = var.api_max_instances
    }
    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [local.cloudsql]
      }
    }
    containers {
      image = local.images.api
      resources {
        limits = { cpu = "1", memory = "512Mi" }
      }
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }
      dynamic "env" {
        for_each = merge(local.backend_env, { SERVICE_ROLE = "api", PDF_RENDERER = "remote", WORKER_URL = google_cloud_run_v2_service.worker.uri })
        content {
          name  = env.key
          value = env.value
        }
      }
      dynamic "env" {
        for_each = local.secret_names
        content {
          name = env.value
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.app[env.value].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }
  depends_on = [
    google_secret_manager_secret_version.app,
    google_secret_manager_secret_iam_member.access,
    google_project_iam_member.cloudsql_client,
    google_storage_bucket_iam_member.uploads,
  ]
}

# ---------------------------------------------------------------- worker (IAM-protected: tasks SA + API SA)
resource "google_cloud_run_v2_service" "worker" {
  name                = "expose-worker"
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL" # reachable by Cloud Tasks / API, but every call needs an IAM ID token
  deletion_protection = false

  template {
    labels                           = { secrets = local.secrets_revision }
    service_account                  = google_service_account.worker.email
    max_instance_request_concurrency = 4
    timeout                          = "900s"

    scaling {
      min_instance_count = 0
      max_instance_count = var.worker_max_instances
    }
    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [local.cloudsql]
      }
    }
    containers {
      image = local.images.worker
      resources {
        limits = { cpu = "2", memory = "2Gi" }
      }
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }
      dynamic "env" {
        for_each = merge(local.backend_env, { SERVICE_ROLE = "worker", PDF_RENDERER = "playwright" })
        content {
          name  = env.key
          value = env.value
        }
      }
      dynamic "env" {
        for_each = local.secret_names
        content {
          name = env.value
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.app[env.value].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }
  depends_on = [
    google_secret_manager_secret_version.app,
    google_secret_manager_secret_iam_member.access,
    google_project_iam_member.cloudsql_client,
    google_storage_bucket_iam_member.uploads,
  ]
}

resource "google_cloud_run_v2_service_iam_member" "worker_invokers" {
  for_each = {
    tasks = google_service_account.tasks.email
    api   = google_service_account.api.email
  }
  name     = google_cloud_run_v2_service.worker.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "serviceAccount:${each.value}"
}

# ---------------------------------------------------------------- web (public via LB only)
resource "google_cloud_run_v2_service" "web" {
  name                = "expose-web"
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"
  deletion_protection = false

  template {
    service_account                  = google_service_account.web.email
    max_instance_request_concurrency = 80

    scaling {
      min_instance_count = var.web_min_instances
      max_instance_count = var.web_max_instances
    }
    containers {
      image = local.images.web
      ports {
        container_port = 3000
      }
      resources {
        limits = { cpu = "1", memory = "512Mi" }
      }
      env {
        name  = "API_URL"
        value = local.public_url # server-side fetches go through the LB (/api/* -> api service)
      }
    }
  }
}

# The LB is the only way in (ingress setting), so the services themselves allow unauthenticated invocation.
resource "google_cloud_run_v2_service_iam_member" "public" {
  for_each = {
    api = google_cloud_run_v2_service.api.name
    web = google_cloud_run_v2_service.web.name
  }
  name     = each.value
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# ---------------------------------------------------------------- jobs: migrations + daily retention cleanup
resource "google_cloud_run_v2_job" "job" {
  for_each = {
    migrate    = ["alembic", "upgrade", "head"]
    cleanup    = ["python", "-m", "app.cli", "cleanup"]
    mail-retry = ["python", "-m", "app.cli", "mail-retry"]
    # invite links on demand: lists them by default; create/delete by overriding the args per execution
    # (deploy/README.md, "Invite links"). Not scheduled.
    invite = ["python", "-m", "app.cli", "list-invites"]
  }
  name                = "expose-${each.key}"
  location            = var.region
  deletion_protection = false

  template {
    template {
      service_account = google_service_account.api.email
      timeout         = "900s"
      max_retries     = 1

      volumes {
        name = "cloudsql"
        cloud_sql_instance {
          instances = [local.cloudsql]
        }
      }
      containers {
        image   = local.images.api
        command = [each.value[0]]
        args    = slice(each.value, 1, length(each.value))
        volume_mounts {
          name       = "cloudsql"
          mount_path = "/cloudsql"
        }
        dynamic "env" {
          for_each = merge(local.backend_env, { SERVICE_ROLE = "api", PDF_RENDERER = "remote" })
          content {
            name  = env.key
            value = env.value
          }
        }
        dynamic "env" {
          for_each = local.secret_names
          content {
            name = env.value
            value_source {
              secret_key_ref {
                secret  = google_secret_manager_secret.app[env.value].secret_id
                version = "latest"
              }
            }
          }
        }
      }
    }
  }
  depends_on = [
    google_secret_manager_secret_version.app,
    google_secret_manager_secret_iam_member.access,
    google_project_iam_member.cloudsql_client,
    google_storage_bucket_iam_member.uploads,
  ]
}

resource "google_cloud_run_v2_job_iam_member" "scheduler_runs_cleanup" {
  for_each = toset(["cleanup", "mail-retry"])
  name     = google_cloud_run_v2_job.job[each.value].name
  location = var.region
  role     = "roles/run.invoker"
  member   = "serviceAccount:${google_service_account.scheduler.email}"
}

resource "google_cloud_scheduler_job" "cleanup" {
  name      = "expose-cleanup-daily"
  region    = var.region
  schedule  = "17 3 * * *"
  time_zone = "Europe/Berlin"

  http_target {
    http_method = "POST"
    uri         = "https://run.googleapis.com/v2/projects/${var.project_id}/locations/${var.region}/jobs/${google_cloud_run_v2_job.job["cleanup"].name}:run"
    oauth_token {
      service_account_email = google_service_account.scheduler.email
    }
  }
  depends_on = [google_project_service.apis]
}

# Mails that failed wait in the outbox (apps/api/app/services/outbox.py) and are sent again from here.
resource "google_cloud_scheduler_job" "mail_retry" {
  name      = "expose-mail-retry"
  region    = var.region
  schedule  = "*/10 * * * *"
  time_zone = "Europe/Berlin"

  http_target {
    http_method = "POST"
    uri         = "https://run.googleapis.com/v2/projects/${var.project_id}/locations/${var.region}/jobs/${google_cloud_run_v2_job.job["mail-retry"].name}:run"
    oauth_token {
      service_account_email = google_service_account.scheduler.email
    }
  }
  depends_on = [google_project_service.apis]
}
