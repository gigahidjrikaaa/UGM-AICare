"""Synthetic conversation simulation with optional STA classification."""
from __future__ import annotations

import logging
import uuid
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.sta.service import SafetyTriageService
from app.core.redaction import sanitize_text
from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Conversation, Message, TriageAssessment
from app.domains.mental_health.models.messages import MessageRoleEnum
from app.models import User

from .schemas import SimulateConversationRequest, SimulateConversationResponse

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post(
    "/conversations",
    response_model=SimulateConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def simulate_conversation(
    request: SimulateConversationRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> SimulateConversationResponse:
    """Simulate a conversation for a user with auto-classification."""
    logger.info(f"Admin {admin_user.id} simulating conversation for user {request.user_id}")

    result = await db.execute(select(User).where(User.id == request.user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {request.user_id} not found",
        )

    session_id = str(uuid.uuid4())
    conversation_id = str(uuid.uuid4())

    conversations_created = 0
    for idx, user_message in enumerate(request.messages):
        ai_response = (
            f"Thank you for sharing that. I understand you're experiencing {user_message[:50]}... "
            "Let me help you with that."
        )
        redacted_message, _ = sanitize_text(user_message)
        redacted_response, _ = sanitize_text(ai_response)

        conversation = Conversation(
            user_id=request.user_id,
            session_id=session_id,
            conversation_id=conversation_id,
            message=redacted_message,
            response=redacted_response,
            timestamp=datetime.now() - timedelta(minutes=len(request.messages) - idx),
        )
        db.add(conversation)
        conversations_created += 1

    messages_created = 0
    for idx, user_message in enumerate(request.messages):
        user_redacted, _ = sanitize_text(user_message)
        user_msg = Message(
            id=uuid.uuid4(),
            session_id=session_id,
            role=MessageRoleEnum.user,
            content_redacted=user_redacted,
            ts=datetime.now() - timedelta(minutes=len(request.messages) - idx),
        )
        db.add(user_msg)
        messages_created += 1

        ai_response = (
            f"Thank you for sharing that. I understand you're experiencing {user_message[:50]}... "
            "Let me help you with that."
        )
        assistant_msg = Message(
            id=uuid.uuid4(),
            session_id=session_id,
            role=MessageRoleEnum.assistant,
            content_redacted=ai_response,
            ts=datetime.now() - timedelta(minutes=len(request.messages) - idx - 0.5),
        )
        db.add(assistant_msg)
        messages_created += 1

    await db.commit()

    classification = None
    case_created = None

    if request.auto_classify:
        try:
            from app.agents.sta.classifiers import SafetyTriageClassifier
            from app.agents.sta.schemas import STAClassifyRequest
            from app.domains.mental_health.services.agent_orchestrator import (
                AgentOrchestrator,
            )

            classifier = SafetyTriageClassifier()
            orchestrator = AgentOrchestrator(db)
            sta_service = SafetyTriageService(
                classifier=classifier,
                session=db,
                orchestrator=orchestrator,
            )

            full_conversation = "\n".join([f"User: {msg}" for msg in request.messages])
            sta_request = STAClassifyRequest(
                session_id=session_id,
                text=full_conversation,
                meta={"user_id": request.user_id, "conversation_id": conversation_id},
            )
            sta_response = await sta_service.classify(payload=sta_request)

            triage_result = await db.execute(
                select(TriageAssessment)
                .where(TriageAssessment.user_id == request.user_id)
                .order_by(desc(TriageAssessment.created_at))
                .limit(1)
            )
            triage_assessment = triage_result.scalar_one_or_none()

            if triage_assessment:
                classification = {
                    "severity": triage_assessment.severity_level,
                    "confidence": triage_assessment.confidence_score,
                    "risk_factors": triage_assessment.risk_factors or [],
                    "recommended_action": triage_assessment.recommended_action,
                    "risk_level": sta_response.risk_level,
                    "intent": sta_response.intent,
                    "next_step": sta_response.next_step,
                }
                case_created = triage_assessment.severity_level in ["high", "critical"]
                logger.info(
                    f"STA classification: {classification['severity']} "
                    f"(confidence: {classification['confidence']})"
                )
            else:
                classification = {"error": "Classification completed but assessment not found"}
                case_created = False
        except Exception as e:
            logger.error(f"STA classification failed: {e}", exc_info=True)
            classification = {"error": str(e)}

    logger.info(
        f"Conversation simulated: session={session_id}, "
        f"conversations={conversations_created}, messages={messages_created}"
    )

    return SimulateConversationResponse(
        conversation_id=conversation_id,
        session_id=session_id,
        user_id=request.user_id,
        messages_created=messages_created,
        conversations_created=conversations_created,
        classification=classification,
        case_created=case_created,
    )
