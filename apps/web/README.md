# expose.ai web

Next.js 16 (App Router), Tailwind 4, shadcn/ui, next-intl (de/en/es).

```bash
npm install
npm run dev            # real backend: /api proxied to API_URL (default http://localhost:8000)
npm run dev:mock       # in-process mock API, demo login demo@example-expose.tld / demo1234
npm run check          # typecheck + lint + i18n:check + vitest
npm run build
```

See `COMPONENTS.md` (component register, mandatory) and `.env.example`.

## Docker / deployment

```bash
docker build -t expose-web \
  --build-arg API_URL=https://api.internal.example \
  --build-arg NEXT_PUBLIC_APP_URL=https://example-expose.tld \
  --build-arg NEXT_PUBLIC_GOOGLE_MAPS_KEY=... .
docker run -p 3000:3000 expose-web   # honors PORT (Cloud Run)
```

`NEXT_PUBLIC_*` and the `/api` rewrite target are baked in at build time. Behind a load balancer, route `/api/*` to the API service and everything else to this one; the rewrite then only acts as a fallback. `API_URL` is also read at runtime for server-side fetches.
