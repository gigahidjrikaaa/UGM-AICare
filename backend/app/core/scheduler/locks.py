"""Distributed Redis job locks for multi-worker scheduler coordination."""
from __future__ import annotations

import logging
import sys

logger = logging.getLogger(__name__)

_DISTRIBUTED_LOCK_DEFAULT_TTL_SECONDS = 900  # 15 min: longest job runtime


async def _acquire_job_lock(job_id: str, ttl_seconds: int | None = None) -> bool:
    """Attempt to acquire a short-lived Redis lock for a scheduled job."""
    from app.core.memory import get_redis_client

    ttl = ttl_seconds or _DISTRIBUTED_LOCK_DEFAULT_TTL_SECONDS
    try:
        client = await get_redis_client()
        result = await client.set(f"schedlock:{job_id}", "1", nx=True, ex=ttl)
        return bool(result)
    except Exception as exc:
        # Fail open: running the job matters more than deduplicating it.
        logger.warning("Job lock unavailable for '%s' (%s); running anyway.", job_id, exc)
        return True


def _with_distributed_lock(job_id: str, ttl_seconds: int | None = None):
    """Wrap an async job so only one worker executes it per fire time."""

    def _decorate(func):
        async def _wrapped():
            pkg = sys.modules.get("app.core.scheduler")
            acquire_fn = (
                getattr(pkg, "_acquire_job_lock", _acquire_job_lock)
                if pkg is not None
                else _acquire_job_lock
            )
            if await acquire_fn(job_id, ttl_seconds):
                await func()
            else:
                try:
                    from app.core.metrics import scheduler_lock_skipped_total

                    scheduler_lock_skipped_total.labels(job_id=job_id).inc()
                except Exception:
                    pass
                logger.info(
                    "Job '%s' skipped: another worker holds the distributed lock.",
                    job_id,
                )

        _wrapped.__name__ = getattr(func, "__name__", job_id)
        return _wrapped

    return _decorate
