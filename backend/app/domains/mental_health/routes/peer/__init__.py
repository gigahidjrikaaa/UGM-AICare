"""Peer-support routes: pairings, threads (1-on-1), and moderated circles.

Auth model:
- students: authenticated users; program actions require consent_peer_support
- peer supporters / counselors: portal access via require_counselor; scoped to
  their own pairings (supporter) or supervisions (supervisor)
"""

from __future__ import annotations

from fastapi import APIRouter

from .circles import (
    _circle_context,
    _circle_member_ids,
    _circle_or_404,
    _require_circle_access,
    get_circle_messages,
    join_circle,
    leave_circle,
    list_circles,
    router as circles_router,
    send_circle_message,
)
from .helpers import (
    _broadcast_peer_message,
    _load_pairing_or_404,
    _require_consent,
    _serialize_message,
    _serialize_pairing,
    _supporter_profile_for,
)
from .pairings import (
    _pairing_recipients,
    close_pairing,
    get_my_pairing,
    get_pairing_messages,
    get_peer_consent,
    request_peer_support,
    router as pairings_router,
    send_pairing_message,
    set_peer_consent,
)
from .schemas import (
    CircleOut,
    MessageIn,
    MessageOut,
    PairingOut,
    PairingRequest,
    PairingRequestResponse,
    PeerConsentResponse,
    SupporterOut,
)
from .supporters import (
    escalate_pairing,
    list_my_assignments,
    list_supervised_pairings,
    router as supporters_router,
)

router = APIRouter(prefix="/peer", tags=["Peer Support"])
router.include_router(pairings_router)
router.include_router(supporters_router)
router.include_router(circles_router)

__all__ = [
    "CircleOut",
    "MessageIn",
    "MessageOut",
    "PairingOut",
    "PairingRequest",
    "PairingRequestResponse",
    "PeerConsentResponse",
    "SupporterOut",
    "_broadcast_peer_message",
    "_circle_context",
    "_circle_member_ids",
    "_circle_or_404",
    "_load_pairing_or_404",
    "_pairing_recipients",
    "_require_circle_access",
    "_require_consent",
    "_serialize_message",
    "_serialize_pairing",
    "_supporter_profile_for",
    "close_pairing",
    "escalate_pairing",
    "get_circle_messages",
    "get_my_pairing",
    "get_pairing_messages",
    "get_peer_consent",
    "join_circle",
    "leave_circle",
    "list_circles",
    "list_my_assignments",
    "list_supervised_pairings",
    "request_peer_support",
    "router",
    "send_circle_message",
    "send_pairing_message",
    "set_peer_consent",
]
