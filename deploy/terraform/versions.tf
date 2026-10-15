terraform {
  required_version = ">= 1.6"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4"
    }
  }
  # Recommended: keep state in a GCS bucket you create by hand, e.g.
  # backend "gcs" { bucket = "<project>-tfstate" prefix = "expose" }
  backend "gcs" {
    bucket = "expose-ai-project-tfstate"
    prefix = "expose"
  }
}

provider "google" {
  project               = var.project_id
  region                = var.region
  billing_project       = var.project_id # quota project for the Billing Budgets API under user credentials
  user_project_override = true
}
