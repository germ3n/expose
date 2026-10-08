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
