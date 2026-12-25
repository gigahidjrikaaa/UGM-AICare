"""Cache service pattern operations, statistics, and user invalidation."""
from __future__ import annotations

import logging
import sys
from typing import Optional

from app.core.cache.client import BaseCacheClient

logger = logging.getLogger(__name__)


class CacheService(BaseCacheClient):
    """Redis-based caching service with TTL, pattern invalidation, and stats.

    Key Patterns:
        cache:{prefix}:{identifier}
        Example: cache:user_summary:123
    """

    async def delete_pattern(self, pattern: str) -> int:
        """Delete all keys matching pattern.

        Args:
            pattern: Redis key pattern (e.g., "cache:user:123:*").

        Returns:
            Number of keys deleted.
        """
        if not self.enabled:
            return 0

        try:
            redis = await self._get_redis()
            keys = await redis.keys(pattern)

            if keys:
                deleted = await redis.delete(*keys)
                logger.info(f"Cache invalidated: pattern={pattern}, keys_deleted={deleted}")
                return deleted

            return 0
        except ConnectionError as e:
            self._error_count += 1
            logger.warning(f"Redis connection error in cache delete_pattern: {e}")
            return 0
        except Exception as e:
            self._error_count += 1
            logger.error(f"Unexpected error in cache delete_pattern: {e}", exc_info=True)
            return 0

    async def clear_all(self) -> int:
        """Clear all cache keys (use with caution!)."""
        if not self.enabled:
            return 0

        try:
            redis = await self._get_redis()
            keys = await redis.keys("cache:*")

            if keys:
                deleted = await redis.delete(*keys)
                logger.warning(f"Cache cleared: total_keys_deleted={deleted}")
                return deleted

            return 0
        except Exception as e:
            logger.error(f"Error clearing cache: {e}", exc_info=True)
            return 0

    async def count_keys(self, pattern: str = "cache:*") -> int:
        """Count cache keys matching pattern."""
        if not self.enabled:
            return 0

        try:
            redis = await self._get_redis()
            keys = await redis.keys(pattern)
            return len(keys)
        except Exception as e:
            logger.error(f"Error counting cache keys: {e}")
            return 0

    async def get_stats(self) -> dict:
        """Get cache statistics."""
        total_requests = self._hit_count + self._miss_count
        hit_rate = self._hit_count / total_requests if total_requests > 0 else 0.0

        return {
            "enabled": self.enabled,
            "total_requests": total_requests,
            "hits": self._hit_count,
            "misses": self._miss_count,
            "hit_rate": round(hit_rate * 100, 2),
            "errors": self._error_count,
            "total_keys": await self.count_keys(),
        }

    def reset_stats(self) -> None:
        """Reset statistics counters."""
        self._hit_count = 0
        self._miss_count = 0
        self._error_count = 0
        logger.info("Cache statistics reset")


_cache_service: Optional[CacheService] = None


def get_cache_service() -> CacheService:
    """Get global cache service instance."""
    global _cache_service
    if _cache_service is None:
        _cache_service = CacheService()
    return _cache_service


def _resolve_cache_service() -> CacheService:
    pkg = sys.modules.get("app.core.cache")
    if pkg is not None and hasattr(pkg, "get_cache_service"):
        return pkg.get_cache_service()
    return get_cache_service()


async def invalidate_user_cache(user_id: int) -> int:
    """Invalidate all cached data for a user."""
    cache = _resolve_cache_service()
    patterns = [
        f"cache:user_summary:{user_id}*",
        f"cache:user_profile:{user_id}*",
        f"cache:journals:{user_id}*",
        f"cache:conversation_summaries:{user_id}*",
    ]

    total_deleted = 0
    for pattern in patterns:
        deleted = await cache.delete_pattern(pattern)
        total_deleted += deleted

    logger.info(f"Invalidated user cache: user_id={user_id}, keys_deleted={total_deleted}")
    return total_deleted
