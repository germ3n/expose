# One service account per role, each with only what it needs.
resource "google_service_account" "api" {
  account_id   = "expose-api"
  display_name = "expose API service and jobs"
  depends_on   = [google_project_service.apis]
}

resource "google_service_account" "worker" {
  account_id   = "expose-worker"
  display_name = "expose worker (jobs, PDF rendering)"
  depends_on   = [google_project_service.apis]
}

resource "google_service_account" "web" {
  account_id   = "expose-web"
  display_name = "expose web (Next.js)"
  depends_on   = [google_project_service.apis]
}

# Identity Cloud Tasks uses to call the worker (OIDC token).
resource "google_service_account" "tasks" {
  account_id   = "expose-tasks"
  display_name = "Cloud Tasks invoker"
  depends_on   = [google_project_service.apis]
}

resource "google_service_account" "scheduler" {
  account_id   = "expose-scheduler"
  display_name = "Cloud Scheduler job runner"
  depends_on   = [google_project_service.apis]
}

locals {
  backend_sas = {
    api    = google_service_account.api.email
    worker = google_service_account.worker.email
  }
}

resource "google_project_iam_member" "cloudsql_client" {
  for_each = local.backend_sas
  project  = var.project_id
  role     = "roles/cloudsql.client"
  member   = "serviceAccount:${each.value}"
}

# The ops dashboard (/api/ops) reads the uptime check and the request counts: read-only, metrics only.
resource "google_project_iam_member" "api_monitoring_viewer" {
  project = var.project_id
  role    = "roles/monitoring.viewer"
  member  = "serviceAccount:${google_service_account.api.email}"
}

resource "google_storage_bucket_iam_member" "uploads" {
  for_each = local.backend_sas
  bucket   = google_storage_bucket.uploads.name
  role     = "roles/storage.objectAdmin"
  member   = "serviceAccount:${each.value}"
}

resource "google_cloud_tasks_queue_iam_member" "enqueuer" {
  for_each = local.backend_sas
  name     = google_cloud_tasks_queue.jobs.name
  location = var.region
  role     = "roles/cloudtasks.enqueuer"
  member   = "serviceAccount:${each.value}"
}

# Enqueuers may attach the tasks service account's OIDC token to a task.
resource "google_service_account_iam_member" "act_as_tasks" {
  for_each           = local.backend_sas
  service_account_id = google_service_account.tasks.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${each.value}"
}

resource "google_secret_manager_secret_iam_member" "access" {
  for_each = {
    for pair in setproduct(keys(local.backend_sas), local.secret_names) : "${pair[0]}-${pair[1]}" => {
      sa     = local.backend_sas[pair[0]]
      secret = pair[1]
    }
  }
  secret_id = google_secret_manager_secret.app[each.value.secret].id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${each.value.sa}"
}
