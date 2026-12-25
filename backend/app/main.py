"""FastAPI application entrypoint."""
from __future__ import annotations

import os

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from scalar_fastapi import get_scalar_api_reference

from app.core.memory import get_redis_client
from app.middleware_setup import configure_middleware
from app.router_registry import register_routers
from app.routes.health import (
    cors_test,
    db_health_check,
    frontend_health_check,
    health_check,
    redis_health_check,
    root,
)
from app.startup import STARTUP_VERBOSE_LOGS, lifespan, logger, startup_log
from app.utils.env_check import check_env

app = FastAPI(
    title="Aika Chatbot API",
    description="API for Aika Chatbot - UGM AI Care. Uses FastAPI.",
    version="0.1",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
)

origins = configure_middleware(app)
register_routers(app)
startup_log(f"Allowed origins: {origins}")

check_env(verbose=STARTUP_VERBOSE_LOGS)


@app.get("/openapi.json", include_in_schema=False)
async def custom_openapi():
    """Custom OpenAPI endpoint with safe error reporting."""
    try:
        if app.openapi_schema:
            return app.openapi_schema
        openapi_schema = app.openapi()
        app.openapi_schema = openapi_schema
        return openapi_schema
    except Exception:
        logger.error("OpenAPI generation failed", exc_info=True)
        return JSONResponse({"detail": "OpenAPI schema unavailable"}, status_code=500)


@app.get("/docs", include_in_schema=False)
async def scalar_html():
    """Scalar API Reference."""
    return get_scalar_api_reference(
        openapi_url=app.openapi_url,
        title=app.title,
        servers=[
            {"url": "http://localhost:22001", "description": "Local Development"},
            {"url": "https://api.aicare.ina17.com", "description": "Production"},
        ],
    )


__all__ = [
    "app",
    "cors_test",
    "custom_openapi",
    "db_health_check",
    "frontend_health_check",
    "get_redis_client",
    "health_check",
    "lifespan",
    "logger",
    "origins",
    "redis_health_check",
    "root",
    "scalar_html",
    "startup_log",
]


if __name__ == "__main__":
    import multiprocessing
    import uvicorn

    try:
        port = int(os.getenv("PORT", 8000))
        workers = min(multiprocessing.cpu_count() + 1, 4)

        uvicorn.run(
            "app.main:app",
            host="0.0.0.0",
            port=port,
            reload=False,
            workers=workers,
            proxy_headers=True,
            forwarded_allow_ips="*",
        )
    except Exception as e:
        print(f"Failed to start server: {e}")
        exit(1)
