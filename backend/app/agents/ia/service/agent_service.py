"""InsightsAgentService orchestrating DP-protected query execution and formatting."""
from __future__ import annotations

import sys
from collections.abc import Callable, Sequence
from datetime import datetime
from types import ModuleType
from typing import Any, Dict

from fastapi import Depends
from sqlalchemy import Row, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.ia.dp_accountant import DPBudgetAccountant
from app.agents.ia.schemas import DPMetadata, IAQueryRequest, IAQueryResponse
from app.database import get_async_db

from .formatters_engagement import (
    format_cost_per_helpful,
    format_coverage_windows,
    format_dropoffs,
    format_resource_reuse,
    format_topic_analysis,
)
from .formatters_safety import (
    format_crisis_trend,
    format_fallback_reduction,
    format_intervention_latency,
    format_sentiment_trends,
)


def _pkg() -> ModuleType:
    """Resolve the ``ia.service`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


class InsightsAgentService:
    """Executes allow-listed analytics questions with k-anonymity and DP enforcement."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def query(
        self,
        payload: IAQueryRequest,
        requested_by: str | None = None,
        accountant: DPBudgetAccountant | None = None,
    ) -> IAQueryResponse:
        """Execute allow-listed SQL query with date range parameters."""
        pkg = _pkg()
        question_id = payload.question_id
        if question_id not in pkg.ALLOWED_QUERIES:
            raise ValueError(f"Unsupported question_id: {question_id}")

        start, end = payload.params.start, payload.params.end
        if start >= end:
            raise ValueError("Parameter 'from' must be before 'to'")

        sql_query = pkg.ALLOWED_QUERIES[question_id]
        result = await self._session.execute(
            text(sql_query),
            {"start_date": start, "end_date": end},
        )
        rows = result.fetchall()

        dp_metadata = DPMetadata(dp_enabled=False)
        if pkg.settings.dp_enabled and rows:
            accountant = accountant or pkg.DPBudgetAccountant()
            budget_remaining = await accountant.check_and_reserve(
                question_id,
                pkg.settings.dp_epsilon_per_query,
                requested_by=requested_by,
            )
            engine = pkg.build_engine(epsilon=pkg.settings.dp_epsilon_per_query)
            dp_result = engine.privatize_rows(question_id, rows)
            rows = dp_result.rows
            dp_metadata = DPMetadata(
                dp_enabled=True,
                epsilon_spent=pkg.settings.dp_epsilon_per_query,
                delta=pkg.settings.dp_delta,
                statistics_noised=dp_result.statistics_noised,
                budget_remaining=round(budget_remaining, 4),
            )

        handler = self._resolve_formatter(question_id)
        response = handler(rows, start, end)
        if dp_metadata.dp_enabled:
            response.notes.append(
                "Differential privacy: Laplace noise applied "
                f"(epsilon={pkg.settings.dp_epsilon_per_query} per query, "
                f"delta={pkg.settings.dp_delta}); values may deviate from exact counts."
            )
        response.privacy_metadata = dp_metadata
        return response

    def _resolve_formatter(
        self,
        question_id: str,
    ) -> Callable[[Sequence[Row[Any]], datetime, datetime], IAQueryResponse]:
        """Get formatter function for query results."""
        formatters: Dict[str, Callable[[Sequence[Row[Any]], datetime, datetime], IAQueryResponse]] = {
            "crisis_trend": self._format_crisis_trend,
            "dropoffs": self._format_dropoffs,
            "resource_reuse": self._format_resource_reuse,
            "fallback_reduction": self._format_fallback_reduction,
            "cost_per_helpful": self._format_cost_per_helpful,
            "coverage_windows": self._format_coverage_windows,
            "topic_analysis": self._format_topic_analysis,
            "sentiment_trends": self._format_sentiment_trends,
            "intervention_latency": self._format_intervention_latency,
        }
        return formatters[question_id]

    def _format_crisis_trend(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_crisis_trend(rows, start, end)

    def _format_dropoffs(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_dropoffs(rows, start, end)

    def _format_resource_reuse(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_resource_reuse(rows, start, end)

    def _format_fallback_reduction(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_fallback_reduction(rows, start, end)

    def _format_cost_per_helpful(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_cost_per_helpful(rows, start, end)

    def _format_coverage_windows(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_coverage_windows(rows, start, end)

    def _format_topic_analysis(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_topic_analysis(rows, start, end)

    def _format_sentiment_trends(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_sentiment_trends(rows, start, end)

    def _format_intervention_latency(
        self, rows: Sequence[Row[Any]], start: datetime, end: datetime
    ) -> IAQueryResponse:
        return format_intervention_latency(rows, start, end)


def get_insights_agent_service(
    session: AsyncSession = Depends(get_async_db),
) -> InsightsAgentService:
    """FastAPI dependency factory for :class:`InsightsAgentService`."""
    return InsightsAgentService(session=session)
