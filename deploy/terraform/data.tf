# ---- Cloud SQL (MySQL 8), reached from Cloud Run through the built-in Cloud SQL connector (unix socket) ----
resource "google_sql_database_instance" "main" {
  name                = "expose-mysql"
  database_version    = "MYSQL_8_0"
  region              = var.region
  deletion_protection = var.deletion_protection

  settings {
    tier              = var.db_tier
    availability_type = var.db_high_availability ? "REGIONAL" : "ZONAL"
    disk_autoresize   = true

    backup_configuration {
      enabled                        = true
      binary_log_enabled             = true # point-in-time recovery
      transaction_log_retention_days = 7
    }
    ip_configuration {
      ipv4_enabled = true # no authorized networks: only the connector (IAM) can connect
    }
    maintenance_window {
      day  = 7
      hour = 3
    }
  }
  depends_on = [google_project_service.apis]
}

resource "google_sql_database" "app" {
  name      = "expose"
  instance  = google_sql_database_instance.main.name
  charset   = "utf8mb4"
  collation = "utf8mb4_0900_ai_ci"
}

resource "random_password" "db" {
  length  = 32
  special = false # goes into a URL
}

resource "google_sql_user" "app" {
  name     = "expose"
  instance = google_sql_database_instance.main.name
  password = random_password.db.result
}

# ---- uploads and rendered PDFs (private) ----
resource "google_storage_bucket" "uploads" {
  name                        = "${var.project_id}-expose-files"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = !var.deletion_protection
  depends_on                  = [google_project_service.apis]
}

# ---- background jobs ----
resource "google_cloud_tasks_queue" "jobs" {
  name       = "jobs"
  location   = var.region
  depends_on = [google_project_service.apis]

  retry_config {
    max_attempts = 3
    min_backoff  = "10s"
    max_backoff  = "120s"
  }
  rate_limits {
    max_concurrent_dispatches = var.worker_max_instances * 4
  }
}

# ---- secrets ----
resource "random_password" "secret_key" {
  length  = 64
  special = false
}

locals {
  database_url = "mysql+pymysql://${google_sql_user.app.name}:${random_password.db.result}@/${google_sql_database.app.name}?unix_socket=/cloudsql/${google_sql_database_instance.main.connection_name}&charset=utf8mb4"

  secret_values = merge(var.app_secrets, {
    SECRET_KEY   = random_password.secret_key.result
    DATABASE_URL = local.database_url
  })
  secret_names = toset(concat(["SECRET_KEY", "DATABASE_URL"], nonsensitive(keys(var.app_secrets))))
}

resource "google_secret_manager_secret" "app" {
  for_each  = local.secret_names
  secret_id = "expose-${lower(replace(each.value, "_", "-"))}"
  replication {
    auto {}
  }
  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "app" {
  for_each    = local.secret_names
  secret      = google_secret_manager_secret.app[each.value].id
  secret_data = local.secret_values[each.value]
  # Terraform seeds the first version, then never overwrites the value. Live values are owned by Secret Manager and
  # changed out of band (the deploy workflow's secret overlay, `gcloud secrets versions add`, or the console), so a
  # deploy — or a stale tfvars — can never clobber a live key. Cloud Run reads "latest", so new versions take effect
  # on the next rollout. To retire a key, delete its secret AND remove it from app_secrets (else it is recreated empty).
  lifecycle {
    ignore_changes = [secret_data]
  }
}
