# Global external Application Load Balancer:  /api/* -> api,  everything else -> web.
locals {
  www_host    = "www.${var.domain}"
  www_enabled = var.www_redirect && !startswith(var.domain, "www.")
}

resource "google_compute_global_address" "lb" {
  name       = "expose-lb-ip"
  depends_on = [google_project_service.apis]
}

resource "google_compute_region_network_endpoint_group" "neg" {
  for_each              = { api = google_cloud_run_v2_service.api.name, web = google_cloud_run_v2_service.web.name }
  name                  = "expose-${each.key}-neg"
  region                = var.region
  network_endpoint_type = "SERVERLESS"
  cloud_run {
    service = each.value
  }
}

resource "google_compute_security_policy" "armor" {
  count = var.enable_cloud_armor ? 1 : 0
  name  = "expose-armor"

  rule {
    priority = 1000
    action   = "throttle"
    match {
      versioned_expr = "SRC_IPS_V1"
      config {
        src_ip_ranges = ["*"]
      }
    }
    rate_limit_options {
      conform_action = "allow"
      exceed_action  = "deny(429)"
      enforce_on_key = "IP"
      rate_limit_threshold {
        count        = var.armor_rate_limit_per_minute
        interval_sec = 60
      }
    }
  }
  rule {
    priority = 2147483647
    action   = "allow"
    match {
      versioned_expr = "SRC_IPS_V1"
      config {
        src_ip_ranges = ["*"]
      }
    }
  }
  depends_on = [google_project_service.apis]
}

resource "google_compute_backend_service" "backend" {
  for_each              = { api = false, web = var.enable_cdn }
  name                  = "expose-${each.key}-backend"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  protocol              = "HTTPS"
  security_policy       = var.enable_cloud_armor ? google_compute_security_policy.armor[0].id : null
  enable_cdn            = each.value

  backend {
    group = google_compute_region_network_endpoint_group.neg[each.key].id
  }
  dynamic "cdn_policy" {
    for_each = each.value ? [1] : []
    content {
      cache_mode = "USE_ORIGIN_HEADERS"
    }
  }
  log_config {
    enable      = true
    sample_rate = 0.2
  }
}

resource "google_compute_url_map" "https" {
  name = "expose-https"

  # Requests that do not carry our hostname (internet scanners probing the bare IP, WebSocket probes, ...) are
  # redirected to the domain instead of reaching Cloud Run, where they would hold a request slot until the timeout.
  default_url_redirect {
    host_redirect  = var.domain
    https_redirect = true
    strip_query    = true
  }

  host_rule {
    hosts        = [var.domain]
    path_matcher = "site"
  }
  # www.<domain> -> <domain> (same path and query), so there is one canonical address
  dynamic "host_rule" {
    for_each = local.www_enabled ? [1] : []
    content {
      hosts        = [local.www_host]
      path_matcher = "www"
    }
  }
  path_matcher {
    name            = "site"
    default_service = google_compute_backend_service.backend["web"].id
    path_rule {
      paths   = ["/api", "/api/*"]
      service = google_compute_backend_service.backend["api"].id
    }
  }
  dynamic "path_matcher" {
    for_each = local.www_enabled ? [1] : []
    content {
      name = "www"
      default_url_redirect {
        host_redirect          = var.domain
        https_redirect         = false # the request already arrived over https
        redirect_response_code = "MOVED_PERMANENTLY_DEFAULT"
        strip_query            = false
      }
    }
  }
}

resource "google_compute_managed_ssl_certificate" "cert" {
  name = "expose-cert"
  managed {
    domains = [var.domain]
  }
  lifecycle {
    create_before_destroy = true
  }
}

# A separate certificate for www, so the existing one (and the site) is untouched while this one provisions.
resource "google_compute_managed_ssl_certificate" "www" {
  count = local.www_enabled ? 1 : 0
  name  = "expose-cert-www"
  managed {
    domains = [local.www_host]
  }
  lifecycle {
    create_before_destroy = true
  }
}

resource "google_compute_target_https_proxy" "https" {
  name    = "expose-https-proxy"
  url_map = google_compute_url_map.https.id
  ssl_certificates = concat(
    [google_compute_managed_ssl_certificate.cert.id],
    google_compute_managed_ssl_certificate.www[*].id,
  )
}

resource "google_compute_global_forwarding_rule" "https" {
  name                  = "expose-https"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  ip_address            = google_compute_global_address.lb.id
  port_range            = "443"
  target                = google_compute_target_https_proxy.https.id
}

# http -> https
resource "google_compute_url_map" "redirect" {
  name = "expose-http-redirect"
  # straight to the canonical host, so http://www.<domain> needs one hop, not two
  default_url_redirect {
    host_redirect          = var.domain
    https_redirect         = true
    redirect_response_code = "MOVED_PERMANENTLY_DEFAULT"
    strip_query            = false
  }
}

resource "google_compute_target_http_proxy" "http" {
  name    = "expose-http-proxy"
  url_map = google_compute_url_map.redirect.id
}

resource "google_compute_global_forwarding_rule" "http" {
  name                  = "expose-http"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  ip_address            = google_compute_global_address.lb.id
  port_range            = "80"
  target                = google_compute_target_http_proxy.http.id
}
