import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.config import get_settings
from app.e2e import E2ETokenMiddleware
from app.errors import install_error_handlers
from app.routers import auth, exposes, internal, invites, misc, ops, profile
from app.routers import e2e as e2e_router
from app.security import CsrfOriginMiddleware


def create_app() -> FastAPI:
    s = get_settings()
    logging.basicConfig(level=logging.INFO)
    # httpx logs every request line at INFO, and the Telegram bot token is part of that URL
    logging.getLogger("httpx").setLevel(logging.WARNING)
    app = FastAPI(
        title=f"{s.app_name} API",
        version="0.1.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        generate_unique_id_function=lambda r: r.name,
    )
    install_error_handlers(app)
    # order: last added runs first
    app.add_middleware(CsrfOriginMiddleware)
    app.add_middleware(SessionMiddleware, secret_key=s.secret_key, session_cookie="oauth_state", max_age=600,
                       same_site="lax", https_only=s.cookie_secure)
    app.add_middleware(CORSMiddleware, allow_origins=s.cors_origin_list, allow_credentials=True,
                       allow_methods=["*"], allow_headers=["*"])
    app.add_middleware(E2ETokenMiddleware)
    for r in (auth.router, profile.router, exposes.router, misc.router, invites.router, ops.router, e2e_router.router):
        app.include_router(r, prefix="/api")
    if s.service_role in ("worker", "all"):
        app.include_router(internal.router)
    return app


app = create_app()
