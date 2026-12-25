"""Stateless HMAC reply-token addressing for two-way counselor email."""

from __future__ import annotations

import hashlib
import hmac as hmac_mod
import re
from typing import Optional


def reply_address_for_thread(thread_id: int) -> str:
    """Stateless per-thread reply address: reply+{id}.{sig}@{domain}.

    The signature is an HMAC of the thread id so forged addresses bounce at
    the webhook without a DB lookup."""
    from app.core.settings import settings

    key = settings.inbound_email_webhook_secret or settings.jwt_secret_key
    sig = hmac_mod.new(
        key.encode(), f"counseling:{thread_id}".encode(), hashlib.sha256
    ).hexdigest()[:16]
    domain = settings.inbound_email_reply_domain
    return f"reply+{thread_id}.{sig}@{domain}"


def verify_reply_address(address: str) -> Optional[int]:
    """Extract + verify the thread id from a reply address. None = forged/unknown."""
    from app.core.settings import settings

    match = re.match(r"reply\+(\d+)\.([0-9a-f]{16})@", (address or "").strip().lower())
    if not match:
        return None
    thread_id = int(match.group(1))
    sig = match.group(2)
    key = settings.inbound_email_webhook_secret or settings.jwt_secret_key
    expected = hmac_mod.new(
        key.encode(), f"counseling:{thread_id}".encode(), hashlib.sha256
    ).hexdigest()[:16]
    if not hmac_mod.compare_digest(sig, expected):
        return None
    return thread_id
