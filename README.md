<div align="center">

# Exposé AI

**Turn property details into a branded real estate brochure.**

Import a PDF or listing URL, refine the facts, add your photos and branding, and export your exposé.

[![Tests](https://github.com/germ3n/expose/actions/workflows/tests.yml/badge.svg)](https://github.com/germ3n/expose/actions/workflows/tests.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)

[Features](#features) · [Quick start](#quick-start) · [Configuration](#configuration) · [Documentation](#documentation)

</div>

Exposé AI is a full-stack application for real estate agents creating property brochures. It combines AI-assisted data extraction and writing with editable property information, location analysis, generated designs, and PDF and HTML export. The interface is available in German and English.

## Preview

| Editorial | Gallery |
| :---: | :---: |
| ![Editorial brochure cover](apps/web/public/examples/showcase-editorial/page-1.webp) | ![Gallery brochure cover](apps/web/public/examples/showcase-gallery/page-1.webp) |
| [View PDF](apps/web/public/examples/showcase-editorial/brochure.pdf) | [View PDF](apps/web/public/examples/showcase-gallery/brochure.pdf) |

## Features

- **Import existing material** — extract property facts and photos from PDFs, use vision-based extraction for scanned documents, or import details from a listing URL.
- **Edit the details** — review imported values and complete property, pricing, address, and energy information.
- **Write with AI** — generate editable property descriptions, location summaries, and contact text using OpenAI or Anthropic.
- **Add location context** — find nearby amenities with Google Maps, OpenStreetMap, or Geoapify.
- **Make it your own** — upload photos, floor plans, and a logo; choose colors, typography, and brochure designs.
- **Preview and export** — review the brochure before downloading a PDF or exporting HTML.
- **Manage your work** — save and duplicate exposés, reuse broker profile information, and manage billing through Stripe.
- **Develop without provider keys** — built-in fake integrations let you explore the application locally.

## Stack

| Layer | Technologies |
| --- | --- |
| Web | Next.js 16 App Router, React, TypeScript, Tailwind CSS 4, shadcn/ui, next-intl |
| API | FastAPI, Pydantic, SQLAlchemy 2, Alembic |
| Database | MySQL 8; SQLite for local development and tests |
| Documents | pdfplumber, PyMuPDF, Playwright / Chromium |
| Tests | pytest, Vitest, Cypress |
| Deployment | Docker, Terraform, Google Cloud Run, Cloud SQL, Cloud Storage, Cloud Tasks |

## Quick start

Use Node.js 24, Python 3.12+, and [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/germ3n/expose.git
cd expose
```

### 1. Start the API

Run the following from the repository root. This setup uses SQLite and fake integrations, so provider keys and a MySQL server are optional.

```bash
cd apps/api
uv sync
cp .env.example .env
```

Set this value in `apps/api/.env`:

```dotenv
DATABASE_URL=sqlite:///./dev.db
```

Then initialize the database and start the API:

```bash
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

### 2. Start the web app

In a second terminal, from the repository root:

```bash
cd apps/web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The web app proxies `/api/*` to the backend at `http://localhost:8000`.

- Interactive API documentation: [localhost:8000/api/docs](http://localhost:8000/api/docs)
- Health endpoint: [localhost:8000/api/health](http://localhost:8000/api/health)
- Email verification is enabled by default. With the log mail backend, the verification link appears in the API terminal.
- AI, maps, payments, and PDF rendering use development stand-ins until real providers are configured. The default PDF renderer produces a placeholder rather than the designed brochure.

### Frontend demo

To explore the interface without starting the API, run this from `apps/web`:

```bash
npm ci
npm run dev:mock
```

Demo login: `demo@expose-ai.app` / `demo1234`.

### MySQL with Docker

As an alternative to the host-run API, run this from the repository root:

```bash
docker compose up --build
```

This starts MySQL and the API, applies database migrations, and exposes the API on port `8000`. Start the web app separately with `npm run dev` in `apps/web`. Stop the host-run API first if it already occupies port `8000`.

## Configuration

Backend settings live in `apps/api/.env`. See [the environment example](apps/api/.env.example) and [API configuration](apps/api/README.md) for details.

| Capability | Settings |
| --- | --- |
| AI provider | `AI_PROVIDER=openai` or `anthropic`, plus the matching API key and extraction/text model settings |
| Design and short-text models | `DESIGN_MODEL`, `SHORT_TEXT_MODEL` |
| Nearby amenities | `MAPS_PROVIDER=google`, `osm`, or `geoapify`, plus the provider's required settings |
| Billing | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and plan price configuration |
| PDF export | `PDF_RENDERER=playwright` and `WEB_INTERNAL_URL` |
| Email | `MAIL_BACKEND=smtp` and `SMTP_*` settings |
| File storage | `STORAGE_BACKEND=local`, or `gcs` with `GCS_BUCKET` |
| Background jobs | `TASK_QUEUE=thread`, `inline`, or `cloud_tasks` |

The OpenAI model names in `.env.example` are placeholders. Set valid model IDs for your provider before enabling real AI calls.

For real brochure PDFs with a **host-run API**, install Chromium from `apps/api`:

```bash
uv sync --extra render
uv run playwright install chromium
```

Set `PDF_RENDERER=playwright` and `WEB_INTERNAL_URL=http://localhost:3000` in the API environment, then restart the API. Keep the web app running so Chromium can load the brochure render route. Container and cloud deployments need a web URL reachable from the renderer; see [deployment instructions](deploy/README.md).

## Development

Run backend tests from `apps/api`:

```bash
uv run pytest
```

Run frontend checks from `apps/web`:

```bash
npm run check
npm run build
```

`npm run check` runs TypeScript checks, ESLint, translation checks, and Vitest. Cypress end-to-end tests are available through `npm run e2e`; see [the stack script](apps/web/cypress/stack.sh) for prerequisites and options.

## Repository layout

```text
apps/api/       FastAPI backend, migrations, integrations, prompts, and tests
apps/web/       Next.js frontend, brochure renderer, and UI tests
brand/          Brand guidelines and shared design tokens
deploy/         Google Cloud deployment scripts and Terraform
docs/           Product, API, architecture, and design documentation
examples/       Source PDFs and images
prototype/      Early landing page prototype
stock_pics/     Sample photography
```

## Documentation

- [Backend setup and integrations](apps/api/README.md)
- [Frontend setup](apps/web/README.md)
- [API reference](docs/API.md)
- [Technical architecture](docs/TECH.md)
- [Brochure design](docs/BROCHURE_DESIGN.md)
- [Frontend component guide](apps/web/COMPONENTS.md)
- [Google Cloud deployment](deploy/README.md)
