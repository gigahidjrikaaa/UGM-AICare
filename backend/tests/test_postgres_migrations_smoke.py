"""Smoke test for PostgreSQL Alembic migrations.

Verifies that ``alembic upgrade head`` reaches the expected revision and that
core tables exist and are queryable under PostgreSQL. Skips cleanly when run
against non-PostgreSQL databases such as the default SQLite test suite.
"""
from __future__ import annotations

import os

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

DATABASE_URL = os.getenv("DATABASE_URL", "")
EXPECTED_HEAD_REVISION = "add_email_templates"
CORE_TABLES = (
    "users",
    "conversations",
    "messages",
    "cases",
    "user_consent_ledger",
    "user_screening_profiles",
    "proactive_messages",
    "email_templates",
)


@pytest.mark.asyncio
@pytest.mark.skipif(
    not DATABASE_URL.startswith("postgres"),
    reason="PostgreSQL migration smoke test requires a postgres DATABASE_URL",
)
async def test_postgres_migrations_head_and_core_tables() -> None:
    """Confirm Alembic head revision and queryability of core schema tables."""
    engine = create_async_engine(DATABASE_URL, future=True)
    try:
        async with engine.connect() as conn:
            version_result = await conn.execute(
                text("SELECT version_num FROM alembic_version")
            )
            revisions = [row[0] for row in version_result.fetchall()]
            assert revisions == [EXPECTED_HEAD_REVISION], (
                f"Expected alembic_version [{EXPECTED_HEAD_REVISION!r}], got {revisions!r}"
            )

            for table_name in CORE_TABLES:
                count_result = await conn.execute(
                    text(f"SELECT COUNT(*) FROM {table_name}")
                )
                count = count_result.scalar_one()
                assert isinstance(count, int) and count >= 0
    finally:
        await engine.dispose()
