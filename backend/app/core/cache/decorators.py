"""Caching decorators and deterministic key builders."""
from __future__ import annotations

import functools
import hashlib
import sys
from typing import Any, Callable, Optional, TypeVar, cast

from app.core.cache.operations import get_cache_service as _default_get_cache_service

F = TypeVar("F", bound=Callable[..., Any])


def _resolve_cache_service() -> Any:
    pkg = sys.modules.get("app.core.cache")
    if pkg is not None and hasattr(pkg, "get_cache_service"):
        return pkg.get_cache_service()
    return _default_get_cache_service()


def _default_key_builder(*args: Any, **kwargs: Any) -> str:
    """Create a deterministic MD5 key suffix from function arguments."""
    key_parts = [str(arg) for arg in args]
    for k, v in sorted(kwargs.items()):
        key_parts.append(f"{k}={v}")

    key_string = "|".join(key_parts)
    return hashlib.md5(key_string.encode()).hexdigest()


def cached(
    key_prefix: str,
    ttl: Optional[int] = None,
    key_builder: Optional[Callable[..., str]] = None,
) -> Callable[[F], F]:
    """Decorator for caching async function results in Redis."""

    def decorator(func: F) -> F:
        @functools.wraps(func)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            cache = _resolve_cache_service()

            if not cache.enabled:
                return await func(*args, **kwargs)

            key_suffix = (
                key_builder(*args, **kwargs)
                if key_builder
                else _default_key_builder(*args, **kwargs)
            )
            cache_key = f"cache:{key_prefix}:{key_suffix}"

            cached_value = await cache.get(cache_key)
            if cached_value is not None:
                return cached_value

            result = await func(*args, **kwargs)
            if result is not None:
                await cache.set(cache_key, result, ttl=ttl)

            return result

        return cast(F, wrapper)

    return decorator
