"""Peer-support service: pairing lifecycle, circles, messages, safety."""

from __future__ import annotations

from .counselor_threads import (
    get_counselor_thread_for_student,
    get_or_create_counselor_thread,
    list_counselor_threads_for_counselor,
    list_counselor_threads_for_student,
    load_counselor_thread_for_user,
    select_counselor_for_thread,
)
from .messages import (
    _escalate_thread_crisis,
    _has_crisis_markers,
    count_unread_messages,
    count_unread_messages_batch,
    create_message,
    list_messages,
    mark_thread_read,
)
from .pairings import (
    CLOSE_REASON_ESCALATED,
    CLOSE_REASON_STUDENT,
    CLOSE_REASON_SUPPORTER,
    _profile_id_for,
    close_pairing,
    create_pairing,
    get_active_pairing_for_student,
    is_pairing_participant,
    list_pairings_for_supporter,
    load_pairing_for_user,
    select_supervisor_for_supporter,
    select_supporter_for_assignment,
)

__all__ = [
    "CLOSE_REASON_ESCALATED",
    "CLOSE_REASON_STUDENT",
    "CLOSE_REASON_SUPPORTER",
    "_escalate_thread_crisis",
    "_has_crisis_markers",
    "_profile_id_for",
    "close_pairing",
    "count_unread_messages",
    "count_unread_messages_batch",
    "create_message",
    "create_pairing",
    "get_active_pairing_for_student",
    "get_counselor_thread_for_student",
    "get_or_create_counselor_thread",
    "is_pairing_participant",
    "list_counselor_threads_for_counselor",
    "list_counselor_threads_for_student",
    "list_messages",
    "list_pairings_for_supporter",
    "load_counselor_thread_for_user",
    "load_pairing_for_user",
    "mark_thread_read",
    "select_counselor_for_thread",
    "select_supervisor_for_supporter",
    "select_supporter_for_assignment",
]
