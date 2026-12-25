"""Redis-backed persistence and summary queries for API performance metrics."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict

from app.core.memory import get_redis_client

from .models import RequestMetrics

logger = logging.getLogger(__name__)


async def record_redis_metrics(metric: RequestMetrics, ttl_seconds: int = 3600) -> None:
    """Persist per-endpoint aggregate counters to Redis."""
    try:
        redis = await get_redis_client()
        if not hasattr(redis, "hincrby"):
            return

        key = f"perf:stats:{metric.method}:{metric.endpoint}"
        await redis.hincrby(key, "count", 1)
        await redis.hincrbyfloat(key, "total_ms", float(metric.duration_ms))

        if 200 <= metric.status_code < 400:
            await redis.hincrby(key, "success_count", 1)
        else:
            await redis.hincrby(key, "error_count", 1)

        min_raw = await redis.hget(key, "min_ms")
        max_raw = await redis.hget(key, "max_ms")

        min_ms = float(min_raw) if min_raw is not None else float(metric.duration_ms)
        max_ms = float(max_raw) if max_raw is not None else float(metric.duration_ms)

        if float(metric.duration_ms) < min_ms:
            min_ms = float(metric.duration_ms)
        if float(metric.duration_ms) > max_ms:
            max_ms = float(metric.duration_ms)

        await redis.hset(
            key,
            mapping={
                "min_ms": f"{min_ms}",
                "max_ms": f"{max_ms}",
                "last_updated": datetime.utcnow().isoformat(),
            },
        )
        await redis.expire(key, ttl_seconds)
    except Exception as exc:
        logger.debug("Redis metrics update failed: %s", exc)


async def get_redis_summary() -> Dict[str, Any]:
    """Get a lightweight summary from Redis if available."""
    try:
        redis = await get_redis_client()
        if not hasattr(redis, "keys"):
            return {"status": "unavailable"}

        keys = await redis.keys("perf:stats:*")
        if not keys:
            return {"status": "no_data"}

        total_count = 0
        total_ms = 0.0
        total_success = 0
        total_error = 0

        for key in keys:
            data = await redis.hgetall(key)
            if not data:
                continue
            total_count += int(float(data.get("count", 0)))
            total_ms += float(data.get("total_ms", 0.0))
            total_success += int(float(data.get("success_count", 0)))
            total_error += int(float(data.get("error_count", 0)))

        avg_ms = (total_ms / total_count) if total_count else 0.0
        success_rate = (total_success / total_count) * 100 if total_count else 0.0
        error_rate = (total_error / total_count) * 100 if total_count else 0.0

        return {
            "status": "ok",
            "total_requests": total_count,
            "avg_response_time_ms": round(avg_ms, 2),
            "success_rate_pct": round(success_rate, 2),
            "error_rate_pct": round(error_rate, 2),
        }
    except Exception as exc:
        return {"status": "error", "error": str(exc)}
