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
  }
  # Recommended: keep state in a GCS bucket you create by hand, e.g.
  # backend "gcs" { bucket = "<project>-tfstate" prefix = "expose" }
  backend "gcs" {
    bucket = "expose-ai-project-tfstate"
    prefix = "expose"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
