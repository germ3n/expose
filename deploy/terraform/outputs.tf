output "lb_ip" {
  value       = google_compute_global_address.lb.address
  description = "Create an A record for the domain pointing here; the managed certificate activates afterwards (can take up to an hour)."
}

output "registry" {
  value = local.registry
}

output "worker_url" {
  value = google_cloud_run_v2_service.worker.uri
}

output "stripe_webhook_url" {
  value = "${local.public_url}/api/webhooks/stripe"
}

output "google_oauth_redirect_uri" {
  value = "${local.public_url}/api/auth/google/callback"
}

output "www_dns" {
  value       = local.www_enabled ? "Create an A record for ${local.www_host} pointing at ${google_compute_global_address.lb.address}; its certificate activates afterwards (up to an hour). It redirects to https://${var.domain}." : "www is not enabled"
  description = "DNS record needed for the www redirect."
}
