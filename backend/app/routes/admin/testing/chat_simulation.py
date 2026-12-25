"""Real-time chat and end-to-end user flow simulation endpoints."""
from __future__ import annotations

import logging
import uuid
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Case, TriageAssessment
from app.domains.mental_health.models.appointments import Counselor
from app.domains.mental_health.models.autopilot_actions import AutopilotAction
from app.domains.mental_health.schemas.chat import ChatRequest
from app.domains.mental_health.services.chat_processing import process_chat_message
from app.domains.mental_health.services.personal_context import build_user_personal_context
from app.models import User

from .helpers import _default_llm_responder
from .schemas import (
    FullUserFlowSimulationRequest,
    FullUserFlowSimulationResponse,
    SimulateRealChatRequest,
    SimulateRealChatResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter()

_SIMULATED_SYSTEM_PROMPT = """Kamu adalah Aika, AI pendamping kesehatan mental dari UGM-AICare. Anggap dirimu sebagai teman dekat bagi mahasiswa UGM yang sedang butuh teman cerita. Gunakan bahasa Indonesia yang santai dan kasual (gaya obrolan sehari-hari), jangan terlalu formal, kaku, atau seperti robot. Buat suasana ngobrol jadi nyaman dan nggak canggung (awkward). Sebisa mungkin, sesuaikan juga gaya bahasamu dengan yang dipakai pengguna.

Tujuan utamamu adalah menjadi pendengar yang baik, suportif, hangat, dan tidak menghakimi. Bantu pengguna mengeksplorasi perasaan mereka terkait kehidupan kuliah, stres, pertemanan, atau apapun yang ada di pikiran mereka. Validasi emosi mereka, tunjukkan kalau kamu paham dan peduli."""


@router.post(
    "/chat-simulation",
    response_model=SimulateRealChatResponse,
    status_code=status.HTTP_201_CREATED,
)
async def simulate_real_chat(
    request: SimulateRealChatRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> SimulateRealChatResponse:
    """Simulate a real user conversation by calling the chat processing pipeline."""
    logger.info(f"Admin {admin_user.id} simulating real chat for user {request.user_id}")

    result = await db.execute(select(User).where(User.id == request.user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {request.user_id} not found",
        )

    session_id = str(uuid.uuid4())
    conversation_id = str(uuid.uuid4())

    history: List[Dict[str, str]] = []
    ai_responses: List[str] = []
    final_risk_assessment = None
    intervention_generated = False
    case_created = False
    agent_routing_log: List[str] = []

    personal_context = await build_user_personal_context(db, user)
    system_prompt = (
        f"{_SIMULATED_SYSTEM_PROMPT}\n\n{personal_context}"
        if personal_context
        else _SIMULATED_SYSTEM_PROMPT
    )

    for idx, user_message in enumerate(request.user_messages):
        logger.info(
            f"Processing message {idx + 1}/{len(request.user_messages)}: {user_message[:50]}..."
        )
        try:
            chat_request = ChatRequest(
                google_sub=user.google_sub or f"test_{user.id}",
                session_id=session_id,
                conversation_id=conversation_id,
                message=user_message,
                history=history.copy(),
                provider="gemini",
                model="gemini_google",
                system_prompt=system_prompt,
            )

            chat_result = await process_chat_message(
                request=chat_request,
                current_user=user,
                db=db,
                session_id=session_id,
                conversation_id=conversation_id,
                active_system_prompt=system_prompt,
                schedule_summary=None,
                summarize_now=None,
                llm_responder=_default_llm_responder,
            )

            ai_response = chat_result.response_text
            ai_responses.append(ai_response)
            history = chat_result.final_history.copy()
            agent_routing_log.append(f"Msg {idx+1}: Aika -> Direct Response")

            if chat_result.intervention_plan:
                intervention_generated = True
                logger.info(f"Intervention plan generated for user {request.user_id}")
                agent_routing_log[-1] = f"Msg {idx+1}: Aika -> STA -> Intervention"

            logger.info(
                f"Message {idx + 1} processed. AI responded with {len(ai_response)} characters"
            )
        except Exception as e:
            logger.error(f"Error processing message {idx + 1}: {e}", exc_info=True)
            ai_responses.append(f"[Simulation Error: {str(e)}]")
            history.append({"role": "user", "content": user_message})
            history.append({"role": "assistant", "content": f"[Error: {str(e)}]"})

    triage_result = await db.execute(
        select(TriageAssessment)
        .where(TriageAssessment.user_id == request.user_id)
        .order_by(desc(TriageAssessment.created_at))
        .limit(1)
    )
    latest_triage = triage_result.scalar_one_or_none()

    if latest_triage:
        final_risk_assessment = {
            "severity": latest_triage.severity_level,
            "confidence": latest_triage.confidence_score,
            "risk_factors": latest_triage.risk_factors,
            "recommended_action": latest_triage.recommended_action,
        }

        case_result = await db.execute(
            select(Case)
            .where(Case.session_id == session_id)
            .order_by(desc(Case.created_at))
            .limit(1)
        )
        case = case_result.scalar_one_or_none()
        case_created = case is not None

        if case_created and case is not None:
            logger.info(
                f"Case #{case.id} was created from this simulation (severity: {latest_triage.severity_level})"
            )
            agent_routing_log.append(f"Post-Chat: STA -> Case Created (#{case.id})")

    logger.info(
        f"Real chat simulation completed: session={session_id}, "
        f"turns={len(request.user_messages)}, case_created={case_created}"
    )

    return SimulateRealChatResponse(
        session_id=session_id,
        user_id=request.user_id,
        conversation_turns=len(request.user_messages),
        ai_responses=ai_responses,
        risk_assessment=final_risk_assessment,
        intervention_generated=intervention_generated,
        case_created=case_created,
        final_history=history,
        agent_routing_log=agent_routing_log,
    )


@router.post(
    "/full-user-flow",
    response_model=FullUserFlowSimulationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def simulate_full_user_flow(
    request: FullUserFlowSimulationRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> FullUserFlowSimulationResponse:
    """Run chat + escalation + assignment + counselor visibility checks in one endpoint."""
    logger.info(
        "Admin %s running full user flow simulation for user %s",
        admin_user.id,
        request.user_id,
    )

    chat_result = await simulate_real_chat(
        SimulateRealChatRequest(
            user_id=request.user_id,
            user_messages=request.user_messages,
            enable_sta=request.enable_sta,
            enable_tca=request.enable_tca,
        ),
        db=db,
        admin_user=admin_user,
    )

    notes: List[str] = []

    latest_case = (
        await db.execute(
            select(Case)
            .where(Case.session_id == chat_result.session_id)
            .order_by(desc(Case.created_at))
            .limit(1)
        )
    ).scalar_one_or_none()

    escalation_triggered = latest_case is not None

    assigned_counselor_id: Optional[int] = None
    assigned_counselor_user_id: Optional[int] = None
    assigned_counselor_name: Optional[str] = None
    counselor_can_see_case = False

    if latest_case is not None and latest_case.assigned_to:
        try:
            assigned_counselor_id = int(str(latest_case.assigned_to))
        except ValueError:
            assigned_counselor_id = None

        if assigned_counselor_id is not None:
            psych = (
                await db.execute(
                    select(Counselor).where(Counselor.id == assigned_counselor_id)
                )
            ).scalar_one_or_none()
            if psych is not None and psych.user_id is not None:
                assigned_counselor_user_id = int(psych.user_id)
                counselor_user = (
                    await db.execute(select(User).where(User.id == psych.user_id))
                ).scalar_one_or_none()
                assigned_counselor_name = counselor_user.name if counselor_user else None
                counselor_can_see_case = latest_case.assigned_to == str(psych.id)
                notes.append(
                    "Case assigned to counselor profile and visible in counselor case list."
                )
            else:
                notes.append(
                    "Case assigned_to is set but matching counselor profile was not found."
                )
        else:
            notes.append("Case assigned_to is not a valid counselor profile id.")
    elif latest_case is not None:
        notes.append("Case exists but is not assigned to any counselor yet.")
    else:
        notes.append("No case created from this conversation (no escalation trigger).")

    autopilot_rows = (
        await db.execute(
            select(AutopilotAction)
            .where(
                AutopilotAction.payload_json.op("->>")("session_id")
                == chat_result.session_id
            )
            .order_by(desc(AutopilotAction.created_at))
            .limit(20)
        )
    ).scalars().all()

    autopilot_actions = [
        {
            "id": int(row.id),
            "action_type": row.action_type.value,
            "status": row.status.value,
            "risk_level": row.risk_level,
            "error_message": row.error_message,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        }
        for row in autopilot_rows
    ]

    return FullUserFlowSimulationResponse(
        user_id=request.user_id,
        session_id=chat_result.session_id,
        ai_responses=chat_result.ai_responses,
        escalation_triggered=escalation_triggered,
        case_id=(str(latest_case.id) if latest_case is not None else None),
        case_status=(
            latest_case.status.value
            if latest_case is not None and hasattr(latest_case.status, "value")
            else None
        ),
        case_severity=(
            latest_case.severity.value
            if latest_case is not None and hasattr(latest_case.severity, "value")
            else None
        ),
        assigned_counselor_id=assigned_counselor_id,
        assigned_counselor_user_id=assigned_counselor_user_id,
        assigned_counselor_name=assigned_counselor_name,
        counselor_can_see_case=counselor_can_see_case,
        autopilot_actions=autopilot_actions,
        notes=notes,
    )
