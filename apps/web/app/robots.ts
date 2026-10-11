import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

/** Public marketing pages are crawlable; the signed-in app, API and render route are not. */
export default function robots(): MetadataRoute.Robots {
  const base = siteConfig.domain.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/render/",
          "/*/dashboard",
          "/*/wizard",
          "/*/profile",
          "/*/billing",
          "/*/account",
          "/*/start",
          "/*/login",
          "/*/register",
          "/*/forgot-password",
          "/*/reset-password",
          "/*/verify-email",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
