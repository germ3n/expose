# syntax=docker/dockerfile:1
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* values and the /api rewrite target are inlined at build time.
ARG API_URL=http://localhost:8000
ARG NEXT_PUBLIC_APP_URL=https://expose-ai.app
ARG NEXT_PUBLIC_GOOGLE_MAPS_KEY=
# maps backend: "google", "osm" (OpenStreetMap tiles), or empty = auto (Google when the key above is set)
ARG NEXT_PUBLIC_MAPS_PROVIDER=
ARG NEXT_PUBLIC_MAP_TILE_URL=
ARG NEXT_PUBLIC_MAP_TILE_ATTRIBUTION=
ARG NEXT_PUBLIC_GA_ID=
# Cloudflare Turnstile site key; empty = no bot check on the forms
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY=
ARG NEXT_PUBLIC_FRIENDLY_SITEKEY=
ARG NEXT_PUBLIC_FRIENDLY_EU=
ARG NEXT_PUBLIC_CAPTCHA_PROVIDER=
# "1" shows "Continue with Apple" (the API needs the APPLE_* settings)
ARG NEXT_PUBLIC_APPLE_SIGNIN=
# "1" shows "Continue with Facebook" (the API needs FACEBOOK_APP_ID / FACEBOOK_APP_SECRET)
ARG NEXT_PUBLIC_FACEBOOK_SIGNIN=
# brand name; empty = the default in lib/site-config.ts
ARG NEXT_PUBLIC_APP_NAME=
ENV API_URL=$API_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_GOOGLE_MAPS_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_KEY \
    NEXT_PUBLIC_MAPS_PROVIDER=$NEXT_PUBLIC_MAPS_PROVIDER \
    NEXT_PUBLIC_MAP_TILE_URL=$NEXT_PUBLIC_MAP_TILE_URL \
    NEXT_PUBLIC_MAP_TILE_ATTRIBUTION=$NEXT_PUBLIC_MAP_TILE_ATTRIBUTION \
    NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY \
    NEXT_PUBLIC_FRIENDLY_SITEKEY=$NEXT_PUBLIC_FRIENDLY_SITEKEY \
    NEXT_PUBLIC_FRIENDLY_EU=$NEXT_PUBLIC_FRIENDLY_EU \
    NEXT_PUBLIC_CAPTCHA_PROVIDER=$NEXT_PUBLIC_CAPTCHA_PROVIDER \
    NEXT_PUBLIC_APPLE_SIGNIN=$NEXT_PUBLIC_APPLE_SIGNIN \
    NEXT_PUBLIC_FACEBOOK_SIGNIN=$NEXT_PUBLIC_FACEBOOK_SIGNIN \
    NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_TELEMETRY_DISABLED=1
# next/font downloads every font file from Google here and bundles it into /_next/static/media, so the running
# site serves all fonts itself and visitors never contact Google. The download can fail on a flaky network: retry.
RUN for i in 1 2 3; do npm run build && exit 0; echo "build attempt $i failed, retrying"; sleep 5; done; exit 1

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app
EXPOSE 3000
# API_URL can also be set at runtime for server-side fetches (lib/server-api.ts).
CMD ["node", "server.js"]
