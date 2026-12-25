"""Redis assessment cache helpers for low-risk STA results."""
from __future__ import annotations

import hashlib
import json
import logging
import sys
from datetime import datetime
from types import ModuleType
from typing import Any, Mapping, Optional

from app.agents.sta.schemas import STAClassifyRequest, STAClassifyResponse

logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = 3600  # 1 hour
CACHE_KEY_PREFIX = "ugm-aicare:gemini:assessment"


def _pkg() -> ModuleType:
    """Resolve the ``gemini_classifier`` package dynamically for monkeypatching."""
    return sys.modules[__package__]


def _build_cache_key(payload: STAClassifyRequest) -> str:
    session_id = payload.session_id
    message_hash = hashlib.sha256(payload.text.encode()).hexdigest()[:16]
    return f"{CACHE_KEY_PREFIX}:{session_id}:{message_hash}"


async def get_cached_assessment(
    payload: STAClassifyRequest,
    context: Mapping[str, Any],
) -> Optional[STAClassifyResponse]:
    """Get cached assessment from Redis if available and valid."""
    _ = context
    pkg = _pkg()
    try:
        cache_key = _build_cache_key(payload)
        redis_client = await pkg.get_redis_client()
        cached_data = await redis_client.get(cache_key)

        if cached_data:
            cached_dict = json.loads(cached_data)
            cached_response = STAClassifyResponse(**cached_dict)

            logger.info(
                f"✅ Redis cache hit: {cache_key} "
                f"(risk_level={cached_response.risk_level}, cached={cached_dict.get('cached_at')})"
            )
            return cached_response

        logger.debug(f"❌ Redis cache miss: {cache_key}")
    except Exception as e:
        logger.error(f"Redis cache get failed: {e}", exc_info=True)

    return None


async def cache_assessment(
    payload: STAClassifyRequest,
    result: STAClassifyResponse,
    context: Mapping[str, Any],
) -> None:
    """Cache low-risk assessment (risk_level 0-1) in Redis with 1-hour TTL."""
    _ = context
    pkg = _pkg()
    try:
        if result.risk_level > 1:
            logger.debug(
                f"Skipping cache for high-risk assessment (risk_level={result.risk_level})"
            )
            return

        cache_key = _build_cache_key(payload)
        cache_data = result.model_dump()
        cache_data["cached_at"] = datetime.now().isoformat()
        cache_data["message_length"] = len(payload.text)

        redis_client = await pkg.get_redis_client()
        await redis_client.setex(
            cache_key,
            CACHE_TTL_SECONDS,
            json.dumps(cache_data),
        )

        logger.info(
            f"✅ Cached assessment: {cache_key} "
            f"(risk_level={result.risk_level}, TTL={CACHE_TTL_SECONDS}s)"
        )
    except Exception as e:
        logger.error(f"Failed to cache assessment: {e}", exc_info=True)
