"""Scope-checked, rate-limited, audited counselor outbound email sender."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime as _dt, timedelta, timezone
from typing import Any, Dict

from sqlalchemy import func, select

from .db_templates import resolve_template_from_db
from .templates import DAILY_LIMIT_PER_COUNSELOR, build_branded_email, get_template

logger = logging.getLogger(__name__)


async def send_student_email(
    db,
    *,
    counselor_user,
    student_user_id: int,
    template_key: str,
    custom_message: str = "",
) -> Dict[str, Any]:
    """Scope-check, render, send, and audit a counselor -> student email.

    Raises ``PermissionError`` when the student is outside the counselor's
    caseload and ``RuntimeError`` when the daily cap is reached.
    Returns a result dict (delivered, student_email_opt_in, ...).
    """
    import app.domains.mental_health.services.counselor_email_service as _pkg
    from app.core.redaction import prelog_redact
    from app.domains.mental_health.models import (
        Counselor as CounselorProfile,
        CounselorEmailLog,
    )
    from app.domains.mental_health.services.counselor_scope import (
        get_counselor_conversation_scope as _scope_impl,
    )
    from app.domains.mental_health.services.peer_support_service import (
        get_or_create_counselor_thread as _get_or_create_thread,
    )
    from app.models.user import User

    get_counselor_conversation_scope = _scope_impl

    student = (
        await db.execute(select(User).where(User.id == student_user_id))
    ).scalar_one_or_none()
    if student is None:
        raise ValueError("Student not found")

    student_email = (student.email or "").strip()
    if not student_email:
        raise ValueError("Student does not have an email address on file")

    counselor_profile = (
        await db.execute(
            select(CounselorProfile).where(CounselorProfile.user_id == counselor_user.id)
        )
    ).scalar_one_or_none()
    if counselor_profile is None:
        raise PermissionError("Counselor profile not found")

    _, scoped_user_ids = await get_counselor_conversation_scope(db, counselor_profile)
    if student_user_id not in scoped_user_ids:
        raise PermissionError("Student is not in your caseload")

    day_ago = _dt.now(timezone.utc) - timedelta(hours=24)
    sent_today = int(
        await db.scalar(
            select(func.count(CounselorEmailLog.id)).where(
                CounselorEmailLog.counselor_user_id == counselor_user.id,
                CounselorEmailLog.created_at >= day_ago,
            )
        )
        or 0
    )
    if sent_today >= DAILY_LIMIT_PER_COUNSELOR:
        raise RuntimeError(
            f"Daily email limit reached ({DAILY_LIMIT_PER_COUNSELOR}/24h). Try again tomorrow."
        )

    thread = await _get_or_create_thread(
        db, student=student, counselor_profile_id=counselor_profile.id
    )
    reply_to = _pkg.reply_address_for_thread(thread.id)

    template = await resolve_template_from_db(db, template_key)
    if template is None:
        template = get_template(template_key)
    counselor_name = counselor_user.name or "Your counselor"
    student_name = student.name or "Student"
    rendered = build_branded_email(
        template,
        counselor_name=counselor_name,
        student_name=student_name,
        custom_message=custom_message,
    )

    delivered = await asyncio.to_thread(
        _pkg.send_email,
        recipient_email=student_email,
        subject=rendered["subject"],
        html_content=rendered["html"],
        reply_to=reply_to,
    )

    log = CounselorEmailLog(
        counselor_user_id=counselor_user.id,
        student_user_id=student.id,
        template_key=template.key,
        subject=rendered["subject"],
        message_redacted=prelog_redact(custom_message) if custom_message else None,
        status="sent" if delivered else "failed",
        error_reason=None if delivered else "SMTP delivery failed (see server logs)",
        student_email_opt_in=bool(student.allow_email_checkins),
    )
    db.add(log)
    await db.commit()

    logger.info(
        "Counselor email: counselor=%s student=%s template=%s delivered=%s",
        counselor_user.id,
        student.id,
        template.key,
        delivered,
    )

    return {
        "delivered": delivered,
        "template": template.key,
        "template_label": template.label_id,
        "subject": rendered["subject"],
        "student_email_opt_in": bool(student.allow_email_checkins),
        "sent_today": sent_today + 1,
        "daily_limit": DAILY_LIMIT_PER_COUNSELOR,
        "thread_id": thread.id,
    }
