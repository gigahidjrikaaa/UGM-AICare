"""Track 1 backend security hardening tests.

Covers:
- SecurityHeadersMiddleware (pure ASGI, SSE-safe)
- MetricsAuthMiddleware (Bearer / X-Internal-Api-Key, fail-closed in prod)
- Admin database viewer hardening (prod gate, blocked tables, redaction, quoting, error masking)
- main.py endpoint hardening (/cors-test, /health, /health/redis, /health/frontend, /openapi.json)
"""

from __future__ import annotations

import json
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
from starlette.applications import Starlette
from starlette.responses import PlainTextResponse, StreamingResponse
from starlette.routing import Route

from app.core.settings import settings
from app.middleware.security_headers import (
    MetricsAuthMiddleware,
    SecurityHeadersMiddleware,
)
from app.routes.admin import database as admin_db


# ============================================================================
# Helpers
# ============================================================================
def _make_header_app() -> Starlette:
    async def ok_endpoint(_request):
        return PlainTextResponse("ok")

    async def api_endpoint(_request):
        return PlainTextResponse("api-ok")

    async def sse_endpoint(_request):
        async def gen():
            yield b"data: hello\n\n"

        return StreamingResponse(
            gen(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache"},
        )

    async def custom_header_endpoint(_request):
        return PlainTextResponse(
            "custom",
            headers={"X-Frame-Options": "SAMEORIGIN"},
        )

    app = Starlette(
        routes=[
            Route("/ok", ok_endpoint),
            Route("/api/v1/items", api_endpoint),
            Route("/api/v1/stream", sse_endpoint),
            Route("/custom", custom_header_endpoint),
        ]
    )
    app.add_middleware(SecurityHeadersMiddleware)
    return app


def _make_metrics_app() -> Starlette:
    async def metrics(_request):
        return PlainTextResponse("# HELP test 1\n")

    async def other(_request):
        return PlainTextResponse("public")

    app = Starlette(
        routes=[
            Route("/metrics", metrics),
            Route("/metrics/fastapi", metrics),
            Route("/metrics-other", other),
            Route("/health", other),
        ]
    )
    app.add_middleware(MetricsAuthMiddleware)
    return app


# ============================================================================
# SecurityHeadersMiddleware
# ============================================================================
@pytest.mark.asyncio
async def test_security_headers_added_in_development(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("APP_ENV", "development")
    app = _make_header_app()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/ok")

    assert resp.status_code == 200
    assert resp.headers["x-content-type-options"] == "nosniff"
    assert resp.headers["x-frame-options"] == "DENY"
    assert resp.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert (
        resp.headers["permissions-policy"]
        == "camera=(), microphone=(), geolocation=(), payment=()"
    )
    assert resp.headers["cross-origin-resource-policy"] == "same-site"
    assert "strict-transport-security" not in resp.headers
    assert "cache-control" not in resp.headers


@pytest.mark.asyncio
@pytest.mark.parametrize("env_value", ["production", "prod"])
async def test_security_headers_adds_hsts_in_production(
    monkeypatch: pytest.MonkeyPatch,
    env_value: str,
) -> None:
    monkeypatch.setenv("APP_ENV", env_value)
    app = _make_header_app()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/ok")

    assert resp.status_code == 200
    assert (
        resp.headers["strict-transport-security"]
        == "max-age=63072000; includeSubDomains; preload"
    )


@pytest.mark.asyncio
async def test_security_headers_api_cache_control_and_sse_preserved(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("APP_ENV", "development")
    app = _make_header_app()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        api_resp = await client.get("/api/v1/items")
        sse_resp = await client.get("/api/v1/stream")
        custom_resp = await client.get("/custom")

    assert api_resp.headers["cache-control"] == "no-store"
    assert sse_resp.headers["cache-control"] == "no-cache"
    assert sse_resp.text == "data: hello\n\n"
    assert custom_resp.headers["x-frame-options"] == "SAMEORIGIN"


@pytest.mark.asyncio
async def test_security_headers_passthrough_non_http_scope() -> None:
    called = False

    async def inner(scope, receive, send):
        nonlocal called
        called = True
        assert scope["type"] == "websocket"

    mw = SecurityHeadersMiddleware(inner)
    await mw({"type": "websocket", "path": "/ws"}, AsyncMock(), AsyncMock())
    assert called is True


# ============================================================================
# MetricsAuthMiddleware
# ============================================================================
@pytest.mark.asyncio
async def test_metrics_auth_allows_unauthenticated_in_dev_without_token(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.delenv("METRICS_BEARER_TOKEN", raising=False)
    monkeypatch.delenv("INTERNAL_API_KEY", raising=False)
    monkeypatch.setattr(settings, "metrics_bearer_token", None)
    monkeypatch.setattr(settings, "internal_api_key", None)

    app = _make_metrics_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r1 = await client.get("/metrics")
        r2 = await client.get("/metrics/fastapi")

    assert r1.status_code == 200
    assert r2.status_code == 200


@pytest.mark.asyncio
async def test_metrics_auth_enforces_bearer_when_token_configured(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.delenv("METRICS_BEARER_TOKEN", raising=False)
    monkeypatch.delenv("INTERNAL_API_KEY", raising=False)
    monkeypatch.setattr(settings, "metrics_bearer_token", "super-metrics-secret")
    monkeypatch.setattr(settings, "internal_api_key", "super-internal-key")

    app = _make_metrics_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        missing = await client.get("/metrics")
        wrong = await client.get("/metrics/fastapi", headers={"Authorization": "Bearer wrong"})
        ok_bearer = await client.get(
            "/metrics", headers={"Authorization": "Bearer super-metrics-secret"}
        )
        ok_internal = await client.get(
            "/metrics/fastapi", headers={"X-Internal-Api-Key": "super-internal-key"}
        )
        wrong_internal = await client.get(
            "/metrics", headers={"X-Internal-Api-Key": "wrong-key"}
        )

    assert missing.status_code == 401
    assert missing.headers["www-authenticate"] == "Bearer"
    assert wrong.status_code == 401
    assert wrong.headers["www-authenticate"] == "Bearer"
    assert wrong_internal.status_code == 401
    assert ok_bearer.status_code == 200
    assert ok_internal.status_code == 200


@pytest.mark.asyncio
async def test_metrics_auth_fails_closed_503_in_prod_without_secrets(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("METRICS_BEARER_TOKEN", raising=False)
    monkeypatch.delenv("INTERNAL_API_KEY", raising=False)
    monkeypatch.setattr(settings, "metrics_bearer_token", None)
    monkeypatch.setattr(settings, "internal_api_key", None)

    app = _make_metrics_app()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r_metrics = await client.get("/metrics")
        r_fastapi = await client.get("/metrics/fastapi")
        r_health = await client.get("/health")
        r_prefix = await client.get("/metrics-other")

    assert r_metrics.status_code == 503
    assert r_metrics.json() == {"detail": "Metrics endpoint is not configured"}
    assert r_fastapi.status_code == 503
    assert r_health.status_code == 200
    assert r_prefix.status_code == 200


# ============================================================================
# backend/app/routes/admin/database.py
# ============================================================================
def test_redact_row_masks_sensitive_columns_and_preserves_none() -> None:
    row = {
        "id": 42,
        "display_name": "Budi",
        "password_hash": "bcrypt$abc",
        "user_email": "budi@ugm.ac.id",
        "phone_number": "08123456789",
        "api_key_id": "key-123",
        "encrypted_ssn": "enc-data",
        "client_ip_address": "10.0.0.1",
        "telegram_handle": "@budi",
        "nim": "21/123456/TK/12345",
        "message_body": "secret text",
        "session_notes": "clinical note",
        "call_transcript": "raw transcript",
        "refresh_token": "tok-xyz",
        "jwt_secret": "s3cr3t",
        "home_address": "Jl. Kaliurang",
        "body_content": "private journal",
        "null_email": None,
        "is_active": True,
    }
    redacted = admin_db._redact_row(row)

    assert redacted["id"] == 42
    assert redacted["display_name"] == "Budi"
    assert redacted["is_active"] is True
    assert redacted["null_email"] is None

    for key in (
        "password_hash",
        "user_email",
        "phone_number",
        "api_key_id",
        "encrypted_ssn",
        "client_ip_address",
        "telegram_handle",
        "nim",
        "message_body",
        "session_notes",
        "call_transcript",
        "refresh_token",
        "jwt_secret",
        "home_address",
        "body_content",
    ):
        assert redacted[key] == "[REDACTED]", f"{key} was not redacted"


@pytest.mark.asyncio
async def test_database_viewer_prod_gate_returns_403(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "app_env", "production")
    monkeypatch.setattr(settings, "enable_admin_database_viewer", False)

    with pytest.raises(HTTPException) as exc_info:
        await admin_db.get_table_data(
            table_name="public_items",
            page=1,
            limit=10,
            admin=SimpleNamespace(id=1),
            db=MagicMock(),
        )

    assert exc_info.value.status_code == 403
    assert "disabled in production" in exc_info.value.detail


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "blocked_table",
    ["conversations", "MESSAGES", "journal_entries", "alembic_version", "screening_profiles"],
)
async def test_database_viewer_blocks_sensitive_tables_even_in_dev(
    monkeypatch: pytest.MonkeyPatch,
    blocked_table: str,
) -> None:
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "enable_admin_database_viewer", True)

    with pytest.raises(HTTPException) as exc_info:
        await admin_db.get_table_data(
            table_name=blocked_table,
            page=1,
            limit=10,
            admin=SimpleNamespace(id=1),
            db=MagicMock(),
        )

    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_database_viewer_quotes_identifiers_and_redacts_rows(
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    monkeypatch.setattr(settings, "app_env", "development")

    class FakeConn:
        async def run_sync(self, fn):
            # Inspect calls in order via fake inspector monkeypatch below
            return fn(object())

    class FakeConnectCM:
        async def __aenter__(self):
            return FakeConn()

        async def __aexit__(self, *args):
            return False

    class FakeInspector:
        def get_table_names(self):
            return ["safe_table"]

        def get_columns(self, _name):
            return [
                {"name": "id", "type": "INTEGER", "nullable": False},
                {"name": "email", "type": "TEXT", "nullable": True},
                {"name": "label", "type": "TEXT", "nullable": True},
            ]

        def get_pk_constraint(self, _name):
            return {"constrained_columns": ["id"]}

    real_preparer = admin_db.async_engine.dialect.identifier_preparer
    fake_engine = SimpleNamespace(
        connect=lambda: FakeConnectCM(),
        dialect=SimpleNamespace(identifier_preparer=real_preparer),
    )

    monkeypatch.setattr(admin_db, "inspect", lambda _conn: FakeInspector())
    monkeypatch.setattr(admin_db, "async_engine", fake_engine)

    executed_sql: list[str] = []

    class FakeRow:
        def __init__(self, mapping):
            self._mapping = mapping

    class FakeResult:
        def __init__(self, scalar_val=None, rows=None):
            self._scalar_val = scalar_val
            self._rows = rows or []

        def scalar(self):
            return self._scalar_val

        def __iter__(self):
            return iter(self._rows)

    async def fake_execute(stmt, _params=None):
        sql = str(stmt)
        executed_sql.append(sql)
        if "COUNT(*)" in sql:
            return FakeResult(scalar_val=1)
        return FakeResult(rows=[FakeRow({"id": 1, "email": "a@ugm.ac.id", "label": "ok"})])

    db = MagicMock()
    db.execute = fake_execute

    with caplog.at_level("WARNING"):
        payload = await admin_db.get_table_data(
            table_name="safe_table",
            page=1,
            limit=10,
            admin=SimpleNamespace(id=99),
            db=db,
        )

    preparer = admin_db.async_engine.dialect.identifier_preparer
    assert preparer.quote("safe_table") in executed_sql[0]
    assert preparer.quote("id") in executed_sql[1]
    assert payload["data"] == [{"id": 1, "email": "[REDACTED]", "label": "ok"}]
    assert any("Admin database table read" in rec.getMessage() for rec in caplog.records)


@pytest.mark.asyncio
async def test_database_viewer_handlers_do_not_leak_raw_errors(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    secret_error = "psycopg2://admin:supersecret@db/prod connection refused"

    class BrokenConnectCM:
        async def __aenter__(self):
            raise RuntimeError(secret_error)

        async def __aexit__(self, *args):
            return False

    fake_engine = SimpleNamespace(
        connect=lambda: BrokenConnectCM(),
        dialect=admin_db.async_engine.dialect,
    )
    monkeypatch.setattr(admin_db, "async_engine", fake_engine)
    monkeypatch.setattr(settings, "app_env", "development")

    with pytest.raises(HTTPException) as exc_tables:
        await admin_db.list_tables(admin=SimpleNamespace(id=1))
    assert exc_tables.value.status_code == 500
    assert "supersecret" not in str(exc_tables.value.detail)

    with pytest.raises(HTTPException) as exc_schema:
        await admin_db.get_database_schema(admin=SimpleNamespace(id=1))
    assert exc_schema.value.status_code == 500
    assert "supersecret" not in str(exc_schema.value.detail)

    with pytest.raises(HTTPException) as exc_data:
        await admin_db.get_table_data(
            table_name="safe_table",
            page=1,
            limit=10,
            admin=SimpleNamespace(id=1),
            db=MagicMock(),
        )
    assert exc_data.value.status_code == 500
    assert "supersecret" not in str(exc_data.value.detail)


def test_database_viewer_limit_cap_is_100() -> None:
    import inspect as py_inspect

    sig = py_inspect.signature(admin_db.get_table_data)
    limit_default = sig.parameters["limit"].default
    assert any(getattr(meta, "le", None) == 100 for meta in limit_default.metadata)


# ============================================================================
# backend/app/main.py
# ============================================================================
@pytest.mark.asyncio
async def test_main_cors_test_404_in_production(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import main as main_module

    monkeypatch.setenv("APP_ENV", "production")
    with pytest.raises(HTTPException) as exc_info:
        await main_module.cors_test()
    assert exc_info.value.status_code == 404


@pytest.mark.asyncio
async def test_main_health_omits_allowed_origins_in_production(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import main as main_module

    monkeypatch.setenv("APP_ENV", "production")
    prod_health = await main_module.health_check()
    assert "allowed_origins" not in prod_health

    monkeypatch.setenv("APP_ENV", "development")
    dev_health = await main_module.health_check()
    assert "allowed_origins" in dev_health


@pytest.mark.asyncio
async def test_main_redis_health_sanitized(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import main as main_module

    async def healthy_redis():
        client = MagicMock()
        client.ping = AsyncMock(return_value=True)
        return client

    monkeypatch.setattr(main_module, "get_redis_client", healthy_redis)
    res_ok = await main_module.redis_health_check()
    assert res_ok == {"status": "healthy", "redis_status": "connected"}

    async def false_redis():
        client = MagicMock()
        client.ping = AsyncMock(return_value=False)
        return client

    monkeypatch.setattr(main_module, "get_redis_client", false_redis)
    res_down = await main_module.redis_health_check()
    assert res_down == {"status": "unhealthy", "redis_status": "unavailable"}

    async def broken_redis():
        raise RuntimeError("redis://:topsecret@internal-host:6379 refused")

    monkeypatch.setattr(main_module, "get_redis_client", broken_redis)
    res_err = await main_module.redis_health_check()
    assert res_err == {"status": "unhealthy", "redis_status": "unavailable"}
    assert "topsecret" not in json.dumps(res_err)


@pytest.mark.asyncio
async def test_main_frontend_health_sanitized(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import main as main_module

    monkeypatch.delenv("FRONTEND_URL", raising=False)
    res = await main_module.frontend_health_check()
    assert res == {"status": "unhealthy", "frontend_status": "unavailable"}


@pytest.mark.asyncio
async def test_main_openapi_error_hides_traceback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import main as main_module

    monkeypatch.setattr(main_module.app, "openapi_schema", None)

    def broken_openapi():
        raise RuntimeError("boom secret internal path")

    monkeypatch.setattr(main_module.app, "openapi", broken_openapi)
    resp = await main_module.custom_openapi()
    assert resp.status_code == 500
    body = json.loads(resp.body.decode("utf-8"))
    assert body == {"detail": "OpenAPI schema unavailable"}
    assert "traceback" not in body
    assert "boom" not in json.dumps(body)
