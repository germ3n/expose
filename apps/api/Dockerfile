# Targets: `worker` (adds Chromium for PDF rendering + job endpoints) and `api` (default, the last stage).
FROM python:3.12-slim AS base
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock* ./
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1
# Cloud Run injects PORT (8080); 8000 for docker compose / local runs.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers"]

FROM base AS worker
RUN uv sync --no-dev --no-install-project --extra gcp --extra render \
    && playwright install --with-deps chromium
COPY . .
ENV SERVICE_ROLE=worker PDF_RENDERER=playwright
EXPOSE 8000

FROM base AS api
RUN uv sync --no-dev --no-install-project --extra gcp
COPY . .
EXPOSE 8000
