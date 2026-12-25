"""Core Redis cache client primitives for single-key operations."""
from __future__ import annotations

import json
import logging
import sys
from typing import Any, Optional

from app.core.memory import get_redis_client as _default_get_redis_client
from app.core.settings import settings

logger = logging.getLogger(__name__)


def _resolve_redis_client_getter() -> Any:
    pkg = sys.modules.get("app.core.cache")
    if pkg is not None and hasattr(pkg, "get_redis_client"):
        return getattr(pkg, "get_redis_client")
    return _default_get_redis_client


class BaseCacheClient:
    """Base Redis cache client providing single-key CRUD and TTL helpers."""

    def __init__(self) -> None:
        """Initialize cache client state and counters."""
        self.enabled = settings.cache_enabled
        self._hit_count = 0
        self._miss_count = 0
        self._error_count = 0

    async def _get_redis(self) -> Any:
        getter = _resolve_redis_client_getter()
        return await getter()

    async def get(self, key: str) -> Optional[Any]:
        """Get cached value by key.

        Args:
            key: Cache key.

        Returns:
            Cached value if exists and valid, None otherwise.
        """
        if not self.enabled:
            return None

        try:
            redis = await self._get_redis()
            value = await redis.get(key)

            if value:
                self._hit_count += 1
                logger.debug(f"Cache HIT: key={key}")
                try:
                    return json.loads(value)
                except json.JSONDecodeError:
                    logger.warning(f"Failed to decode JSON from cache key: {key}")
                    await redis.delete(key)
                    return None

            self._miss_count += 1
            logger.debug(f"Cache MISS: key={key}")
            return None
        except ConnectionError as e:
            self._error_count += 1
            logger.warning(f"Redis connection error in cache get: {e}")
            return None
        except Exception as e:
            self._error_count += 1
            logger.error(f"Unexpected error in cache get: {e}", exc_info=True)
            return None

    async def set(
        self,
        key: str,
        value: Any,
        ttl: Optional[int] = None,
    ) -> bool:
        """Set cached value with TTL.

        Args:
            key: Cache key.
            value: Value to cache (must be JSON-serializable).
            ttl: Time-to-live in seconds (uses default if None).

        Returns:
            True if successful, False otherwise.
        """
        if not self.enabled:
            return False

        ttl = ttl or settings.cache_default_ttl

        try:
            redis = await self._get_redis()
            serialized = json.dumps(value)
            await redis.setex(key, ttl, serialized)
            logger.debug(f"Cache SET: key={key}, ttl={ttl}s")
            return True
        except (TypeError, ValueError) as e:
            logger.error(f"Failed to serialize value for cache key {key}: {e}")
            return False
        except ConnectionError as e:
            self._error_count += 1
            logger.warning(f"Redis connection error in cache set: {e}")
            return False
        except Exception as e:
            self._error_count += 1
            logger.error(f"Unexpected error in cache set: {e}", exc_info=True)
            return False

    async def delete(self, key: str) -> bool:
        """Delete cached value by key.

        Args:
            key: Cache key to delete.

        Returns:
            True if key was deleted, False otherwise.
        """
        if not self.enabled:
            return False

        try:
            redis = await self._get_redis()
            deleted = await redis.delete(key)
            if deleted:
                logger.debug(f"Cache DELETE: key={key}")
            return deleted > 0
        except ConnectionError as e:
            self._error_count += 1
            logger.warning(f"Redis connection error in cache delete: {e}")
            return False
        except Exception as e:
            self._error_count += 1
            logger.error(f"Unexpected error in cache delete: {e}", exc_info=True)
            return False

    async def exists(self, key: str) -> bool:
        """Check if key exists in cache."""
        if not self.enabled:
            return False

        try:
            redis = await self._get_redis()
            return await redis.exists(key) > 0
        except Exception as e:
            logger.error(f"Error checking cache key existence: {e}")
            return False

    async def get_ttl(self, key: str) -> int:
        """Get remaining TTL for key (-1 if no expiry, -2 if missing)."""
        if not self.enabled:
            return -2

        try:
            redis = await self._get_redis()
            return await redis.ttl(key)
        except Exception as e:
            logger.error(f"Error getting cache key TTL: {e}")
            return -2
