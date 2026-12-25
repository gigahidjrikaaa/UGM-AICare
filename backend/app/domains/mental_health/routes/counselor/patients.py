"""Counselor patient trajectory, treatment plans, and progress endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import (
    Case,
    Conversation,
    Counselor as CounselorProfile,
)
from app.domains.mental_health.models.assessments import TriageAssessment
from app.domains.mental_health.models.interventions import InterventionPlanRecord
from app.models.user import User

from .helpers import (
    _get_counselor_conversation_scope,
    _resolve_user_ids_for_hash,
    require_counselor,
)

router = APIRouter()


@router.get("/patients/{user_hash}/trajectory")
async def get_patient_trajectory(
    user_hash: str,
    days: int = Query(90, ge=14, le=180, description="Trailing window in days"),
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Per-point wellbeing trajectory for an assigned patient."""
    import app.domains.mental_health.routes.counselor as _counselor_pkg
    from app.services.screening_trajectory_service import build_trajectory_series

    profile = await _counselor_pkg.get_counselor_profile(current_user, db)
    _, scoped_user_ids = await _get_counselor_conversation_scope(profile, db)
    matched = _resolve_user_ids_for_hash(user_hash, scoped_user_ids)
    if not matched:
        raise HTTPException(status_code=403, detail="Not authorized for this patient")

    return await build_trajectory_series(db, user_id=matched[0], days=days)


@router.get("/treatment-plans")
async def list_patient_treatment_plans(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """List all intervention plans for patients in the counselor's caseload."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        return {"items": []}

    counselor_id_str = str(profile.id)
    cases_result = (
        await db.execute(select(Case).where(Case.assigned_to == counselor_id_str))
    ).scalars().all()

    if not cases_result:
        return {"items": []}

    conversation_ids = {c.conversation_id for c in cases_result if getattr(c, "conversation_id", None)}
    session_ids = {c.session_id for c in cases_result if getattr(c, "session_id", None)}

    user_ids: set[int] = set()
    if conversation_ids or session_ids:
        conv_stmt = select(Conversation.user_id, Conversation.id, Conversation.session_id)
        filters = []
        if conversation_ids:
            filters.append(Conversation.id.in_(conversation_ids))
        if session_ids:
            filters.append(Conversation.session_id.in_(session_ids))
        conv_stmt = conv_stmt.where(or_(*filters))
        conv_rows = (await db.execute(conv_stmt)).all()
        for user_id, _, _ in conv_rows:
            user_ids.add(int(user_id))

    if not user_ids:
        return {"items": []}

    plans = (
        await db.execute(
            select(InterventionPlanRecord)
            .where(InterventionPlanRecord.user_id.in_(user_ids))
            .order_by(InterventionPlanRecord.created_at.desc())
        )
    ).scalars().all()

    users_by_id: dict[int, User] = {}
    if user_ids:
        user_rows = (await db.execute(select(User).where(User.id.in_(user_ids)))).scalars().all()
        users_by_id = {u.id: u for u in user_rows}

    items = []
    for plan in plans:
        user_obj = users_by_id.get(plan.user_id)
        plan_data = plan.plan_data or {}
        items.append(
            {
                "id": plan.id,
                "user_id": plan.user_id,
                "user_email": user_obj.email if user_obj else None,
                "plan_title": plan.plan_title,
                "risk_level": plan.risk_level,
                "status": plan.status,
                "is_active": plan.is_active,
                "total_steps": plan.total_steps,
                "completed_steps": plan.completed_steps,
                "plan_steps": plan_data.get("plan_steps", []),
                "resource_cards": plan_data.get("resource_cards", []),
                "created_at": plan.created_at.isoformat() if plan.created_at else None,
                "updated_at": plan.updated_at.isoformat() if plan.updated_at else None,
            }
        )

    return {"items": items}


@router.get("/progress")
async def get_patient_progress(
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(require_counselor),
):
    """Aggregate progress data for all patients in the counselor's caseload."""
    profile_query = select(CounselorProfile).where(CounselorProfile.user_id == current_user.id)
    profile = (await db.execute(profile_query)).scalar_one_or_none()
    if not profile:
        return {"items": []}

    counselor_id_str = str(profile.id)
    cases_result = (
        await db.execute(select(Case).where(Case.assigned_to == counselor_id_str))
    ).scalars().all()

    if not cases_result:
        return {"items": []}

    conversation_ids = {c.conversation_id for c in cases_result if getattr(c, "conversation_id", None)}
    session_ids = {c.session_id for c in cases_result if getattr(c, "session_id", None)}

    conv_user_map: dict[str, int] = {}
    session_user_map: dict[str, int] = {}
    if conversation_ids or session_ids:
        conv_stmt = select(Conversation.user_id, Conversation.id, Conversation.session_id)
        filters = []
        if conversation_ids:
            filters.append(Conversation.id.in_(conversation_ids))
        if session_ids:
            filters.append(Conversation.session_id.in_(session_ids))
        conv_stmt = conv_stmt.where(or_(*filters))
        conv_rows = (await db.execute(conv_stmt)).all()
        for user_id, conv_id, sess_id in conv_rows:
            conv_user_map[str(conv_id)] = int(user_id)
            if sess_id:
                session_user_map[str(sess_id)] = int(user_id)

    user_hash_cases: dict[str, list] = {}
    user_hash_to_user_id: dict[str, int | None] = {}
    for case in cases_result:
        uh = str(case.user_hash) if case.user_hash else "unknown"
        user_hash_cases.setdefault(uh, []).append(case)

        linked_user_id: int | None = None
        if case.conversation_id and str(case.conversation_id) in conv_user_map:
            linked_user_id = conv_user_map[str(case.conversation_id)]
        elif case.session_id and str(case.session_id) in session_user_map:
            linked_user_id = session_user_map[str(case.session_id)]
        if linked_user_id:
            user_hash_to_user_id[uh] = linked_user_id

    all_user_ids = {v for v in user_hash_to_user_id.values() if v}
    user_triages: dict[int, list] = {}
    if all_user_ids:
        triage_rows = (
            await db.execute(
                select(TriageAssessment)
                .where(TriageAssessment.user_id.in_(all_user_ids))
                .order_by(TriageAssessment.created_at.asc())
            )
        ).scalars().all()
        for t in triage_rows:
            user_triages.setdefault(int(t.user_id), []).append(t)

    user_plan_progress: dict[int, dict] = {}
    if all_user_ids:
        plan_rows = (
            await db.execute(
                select(InterventionPlanRecord).where(
                    InterventionPlanRecord.user_id.in_(all_user_ids),
                    InterventionPlanRecord.is_active == True,  # noqa: E712
                )
            )
        ).scalars().all()
        for p in plan_rows:
            uid = int(p.user_id)
            prog = user_plan_progress.setdefault(uid, {"total_steps": 0, "completed_steps": 0})
            prog["total_steps"] += p.total_steps
            prog["completed_steps"] += p.completed_steps

    users_by_id: dict[int, User] = {}
    if all_user_ids:
        user_rows = (
            await db.execute(select(User).where(User.id.in_(all_user_ids)))
        ).scalars().all()
        users_by_id = {u.id: u for u in user_rows}

    items = []
    for user_hash, user_cases in user_hash_cases.items():
        uid = user_hash_to_user_id.get(user_hash)
        user_obj = users_by_id.get(uid) if uid else None
        triages = user_triages.get(uid, []) if uid else []
        plan_prog = user_plan_progress.get(uid) if uid else None

        risk_scores = [t.risk_score for t in triages if t.risk_score is not None][-10:]

        trend = "stable"
        if len(risk_scores) >= 3:
            first_half = sum(risk_scores[: len(risk_scores) // 2]) / max(len(risk_scores) // 2, 1)
            second_half = sum(risk_scores[len(risk_scores) // 2 :]) / max(
                len(risk_scores) - len(risk_scores) // 2, 1
            )
            if second_half < first_half - 0.3:
                trend = "improving"
            elif second_half > first_half + 0.3:
                trend = "declining"

        active_cases = sum(
            1
            for c in user_cases
            if (c.status.value if hasattr(c.status, "value") else str(c.status))
            in ("new", "in_progress", "waiting")
        )

        goal_completion = 0
        if plan_prog and plan_prog["total_steps"] > 0:
            goal_completion = round((plan_prog["completed_steps"] / plan_prog["total_steps"]) * 100)

        last_assessment = triages[-1].created_at.isoformat() if triages else None

        items.append(
            {
                "user_hash": user_hash,
                "user_email": user_obj.email if user_obj else None,
                "total_cases": len(user_cases),
                "active_cases": active_cases,
                "risk_scores": risk_scores,
                "trend": trend,
                "goal_completion": goal_completion,
                "last_assessment": last_assessment,
            }
        )

    trend_order = {"declining": 0, "stable": 1, "improving": 2}
    items.sort(key=lambda x: (trend_order.get(x["trend"], 1), -x["active_cases"]))

    return {"items": items}
