import logging
from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy import text, inspect
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

from app.core.settings import settings
from app.database import get_async_db, async_engine
from app.dependencies import get_admin_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/database", tags=["Admin Database Viewer"])

BLOCKED_TABLES: frozenset[str] = frozenset({
    "conversations",
    "messages",
    "journal_entries",
    "user_consent_ledger",
    "ai_memory_facts",
    "counselor_email_logs",
    "counselor_messages",
    "counselor_threads",
    "alembic_version",
    "checkpoints",
    "checkpoint_blobs",
    "checkpoint_writes",
    "screening_profiles",
    "conversation_risk_assessments",
})

SENSITIVE_COLUMN_SUBSTRINGS: tuple[str, ...] = (
    "password",
    "hash",
    "secret",
    "token",
    "api_key",
    "encrypted_",
    "email",
    "phone",
    "nim",
    "telegram",
    "address",
    "content",
    "message",
    "notes",
    "transcript",
    "ip_address",
)


def _redact_row(row: dict[str, Any]) -> dict[str, Any]:
    """Replace non-null values of sensitive columns with '[REDACTED]'."""
    redacted: dict[str, Any] = {}
    for key, value in row.items():
        key_lower = key.lower()
        if value is not None and any(sub in key_lower for sub in SENSITIVE_COLUMN_SUBSTRINGS):
            redacted[key] = "[REDACTED]"
        else:
            redacted[key] = value
    return redacted


class TableSchemaColumn(BaseModel):
    name: str
    type: str
    nullable: bool
    primary_key: bool


class TableSchema(BaseModel):
    table_name: str
    columns: List[TableSchemaColumn]


class TableRelationship(BaseModel):
    source_table: str
    source_column: str
    target_table: str
    target_column: str
    constraint_name: Optional[str] = None


class DatabaseSchemaResponse(BaseModel):
    tables: List[TableSchema]
    relationships: List[TableRelationship]


def _introspect_schema(sync_conn: Any) -> Dict[str, Any]:
    inspector = inspect(sync_conn)
    table_names = sorted(inspector.get_table_names())

    tables_payload: List[Dict[str, Any]] = []
    relationships_payload: List[Dict[str, Any]] = []

    for table_name in table_names:
        columns = inspector.get_columns(table_name)
        pk_constraint = inspector.get_pk_constraint(table_name)
        primary_keys = set(pk_constraint.get("constrained_columns", []) or [])

        tables_payload.append(
            {
                "table_name": table_name,
                "columns": [
                    {
                        "name": col["name"],
                        "type": str(col["type"]),
                        "nullable": bool(col.get("nullable", True)),
                        "primary_key": col["name"] in primary_keys,
                    }
                    for col in columns
                ],
            }
        )

        foreign_keys = inspector.get_foreign_keys(table_name)
        for fk in foreign_keys:
            constrained = list(fk.get("constrained_columns") or [])
            referred = list(fk.get("referred_columns") or [])
            referred_table = fk.get("referred_table")
            if not referred_table:
                continue

            pair_count = min(len(constrained), len(referred))
            for idx in range(pair_count):
                relationships_payload.append(
                    {
                        "source_table": table_name,
                        "source_column": str(constrained[idx]),
                        "target_table": str(referred_table),
                        "target_column": str(referred[idx]),
                        "constraint_name": (str(fk.get("name")) if fk.get("name") else None),
                    }
                )

    return {
        "tables": tables_payload,
        "relationships": relationships_payload,
    }

@router.get("/tables", response_model=List[str])
async def list_tables(
    admin: Any = Depends(get_admin_user)
):
    """List all tables in the database."""
    try:
        async with async_engine.connect() as conn:
            tables = await conn.run_sync(
                lambda sync_conn: inspect(sync_conn).get_table_names()
            )
        return tables
    except Exception:
        logger.exception("Failed to list database tables")
        raise HTTPException(status_code=500, detail="Failed to list database tables")


@router.get("/schema", response_model=DatabaseSchemaResponse)
async def get_database_schema(
    admin: Any = Depends(get_admin_user)
):
    """Return table schema and foreign-key relationships for ERD-like visualization."""
    del admin
    try:
        async with async_engine.connect() as conn:
            payload = await conn.run_sync(_introspect_schema)

        return DatabaseSchemaResponse(
            tables=[TableSchema(**item) for item in payload["tables"]],
            relationships=[TableRelationship(**item) for item in payload["relationships"]],
        )
    except Exception:
        logger.exception("Failed to retrieve database schema")
        raise HTTPException(status_code=500, detail="Failed to retrieve database schema")

@router.get("/tables/{table_name}")
async def get_table_data(
    table_name: str,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    admin: Any = Depends(get_admin_user),
    db: AsyncSession = Depends(get_async_db)
):
    """Get redacted data and schema for a specific non-sensitive table."""
    if settings.app_env.lower() in {"production", "prod"} and not settings.enable_admin_database_viewer:
        raise HTTPException(
            status_code=403,
            detail="Raw table inspection is disabled in production",
        )

    if table_name.lower() in BLOCKED_TABLES:
        raise HTTPException(
            status_code=403,
            detail="Raw inspection of sensitive clinical or credential tables is blocked",
        )

    try:
        # 1. Get Schema (Columns)
        async with async_engine.connect() as conn:
            # Verify table exists to prevent SQL injection via table name
            tables = await conn.run_sync(
                lambda sync_conn: inspect(sync_conn).get_table_names()
            )
            if table_name not in tables:
                raise HTTPException(status_code=404, detail=f"Table '{table_name}' not found")

            columns = await conn.run_sync(
                lambda sync_conn: inspect(sync_conn).get_columns(table_name)
            )
            
            # Get primary key
            pk_constraint = await conn.run_sync(
                lambda sync_conn: inspect(sync_conn).get_pk_constraint(table_name)
            )
            primary_keys = pk_constraint.get('constrained_columns', [])

        logger.warning(
            "Admin database table read",
            extra={
                "admin_id": getattr(admin, "id", None),
                "table_name": table_name,
                "page": page,
                "limit": limit,
            },
        )

        # 2. Get Data (Rows) using dialect-quoted identifiers
        preparer = async_engine.dialect.identifier_preparer
        quoted_table = preparer.quote(table_name)
        offset = (page - 1) * limit
        
        # Count total rows
        count_query = text(f"SELECT COUNT(*) FROM {quoted_table}")
        result_count = await db.execute(count_query)
        total_rows = result_count.scalar() or 0

        # Fetch paginated rows
        # Order by primary key if available, otherwise default
        order_clause = ""
        if primary_keys:
            quoted_pks = ", ".join(preparer.quote(pk) for pk in primary_keys)
            order_clause = f"ORDER BY {quoted_pks} DESC"
            
        data_query = text(f"SELECT * FROM {quoted_table} {order_clause} LIMIT :limit OFFSET :offset")
        result_data = await db.execute(data_query, {"limit": limit, "offset": offset})
        
        # Convert rows to dicts and redact sensitive columns
        rows = [_redact_row(dict(row._mapping)) for row in result_data]

        return {
            "table_name": table_name,
            "columns": [
                {
                    "name": col["name"],
                    "type": str(col["type"]),
                    "nullable": col.get("nullable", True),
                    "primary_key": col["name"] in primary_keys
                }
                for col in columns
            ],
            "data": rows,
            "pagination": {
                "page": page,
                "limit": limit,
                "total_rows": total_rows,
                "total_pages": (total_rows + limit - 1) // limit
            }
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Failed to retrieve table data")
        raise HTTPException(status_code=500, detail="Failed to retrieve table data")

