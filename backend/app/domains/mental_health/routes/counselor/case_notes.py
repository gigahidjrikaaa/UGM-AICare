"""Counselor case notes and session notes endpoints."""

from __future__ import annotations

from uuid import UUID as PyUUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import (
    Case,
    CaseNote,
    Counselor as CounselorProfile,
)
from app.models.user import User

from .helpers import require_counselor
from .schemas import CounselorNoteCreate

router = APIRouter()


@router.get("/cases/{case_id}/notes")
async def list_my_case_notes(
    case_id: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """List all notes for a case assigned to the current counselor."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Counselor profile not found")

    case = (await db.execute(select(Case).where(Case.id == PyUUID(case_id)))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    if case.assigned_to != str(profile.id):
        raise HTTPException(status_code=403, detail="Not authorized for this case")

    notes = (
        await db.execute(
            select(CaseNote).where(CaseNote.case_id == case.id).order_by(CaseNote.created_at.desc())
        )
    ).scalars().all()

    return {
        "items": [
            {
                "id": n.id,
                "case_id": str(n.case_id),
                "note": n.note,
                "author_id": n.author_id,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notes
        ]
    }


@router.post("/cases/{case_id}/notes")
async def add_my_case_note(
    case_id: str,
    payload: CounselorNoteCreate,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Add a note to a case assigned to the current counselor."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Counselor profile not found")

    case = (await db.execute(select(Case).where(Case.id == PyUUID(case_id)))).scalar_one_or_none()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    if case.assigned_to != str(profile.id):
        raise HTTPException(status_code=403, detail="Not authorized for this case")

    note = CaseNote(case_id=case.id, note=payload.note, author_id=current_user.id)
    db.add(note)
    await db.commit()
    await db.refresh(note)

    return {
        "id": note.id,
        "case_id": str(note.case_id),
        "note": note.note,
        "author_id": note.author_id,
        "created_at": note.created_at.isoformat() if note.created_at else None,
    }


@router.get("/notes")
async def list_all_my_notes(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """List all notes across all cases assigned to the current counselor."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        return {"items": []}

    counselor_id_str = str(profile.id)
    case_rows = (
        await db.execute(select(Case.id, Case.user_hash).where(Case.assigned_to == counselor_id_str))
    ).all()
    if not case_rows:
        return {"items": []}

    case_ids = [row[0] for row in case_rows]
    case_user_hash_map = {str(row[0]): row[1] for row in case_rows}

    notes = (
        await db.execute(
            select(CaseNote)
            .where(CaseNote.case_id.in_(case_ids))
            .order_by(CaseNote.created_at.desc())
        )
    ).scalars().all()

    return {
        "items": [
            {
                "id": n.id,
                "case_id": str(n.case_id),
                "user_hash": case_user_hash_map.get(str(n.case_id), ""),
                "note": n.note,
                "author_id": n.author_id,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notes
        ]
    }
