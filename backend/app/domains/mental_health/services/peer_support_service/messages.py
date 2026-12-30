"""Peer and counseling thread messages, unread receipts, and crisis screening."""

from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timedelta, timezone
from typing import List, Literal, Optional, Sequence

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redaction import sanitize_text
from app.domains.mental_health.models import (
    Case,
    CaseSeverityEnum,
    CaseStatusEnum,
    CounselorThread,
    PeerMessage,
    PeerSupportPairing,
)
from app.models.user import User

logger = logging.getLogger(__name__)


async def list_messages(
    db: AsyncSession,
    *,
    thread_type: Literal["pairing", "circle"],
    thread_id: int,
    limit: int = 200,
) -> List[PeerMessage]:
    rows = (
        await db.execute(
            select(PeerMessage)
            .where(
                PeerMessage.thread_type == thread_type,
                PeerMessage.thread_id == thread_id,
            )
            .order_by(PeerMessage.created_at.asc(), PeerMessage.id.asc())
            .limit(limit)
        )
    ).scalars().all()
    return list(rows)


def _has_crisis_markers(text: str) -> bool:
    """Crisis-lexicon screen for peer-channel sends."""
    try:
        from app.agents.shared.crisis_lexicon import CRISIS_PATTERNS

        lowered = text.lower()
        return any(pattern.search(lowered) for pattern in CRISIS_PATTERNS)
    except Exception:
        logger.warning("crisis lexicon screen failed (fail-open to no-flag)", exc_info=True)
        return False


async def _escalate_thread_crisis(
    db: AsyncSession,
    *,
    thread_id: int,
    sender: User,
    message: PeerMessage,
) -> None:
    """Deliver-then-escalate: create a high-severity counselor case + alerts."""
    try:
        user_hash = hashlib.sha256(f"user_{sender.id}".encode()).hexdigest()[:16]

        existing = (
            await db.execute(
                select(Case)
                .where(Case.user_hash == user_hash)
                .where(
                    Case.status.in_(
                        (CaseStatusEnum.new, CaseStatusEnum.in_progress, CaseStatusEnum.waiting)
                    )
                )
                .limit(1)
            )
        ).scalar_one_or_none()
        if existing is not None:
            logger.warning(
                "Peer-thread crisis markers for user %s: active case %s already exists",
                sender.id,
                existing.id,
            )
            return

        pairing = (
            await db.execute(
                select(PeerSupportPairing).where(PeerSupportPairing.id == thread_id)
            )
        ).scalar_one_or_none()

        case = Case(
            status=CaseStatusEnum.new,
            severity=CaseSeverityEnum.high,
            routed_pool="counselor",
            user_hash=user_hash,
            session_id=message.thread_id and f"peer_pairing_{thread_id}",
            summary_redacted=sanitize_text(
                "Crisis language detected in peer-support chat. Immediate professional "
                "review required. Original message withheld from summary."
            ),
            sla_breach_at=datetime.now(timezone.utc) + timedelta(minutes=15),
        )
        db.add(case)
        await db.flush()

        from app.models.alerts import AlertSeverity
        from app.services.event_sse_bridge import create_user_risk_counselor_alert

        await create_user_risk_counselor_alert(
            user_id=sender.id,
            title="Crisis Language in Peer Support Chat",
            message=(
                "Crisis language was detected in a peer-support conversation. "
                "A high-severity case was created automatically — review immediately."
            ),
            severity=AlertSeverity.CRITICAL,
            detail={
                "pairing_id": thread_id,
                "supervisor_id": pairing.supervisor_id if pairing else None,
                "message_id": message.id,
                "detection_type": "peer_chat_crisis",
            },
        )
        logger.warning(
            "Peer-thread crisis escalated: user=%s pairing=%s case=%s",
            sender.id,
            thread_id,
            case.id,
        )
    except Exception:
        logger.error(
            "Peer-thread crisis escalation failed for user %s",
            sender.id,
            exc_info=True,
        )


async def create_message(
    db: AsyncSession,
    *,
    thread_type: Literal["pairing", "circle"],
    thread_id: int,
    sender: User,
    content: str,
) -> tuple[PeerMessage, bool]:
    """Persist a redacted message. Returns (message, crisis_flagged)."""
    content_redacted = sanitize_text(content.strip())
    message = PeerMessage(
        thread_type=thread_type,
        thread_id=thread_id,
        sender_id=sender.id,
        content_redacted=content_redacted,
    )
    db.add(message)

    crisis_flagged = False
    if thread_type == "pairing":
        pairing = (
            await db.execute(
                select(PeerSupportPairing).where(PeerSupportPairing.id == thread_id)
            )
        ).scalar_one_or_none()
        if pairing is not None:
            pairing.last_message_at = datetime.now(timezone.utc)
            db.add(pairing)
            crisis_flagged = _has_crisis_markers(content_redacted)

    await db.flush()

    if crisis_flagged:
        await _escalate_thread_crisis(db, thread_id=thread_id, sender=sender, message=message)

    logger.info(
        "Peer message persisted: thread=%s/%s sender=%s crisis=%s",
        thread_type,
        thread_id,
        sender.id,
        crisis_flagged,
    )
    return message, crisis_flagged


async def count_unread_messages(
    db: AsyncSession,
    *,
    thread_type: str,
    thread_id: int,
    reader_is_student: bool,
    student_id: int,
    after: Optional[datetime],
) -> int:
    query = select(func.count(PeerMessage.id)).where(
        PeerMessage.thread_type == thread_type,
        PeerMessage.thread_id == thread_id,
        (
            PeerMessage.sender_id != student_id
            if reader_is_student
            else PeerMessage.sender_id == student_id
        ),
    )
    if after is not None:
        query = query.where(PeerMessage.created_at > after)
    return int(await db.scalar(query) or 0)


async def count_unread_messages_batch(
    db: AsyncSession,
    *,
    thread_type: str,
    threads: Sequence[CounselorThread | PeerSupportPairing],
    reader_is_student: bool,
) -> dict[int, int]:
    """Count unread messages for many threads in batched GROUP BY queries."""
    if not threads:
        return {}

    counts: dict[int, int] = {}
    chunk_size = 200
    for idx in range(0, len(threads), chunk_size):
        chunk = threads[idx : idx + chunk_size]
        predicates = []
        for t in chunk:
            after = t.student_read_at if reader_is_student else t.staff_read_at
            clauses = [
                PeerMessage.thread_id == t.id,
                (
                    PeerMessage.sender_id != t.student_id
                    if reader_is_student
                    else PeerMessage.sender_id == t.student_id
                ),
            ]
            if after is not None:
                clauses.append(PeerMessage.created_at > after)
            predicates.append(and_(*clauses))

        rows = (
            await db.execute(
                select(PeerMessage.thread_id, func.count(PeerMessage.id))
                .where(
                    PeerMessage.thread_type == thread_type,
                    or_(*predicates),
                )
                .group_by(PeerMessage.thread_id)
            )
        ).all()
        for tid, cnt in rows:
            counts[int(tid)] = int(cnt or 0)

    return counts


async def mark_thread_read(
    db: AsyncSession,
    *,
    thread: PeerSupportPairing | CounselorThread,
    reader_is_student: bool,
) -> None:
    now = datetime.now(timezone.utc)
    if reader_is_student:
        thread.student_read_at = now
    else:
        thread.staff_read_at = now
    db.add(thread)
    await db.flush()
