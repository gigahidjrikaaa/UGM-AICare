"""HTTP middleware, Prometheus instrumentation, and CORS configuration."""
from __future__ import annotations

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from prometheus_client import make_asgi_app
from prometheus_fastapi_instrumentator import Instrumentator

from app.middleware.performance import PerformanceTrackingMiddleware
from app.middleware.request_context import RequestContextMiddleware
from app.middleware.security_headers import (
    MetricsAuthMiddleware,
    SecurityHeadersMiddleware,
)
from app.middleware.user_activity import UserActivityMiddleware
from app.startup import startup_log


def get_allowed_origins() -> list[str]:
    """Resolve CORS allowed origins from environment or development defaults."""
    origins_env = os.getenv("ALLOWED_ORIGINS")
    if origins_env:
        return [origin.strip() for origin in origins_env.split(",")]

    return [
        "http://localhost:4000",
        "http://127.0.0.1:4000",
        "http://localhost:22000",
        "http://127.0.0.1:22000",
        "http://localhost:22001",
        "http://127.0.0.1:22001",
        "http://frontend:4000",
        "http://backend:22001",
        "https://aicare.ina17.com",
        "https://api.aicare.ina17.com",
    ]


def configure_middleware(app: FastAPI) -> list[str]:
    """Register middleware stack and Prometheus endpoints in required order."""
    app.add_middleware(RequestContextMiddleware)
    app.add_middleware(UserActivityMiddleware)
    app.add_middleware(
        PerformanceTrackingMiddleware,
        exclude_paths=[
            "/docs",
            "/redoc",
            "/openapi.json",
            "/health",
            "/favicon.ico",
            "/metrics",
            "/metrics/fastapi",
        ],
    )

    Instrumentator().instrument(app).expose(app, endpoint="/metrics/fastapi")
    metrics_app = make_asgi_app()
    app.mount("/metrics", metrics_app)
    startup_log("Prometheus metrics enabled at /metrics and /metrics/fastapi")

    origins = get_allowed_origins()
    startup_log(f"CORS configured with origins: {origins}")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "X-Request-ID",
            "X-Requested-With",
            "Accept",
        ],
        expose_headers=[
            "X-Request-ID",
            "X-Response-Time",
            "Content-Length",
            "Content-Type",
        ],
    )

    app.add_middleware(MetricsAuthMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)
    return origins
