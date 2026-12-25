"""Pure ASGI security middlewares (SSE-safe).

Uses raw ASGI rather than Starlette's ``BaseHTTPMiddleware`` so streaming
responses (such as Server-Sent Events) are never buffered.
"""

from __future__ import annotations

import hmac
import json
import os
from typing import Optional

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.settings import settings

_PRODUCTION_ENVS = frozenset({"production", "prod"})

_BASE_SECURITY_HEADERS: tuple[tuple[bytes, bytes], ...] = (
    (b"X-Content-Type-Options", b"nosniff"),
    (b"X-Frame-Options", b"DENY"),
    (b"Referrer-Policy", b"strict-origin-when-cross-origin"),
    (b"Permissions-Policy", b"camera=(), microphone=(), geolocation=(), payment=()"),
    (b"Cross-Origin-Resource-Policy", b"same-site"),
)

_HSTS_HEADER: tuple[bytes, bytes] = (
    b"Strict-Transport-Security",
    b"max-age=63072000; includeSubDomains; preload",
)


def _get_app_env() -> str:
    """Resolve APP_ENV dynamically so tests can monkeypatch env or settings."""
    env_val = os.getenv("APP_ENV")
    if env_val is not None:
        return env_val.strip().lower()
    return (settings.app_env or "development").strip().lower()


def _get_secret(attr: str, env_name: str) -> Optional[str]:
    """Resolve a secret dynamically from env (if set) or settings."""
    env_val = os.getenv(env_name)
    raw = env_val if env_val is not None else getattr(settings, attr, None)
    if isinstance(raw, str):
        stripped = raw.strip()
        return stripped or None
    return None


def _is_metrics_path(path: str) -> bool:
    return path == "/metrics" or path.startswith("/metrics/")


async def _send_json_response(
    send: Send,
    status_code: int,
    payload: dict[str, str],
    extra_headers: Optional[list[tuple[bytes, bytes]]] = None,
) -> None:
    body = json.dumps(payload).encode("utf-8")
    headers: list[tuple[bytes, bytes]] = [
        (b"content-type", b"application/json"),
        (b"content-length", str(len(body)).encode("ascii")),
    ]
    if extra_headers:
        headers.extend(extra_headers)
    await send(
        {
            "type": "http.response.start",
            "status": status_code,
            "headers": headers,
        }
    )
    await send(
        {
            "type": "http.response.body",
            "body": body,
            "more_body": False,
        }
    )


class SecurityHeadersMiddleware:
    """Attach defensive HTTP security headers without buffering responses."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path: str = scope.get("path", "")

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                existing_names = {name.lower() for name, _ in headers}

                for name, value in _BASE_SECURITY_HEADERS:
                    if name.lower() not in existing_names:
                        headers.append((name, value))
                        existing_names.add(name.lower())

                if _get_app_env() in _PRODUCTION_ENVS:
                    hsts_name, hsts_value = _HSTS_HEADER
                    if hsts_name.lower() not in existing_names:
                        headers.append((hsts_name, hsts_value))
                        existing_names.add(hsts_name.lower())

                if path.startswith("/api/") and b"cache-control" not in existing_names:
                    headers.append((b"Cache-Control", b"no-store"))

                message = {**message, "headers": headers}

            await send(message)

        await self.app(scope, receive, send_with_headers)


class MetricsAuthMiddleware:
    """Guard ``/metrics`` and ``/metrics/...`` with Bearer or internal key auth.

    Auth is enforced when ``APP_ENV`` is production/prod OR when
    ``METRICS_BEARER_TOKEN`` is configured (non-empty). Fails closed in
    production when neither ``METRICS_BEARER_TOKEN`` nor ``INTERNAL_API_KEY``
    is configured.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path: str = scope.get("path", "")
        if not _is_metrics_path(path):
            await self.app(scope, receive, send)
            return

        is_production = _get_app_env() in _PRODUCTION_ENVS
        metrics_token = _get_secret("metrics_bearer_token", "METRICS_BEARER_TOKEN")
        internal_key = _get_secret("internal_api_key", "INTERNAL_API_KEY")

        if not is_production and metrics_token is None:
            await self.app(scope, receive, send)
            return

        if is_production and metrics_token is None and internal_key is None:
            await _send_json_response(
                send,
                status_code=503,
                payload={"detail": "Metrics endpoint is not configured"},
            )
            return

        headers = {
            name.lower(): value.decode("latin-1")
            for name, value in scope.get("headers", [])
        }

        authorized = False

        if metrics_token is not None:
            auth_header = headers.get(b"authorization", "")
            parts = auth_header.split(None, 1)
            if len(parts) == 2 and parts[0].lower() == "bearer":
                candidate = parts[1].strip()
                if hmac.compare_digest(
                    candidate.encode("utf-8"),
                    metrics_token.encode("utf-8"),
                ):
                    authorized = True

        if not authorized and internal_key is not None:
            api_key_header = headers.get(b"x-internal-api-key", "").strip()
            if api_key_header and hmac.compare_digest(
                api_key_header.encode("utf-8"),
                internal_key.encode("utf-8"),
            ):
                authorized = True

        if not authorized:
            await _send_json_response(
                send,
                status_code=401,
                payload={"detail": "Unauthorized"},
                extra_headers=[(b"WWW-Authenticate", b"Bearer")],
            )
            return

        await self.app(scope, receive, send)
