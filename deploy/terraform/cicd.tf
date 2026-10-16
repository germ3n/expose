# ---------------------------------------------------------------------------------------------------------------
# Keyless CI/CD deploy (.github/workflows/deploy.yml). GitHub Actions presents its OIDC token to a Workload Identity
# Pool; the token is exchanged for short-lived credentials of the `expose-deploy` service account. No service-account
# key is ever stored in GitHub. Only the one repository below can impersonate the account.
#
# Bootstrap: this must be applied once from a trusted machine (your own gcloud, as owner) before CI can use it,
# because CI authenticates *through* it. After the first apply, copy the two outputs (cicd_wif_provider,
# cicd_deploy_sa) into the repo's GitHub Actions secrets. See deploy/README.md.
# ---------------------------------------------------------------------------------------------------------------

variable "github_repository" {
  type        = string
  default     = "germ3n/expose"
  description = "owner/repo allowed to deploy via Workload Identity Federation"
}

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github-actions"
  display_name              = "GitHub Actions"
  description               = "Lets the ${var.github_repository} repository deploy without a stored key"
  depends_on                = [google_project_service.apis]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub OIDC"
  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.repository" = "assertion.repository"
  }
  # Only tokens issued for this exact repository are accepted; everything else is rejected at the exchange.
  attribute_condition = "assertion.repository == \"${var.github_repository}\""
  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account" "deploy" {
  account_id   = "expose-deploy"
  display_name = "CI/CD deploy (GitHub Actions)"
  depends_on   = [google_project_service.apis]
}

# Terraform here manages the whole project (services, IAM bindings, service accounts, secrets, load balancer, SQL),
# so the deploy identity needs broad authority, like the human who runs deploy.sh today. Owner is the pragmatic
# choice for a single-project setup; scope it down to explicit admin roles later if you want least privilege.
resource "google_project_iam_member" "deploy_owner" {
  project = var.project_id
  role    = "roles/owner"
  member  = "serviceAccount:${google_service_account.deploy.email}"
}

# Only workflow runs from the allowed repository may impersonate the deploy account.
resource "google_service_account_iam_member" "deploy_wif" {
  service_account_id = google_service_account.deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${var.github_repository}"
}

output "cicd_wif_provider" {
  description = "Set as GitHub Actions secret WIF_PROVIDER"
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "cicd_deploy_sa" {
  description = "Set as GitHub Actions secret DEPLOY_SA"
  value       = google_service_account.deploy.email
}
