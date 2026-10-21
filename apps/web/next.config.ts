import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const mockMode = process.env.NEXT_PUBLIC_MOCK_API === "1";
const apiUrl = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "standalone", // minimal self-contained server for the Docker image
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // SAMEORIGIN: the editor embeds /render in an iframe of its own origin
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    // Shareable invite links: /?invite=CODE (or /en?invite=CODE) go to the API, which grants the plan or remembers
    // the code until the visitor has an account (apps/api/app/routers/invites.py). Redirects run before proxy.ts,
    // so the locale redirect does not drop the code. The link's language travels as `lang` (none = German, as "/"
    // always opens the German site). The API marks its own redirects with `invite_status`, never `invite`, so this
    // cannot loop.
    const invite = { type: "query" as const, key: "invite", value: "(?<code>[A-Za-z0-9]{6,16})" };
    return [
      { source: "/", has: [invite], destination: "/api/invite/:code", permanent: false },
      { source: "/:locale(de|en)", has: [invite], destination: "/api/invite/:code?lang=:locale", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // In mock mode /api/* is served by the route handler in app/api/[...path].
    if (mockMode) return [];
    return {
      beforeFiles: [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default withNextIntl(nextConfig);
