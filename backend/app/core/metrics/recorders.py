"""Prometheus metric instrumentation decorators."""
from __future__ import annotations

import time
from functools import wraps
from typing import Callable

from app.core.metrics.definitions import (
    agent_errors_total,
    agent_invocations_total,
    agent_processing_time_seconds,
    db_query_duration_seconds,
    db_query_errors_total,
    llm_api_calls_total,
    llm_api_duration_seconds,
    llm_api_errors_total,
    llm_token_usage_total,
    tool_calls_total,
    tool_execution_time_seconds,
)


def track_agent_metrics(agent_name: str):
    """Decorator to track agent processing metrics."""

    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            start_time = time.time()

            try:
                result = await func(*args, **kwargs)
                user_role = kwargs.get("user_role", "unknown")
                intent = result.get("intent", "unknown") if isinstance(result, dict) else "unknown"

                agent_invocations_total.labels(
                    agent_name=agent_name,
                    user_role=user_role,
                    intent=intent,
                ).inc()
                return result
            except Exception as e:
                agent_errors_total.labels(
                    agent_name=agent_name,
                    error_type=type(e).__name__,
                ).inc()
                raise
            finally:
                duration = time.time() - start_time
                agent_processing_time_seconds.labels(
                    agent_name=agent_name,
                    user_role=kwargs.get("user_role", "unknown"),
                ).observe(duration)

        return wrapper

    return decorator


def track_tool_metrics(tool_name: str):
    """Decorator to track tool execution metrics."""

    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            start_time = time.time()
            success = True

            try:
                result = await func(*args, **kwargs)
                if isinstance(result, dict) and not result.get("success", True):
                    success = False
                return result
            except Exception:
                success = False
                raise
            finally:
                duration = time.time() - start_time
                tool_execution_time_seconds.labels(
                    tool_name=tool_name,
                    success=str(success),
                ).observe(duration)
                tool_calls_total.labels(
                    tool_name=tool_name,
                    success=str(success),
                ).inc()

        return wrapper

    return decorator


def track_db_metrics(operation: str, table: str):
    """Decorator to track database query metrics."""

    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            start_time = time.time()

            try:
                return await func(*args, **kwargs)
            except Exception as e:
                db_query_errors_total.labels(
                    operation=operation,
                    error_type=type(e).__name__,
                ).inc()
                raise
            finally:
                duration = time.time() - start_time
                db_query_duration_seconds.labels(
                    operation=operation,
                    table=table,
                ).observe(duration)

        return wrapper

    return decorator


def track_llm_metrics(model: str):
    """Decorator to track LLM API call metrics."""

    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            start_time = time.time()
            success = True

            try:
                result = await func(*args, **kwargs)
                if isinstance(result, dict):
                    if "prompt_tokens" in result:
                        llm_token_usage_total.labels(
                            model=model,
                            type="prompt_tokens",
                        ).inc(result["prompt_tokens"])
                    if "completion_tokens" in result:
                        llm_token_usage_total.labels(
                            model=model,
                            type="completion_tokens",
                        ).inc(result["completion_tokens"])
                return result
            except Exception as e:
                success = False
                llm_api_errors_total.labels(
                    model=model,
                    error_type=type(e).__name__,
                ).inc()
                raise
            finally:
                duration = time.time() - start_time
                llm_api_duration_seconds.labels(model=model).observe(duration)
                llm_api_calls_total.labels(
                    model=model,
                    success=str(success),
                ).inc()

        return wrapper

    return decorator
