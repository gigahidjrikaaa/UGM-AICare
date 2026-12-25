"""Helper functions for admin case management routes."""
from __future__ import annotations

from datetime import datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import Case, CaseNote
from app.schemas.admin.cases import CaseNoteItem


def _calculate_sla_status(sla_breach_at: datetime | None) -> tuple[bool, int | None, str]:
    """Calculate SLA breach status and minutes until breach.

    Returns:
        (is_breached, minutes_until_breach, sla_status)
    """
    if not sla_breach_at:
        return False, None, "safe"

    now = datetime.utcnow()
    is_breached = now >= sla_breach_at

    if is_breached:
        return True, None, "breached"

    delta = sla_breach_at - now
    minutes_until = int(delta.total_seconds() / 60)

    if minutes_until <= 15:
        sla_status = "critical"
    elif minutes_until <= 60:
        sla_status = "warning"
    else:
        sla_status = "safe"

    return False, minutes_until, sla_status


def _to_note_item(row: CaseNote) -> CaseNoteItem:
    return CaseNoteItem(
        id=row.id,
        case_id=str(row.case_id),
        created_at=row.created_at,
        author_id=row.author_id,
        note=row.note,
    )


async def _get_case_or_404(db: AsyncSession, case_id: str) -> Case:
    try:
        uid = UUID(case_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid case_id",
        ) from exc

    result = await db.execute(select(Case).where(Case.id == uid))
    case = result.scalar_one_or_none()
    if case is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found")
    return case
