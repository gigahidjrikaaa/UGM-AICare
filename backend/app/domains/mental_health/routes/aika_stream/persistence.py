"""Post-graph artifact emission and redacted conversation/memory persistence."""
from __future__ import annotations

import hashlib
import logging
import uuid
from datetime import datetime
from typing import Any, AsyncGenerator, Dict

from sqlalchemy import func, select, update
from sqlalchemy.exc import PendingRollbackError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redaction import sanitize_text
from app.domains.mental_health.models import Conversation
from app.domains.mental_health.models.cases import Case
from app.domains.mental_health.models.messages import Message, MessageRoleEnum
from app.domains.mental_health.schemas.chat import AikaRequest
from app.models import User
from app.services.ai_memory_facts_service import (
    remember_from_user_message as _default_remember_from_user_message,
)
from app.services.user_event_service import record_user_event as _default_record_user_event

from .events import pkg_attr, sse_event

logger = logging.getLogger(__name__)


async def yield_post_graph_artifacts(
    result: Dict[str, Any],
    db: AsyncSession,
) -> AsyncGenerator[str, None]:
    """Yield intervention_plan and appointment SSE events when present in state."""
    intervention_plan = result.get("tca_intervention_plan") or result.get("intervention_plan")
    if intervention_plan:
        yield sse_event({"type": "intervention_plan", "data": intervention_plan})

    appointment = result.get("cma_appointment")
    appointment_id = result.get("appointment_id")

    if appointment:
        yield sse_event({"type": "appointment", "data": appointment})
    elif appointment_id:
        try:
            from app.domains.mental_health.models.appointments import Appointment

            stmt = select(Appointment).where(Appointment.id == appointment_id)
            db_result = await db.execute(stmt)
            appt_record = db_result.scalar_one_or_none()

            if appt_record:
                await db.refresh(appt_record, ["counselor", "appointment_type"])
                appt_dict = {
                    "id": appt_record.id,
                    "student_id": appt_record.user_id,
                    "counselor_id": appt_record.counselor_id,
                    "appointment_datetime": appt_record.appointment_datetime.isoformat(),
                    "appointment_type_id": appt_record.appointment_type_id,
                    "status": appt_record.status,
                    "notes": appt_record.notes,
                    "counselor": (
                        {
                            "id": appt_record.counselor.id,
                            "full_name": appt_record.counselor.full_name,
                            "specialization": appt_record.counselor.specialization,
                            "languages": appt_record.counselor.languages,
                        }
                        if appt_record.counselor
                        else None
                    ),
                    "appointment_type": (
                        {
                            "id": appt_record.appointment_type.id,
                            "name": appt_record.appointment_type.name,
                            "description": appt_record.appointment_type.description,
                        }
                        if appt_record.appointment_type
                        else None
                    ),
                }
                yield sse_event({"type": "appointment", "data": appt_dict})
        except Exception as exc:
            logger.error(f"Failed to fetch appointment {appointment_id}: {exc}")


async def persist_memory_and_conversation(
    *,
    db: AsyncSession,
    current_user: User,
    request: AikaRequest,
    session_id: str,
    request_id: str | None,
    prompt_id: str,
    llm_stats: Any,
    final_response: str,
    tools_used: list[str],
    result: Dict[str, Any],
) -> None:
    """Persist consent-gated memory facts and redacted conversation/message rows."""
    remember_fn = pkg_attr("remember_from_user_message", _default_remember_from_user_message)
    record_event_fn = pkg_attr("record_user_event", _default_record_user_event)

    try:
        await remember_fn(db, current_user, request.message, source="conversation")
    except PendingRollbackError as tx_err:
        logger.warning(
            "Skipping memory write due to aborted transaction state; recovering session: %s",
            tx_err,
        )
        await db.rollback()
    except Exception as memory_err:
        logger.warning("Best-effort memory write failed (non-blocking): %s", memory_err)

    try:
        total_user_convs = (
            await db.execute(
                select(func.count())
                .select_from(Conversation)
                .where(Conversation.user_id == current_user.id)
            )
        ).scalar() or 0

        existing_ids_result = await db.execute(
            select(Conversation.conversation_id).where(
                Conversation.user_id == current_user.id,
                Conversation.session_id == session_id,
            )
        )
        existing_conv_ids: set[str] = {row[0] for row in existing_ids_result.all()}

        history: list[dict[str, str]] = request.conversation_history or []
        i = 0
        while i + 1 < len(history):
            user_item = history[i]
            asst_item = history[i + 1]
            if user_item.get("role") == "user" and asst_item.get("role") == "assistant":
                user_msg = user_item.get("content", "")
                asst_msg = asst_item.get("content", "")
                stable_id = hashlib.sha256(
                    f"{session_id}:{user_msg}:{asst_msg}".encode()
                ).hexdigest()[:32]
                if stable_id not in existing_conv_ids:
                    hist_user_redacted, _ = sanitize_text(user_msg)
                    hist_asst_redacted, _ = sanitize_text(asst_msg)
                    db.add(
                        Conversation(
                            user_id=current_user.id,
                            session_id=session_id,
                            conversation_id=stable_id,
                            message=hist_user_redacted,
                            response=hist_asst_redacted,
                            timestamp=datetime.now(),
                            llm_prompt_id=None,
                            llm_request_count=None,
                            llm_requests_by_model=None,
                        )
                    )
                    db.add(
                        Message(
                            session_id=session_id,
                            role=MessageRoleEnum.user,
                            content_redacted=hist_user_redacted,
                            tools_used=None,
                            trace_id=request_id,
                            ts=datetime.utcnow(),
                        )
                    )
                    db.add(
                        Message(
                            session_id=session_id,
                            role=MessageRoleEnum.assistant,
                            content_redacted=hist_asst_redacted,
                            tools_used=None,
                            trace_id=request_id,
                            ts=datetime.utcnow(),
                        )
                    )
            i += 2

        current_conv_id = str(uuid.uuid4())
        cur_user_redacted, _ = sanitize_text(request.message)
        cur_asst_redacted, _ = sanitize_text(final_response)
        conversation_entry = Conversation(
            user_id=current_user.id,
            session_id=session_id,
            conversation_id=current_conv_id,
            message=cur_user_redacted,
            response=cur_asst_redacted,
            timestamp=datetime.now(),
            llm_prompt_id=prompt_id,
            llm_request_count=llm_stats.total_requests,
            llm_requests_by_model=llm_stats.requests_by_model,
        )
        db.add(conversation_entry)

        db.add(
            Message(
                session_id=session_id,
                role=MessageRoleEnum.user,
                content_redacted=cur_user_redacted,
                tools_used=None,
                trace_id=request_id,
                ts=datetime.utcnow(),
            )
        )
        db.add(
            Message(
                session_id=session_id,
                role=MessageRoleEnum.assistant,
                content_redacted=cur_asst_redacted,
                tools_used=tools_used or None,
                trace_id=request_id,
                ts=datetime.utcnow(),
            )
        )

        if total_user_convs == 0:
            await record_event_fn(
                db,
                user_id=current_user.id,
                event_name="chat.first",
                session_id=session_id,
                request_id=request_id,
                ip_address=None,
                user_agent=None,
                metadata={
                    "source": "aika",
                    "preferred_model": request.preferred_model,
                },
            )

        await db.flush()
        cma_context = (result.get("cma_context") or {}) if isinstance(result, dict) else {}
        case_id_from_result = cma_context.get("case_id") or result.get("case_id")
        if case_id_from_result and conversation_entry.id:
            await db.execute(
                update(Case)
                .where(Case.id == case_id_from_result)
                .values(conversation_id=conversation_entry.id),
            )

        await db.commit()
        logger.debug(f"Saved conversation to database for user {current_user.id}")
    except Exception as save_error:
        logger.error(f"Failed to save conversation: {save_error}")
        try:
            await db.rollback()
        except Exception:
            pass
