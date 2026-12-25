"""Shared auth guards, scoping, and pure helpers for counselor routes."""

from __future__ import annotations

import re
from typing import Any, Dict, Optional

from fastapi import Depends, HTTPException
from sqlalchemy import and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_active_user
from app.domains.blockchain.attestation.chain_registry import get_attestation_chain_config
from app.domains.blockchain.nft.chain_registry import get_chain_config
from app.domains.mental_health.models import Counselor as CounselorProfile
from app.models.alerts import Alert
from app.models.user import User
from app.routes.admin.utils import hash_user_id
from app.schemas.admin import ConversationDetailResponse


def _counselor_audience_filter(user_id: int):
    return and_(
        Alert.context_data["audience"].astext == "counselor",
        or_(
            Alert.context_data["recipient_user_ids"].is_(None),
            Alert.context_data["recipient_user_ids"].contains([user_id]),
        ),
    )


def _to_int(value: Any) -> Optional[int]:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str):
        stripped = value.strip()
        if not stripped:
            return None
        try:
            return int(stripped)
        except ValueError:
            return None
    return None


def _to_str(value: Any) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _build_explorer_url(chain_id: Optional[int], tx_hash: Optional[str]) -> Optional[str]:
    if chain_id is None or not tx_hash:
        return None

    nft_cfg = get_chain_config(int(chain_id))
    if nft_cfg is not None:
        return nft_cfg.explorer_tx_url(tx_hash)

    att_cfg = get_attestation_chain_config(int(chain_id))
    if att_cfg is not None:
        return att_cfg.explorer_tx_url(tx_hash)

    return None


async def require_counselor(current_user: User = Depends(get_current_active_user)) -> User:
    """Ensure the current user has counselor-portal access.

    peer_supporter is included: supporters see the same portal, scoped
    server-side to their own caseload (their Counselor row + assignments).
    """
    if current_user.role not in {"counselor", "admin", "peer_supporter"}:
        raise HTTPException(status_code=403, detail="Counselor access required")
    return current_user


async def get_counselor_profile(user: User, db: AsyncSession) -> CounselorProfile:
    """Fetch the counselor profile associated with the given user."""
    from app.domains.mental_health.services.counselor_scope import (
        get_counselor_profile_for_user,
    )

    profile = await get_counselor_profile_for_user(db, user.id)
    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="Counselor profile not found. Please contact an admin to create your profile.",
        )
    return profile


async def _get_counselor_conversation_scope(
    profile: CounselorProfile,
    db: AsyncSession,
) -> tuple[set[str], set[int]]:
    """Return accessible session IDs and user IDs for counselor-assigned cases."""
    from app.domains.mental_health.services.counselor_scope import (
        get_counselor_conversation_scope as _service_scope,
    )

    return await _service_scope(db, profile)


def _resolve_user_ids_for_hash(
    user_id_hash: Optional[str],
    candidate_user_ids: set[int],
) -> Optional[list[int]]:
    """Resolve privacy-preserving user hash into scoped user IDs."""
    if not user_id_hash:
        return None

    normalized_hash = user_id_hash.strip()
    if not normalized_hash:
        return None

    matched_ids = [uid for uid in sorted(candidate_user_ids) if hash_user_id(uid) == normalized_hash]
    return matched_ids


_POSITIVE_WORDS = {
    "good",
    "great",
    "happy",
    "calm",
    "relief",
    "thanks",
    "helpful",
    "better",
    "improve",
    "manage",
}
_NEGATIVE_WORDS = {
    "bad",
    "sad",
    "anxious",
    "anxiety",
    "panic",
    "stress",
    "stressed",
    "overwhelmed",
    "angry",
    "depress",
    "hopeless",
}


def _build_session_details_and_analysis(
    conversations: list[Any],
) -> tuple[list[ConversationDetailResponse], Dict[str, Any]]:
    details: list[ConversationDetailResponse] = []
    for conversation in conversations:
        sentiment_score = None
        try:
            text = f"{conversation.message or ''} {conversation.response or ''}".lower()
            tokens = re.findall(r"[a-zà-öø-ÿ\-']+", text)
            positive_count = sum(1 for token in tokens if token in _POSITIVE_WORDS)
            negative_count = sum(1 for token in tokens if token in _NEGATIVE_WORDS)
            total_count = positive_count + negative_count
            sentiment_score = (positive_count - negative_count) / total_count if total_count else None
        except Exception:
            sentiment_score = None

        details.append(
            ConversationDetailResponse(
                id=int(conversation.id),
                user_id_hash=hash_user_id(int(conversation.user_id)),
                session_id=str(conversation.session_id),
                conversation_id=str(conversation.conversation_id),
                message=conversation.message or "",
                response=conversation.response or "",
                timestamp=conversation.timestamp,
                sentiment_score=sentiment_score,
            )
        )

    total_user_chars = sum(len(conversation.message or "") for conversation in conversations)
    total_ai_chars = sum(len(conversation.response or "") for conversation in conversations)
    message_count = len(conversations)

    avg_user_len = total_user_chars / message_count if message_count else 0.0
    avg_ai_len = total_ai_chars / message_count if message_count else 0.0

    all_text = " ".join(
        (conversation.message or "") + " " + (conversation.response or "")
        for conversation in conversations
    )
    tokenized_words = re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ\-']{4,}", all_text.lower())
    token_frequency: Dict[str, int] = {}
    for token in tokenized_words:
        token_frequency[token] = token_frequency.get(token, 0) + 1

    analysis = {
        "message_pairs": message_count,
        "total_user_chars": total_user_chars,
        "total_ai_chars": total_ai_chars,
        "avg_user_message_length": round(avg_user_len, 2),
        "avg_ai_message_length": round(avg_ai_len, 2),
        "top_keywords": sorted(token_frequency.items(), key=lambda item: item[1], reverse=True)[:10],
    }
    return details, analysis
