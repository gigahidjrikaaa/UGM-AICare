"""InsightsService orchestrator and dependency provider."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.mental_health.models import TriageAssessment
from app.models import InsightsReport
from app.services.event_bus import EventType, publish_event

from .analytics import (
    calculate_sentiment_trend,
    calculate_severity_distribution,
    extract_trending_topics,
    generate_template_summary,
    parse_risk_factor,
)
from .constants import K_ANONYMITY_THRESHOLD
from .llm_insights import generate_llm_insights

logger = logging.getLogger(__name__)


class InsightsService:
    """Service for generating and managing IA insights reports."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self._gemini_client = None

    async def _get_gemini_client(self):
        """Lazy initialization of Gemini client."""
        if self._gemini_client is None:
            from app.core.llm import get_gemini_client

            self._gemini_client = await get_gemini_client()
        return self._gemini_client

    async def generate_weekly_report(
        self,
        period_start: datetime | None = None,
        period_end: datetime | None = None,
        use_llm: bool = True,
    ) -> InsightsReport:
        """Generate weekly insights report for admin dashboard."""
        if not period_end:
            period_end = datetime.utcnow()
        if not period_start:
            period_start = period_end - timedelta(days=7)

        logger.info(f"Generating weekly IA report: {period_start} to {period_end} (LLM: {use_llm})")

        stmt = select(TriageAssessment).where(
            TriageAssessment.created_at >= period_start,
            TriageAssessment.created_at <= period_end,
        )
        result = await self.db.execute(stmt)
        assessments = list(result.scalars().all())

        if len(assessments) < K_ANONYMITY_THRESHOLD:
            logger.warning(
                f"K-Anonymity threshold not met (n={len(assessments)} < {K_ANONYMITY_THRESHOLD}). "
                "Suppressing individual data processing."
            )
            assessments = []

        logger.info(f"Found {len(assessments)} assessments in period (after privacy check)")

        trending_topics = await self._extract_trending_topics(assessments)
        sentiment_data = await self._calculate_sentiment_trend(period_start, period_end)
        high_risk_count = sum(
            1
            for a in assessments
            if a.severity_level and a.severity_level.lower() in ("high", "critical")
        )
        severity_distribution = self._calculate_severity_distribution(assessments)

        llm_summary = None
        patterns = None
        recommendations = None

        if use_llm and len(assessments) >= K_ANONYMITY_THRESHOLD:
            try:
                llm_analysis = await self._generate_llm_insights(
                    total_count=len(assessments),
                    high_risk_count=high_risk_count,
                    trending_topics=trending_topics,
                    sentiment_data=sentiment_data,
                    severity_distribution=severity_distribution,
                    period_start=period_start,
                    period_end=period_end,
                )
                llm_summary = llm_analysis.get("summary")
                patterns = llm_analysis.get("patterns", [])
                recommendations = llm_analysis.get("recommendations", [])
                logger.info("✨ LLM-powered insights generated successfully")
            except Exception as e:
                logger.error(f"LLM insight generation failed, falling back to template: {e}")
                llm_summary = None
                patterns = []
                recommendations = []

        summary = (
            llm_summary
            if llm_summary
            else self._generate_summary(
                total_count=len(assessments),
                high_risk_count=high_risk_count,
                trending_topics=trending_topics,
                sentiment_data=sentiment_data,
            )
        )

        enhanced_sentiment_data = {
            **sentiment_data,
            "patterns": patterns or [],
            "recommendations": recommendations or [],
            "severity_distribution": severity_distribution,
            "llm_powered": llm_summary is not None,
        }

        report = InsightsReport(
            id=uuid4(),
            report_type="weekly",
            period_start=period_start,
            period_end=period_end,
            summary=summary,
            trending_topics=trending_topics,
            sentiment_data=enhanced_sentiment_data,
            high_risk_count=high_risk_count,
            assessment_count=len(assessments),
            generated_at=datetime.utcnow(),
        )

        self.db.add(report)
        await self.db.commit()
        await self.db.refresh(report)

        logger.info(f"Generated IA report {report.id}")

        await publish_event(
            event_type=EventType.IA_REPORT_GENERATED,
            source_agent="ia",
            data={
                "report_id": str(report.id),
                "report_type": report.report_type,
                "period_start": period_start.isoformat() if period_start else None,
                "period_end": period_end.isoformat() if period_end else None,
                "trending_topics": trending_topics[:5] if trending_topics else [],
                "high_risk_count": high_risk_count,
                "assessment_count": len(assessments),
                "llm_powered": llm_summary is not None,
            },
        )

        return report

    async def _generate_llm_insights(
        self,
        total_count: int,
        high_risk_count: int,
        trending_topics: list[dict[str, Any]],
        sentiment_data: dict[str, Any],
        severity_distribution: dict[str, int],
        period_start: datetime,
        period_end: datetime,
    ) -> dict[str, Any]:
        return await generate_llm_insights(
            total_count=total_count,
            high_risk_count=high_risk_count,
            trending_topics=trending_topics,
            sentiment_data=sentiment_data,
            severity_distribution=severity_distribution,
            period_start=period_start,
            period_end=period_end,
        )

    def _calculate_severity_distribution(
        self,
        assessments: list[TriageAssessment],
    ) -> dict[str, int]:
        return calculate_severity_distribution(assessments)

    async def generate_monthly_report(
        self,
        period_start: datetime | None = None,
        period_end: datetime | None = None,
        use_llm: bool = True,
    ) -> InsightsReport:
        """Generate monthly insights report."""
        if not period_end:
            period_end = datetime.utcnow()
        if not period_start:
            period_start = period_end - timedelta(days=30)

        report = await self.generate_weekly_report(period_start, period_end, use_llm)
        report.report_type = "monthly"
        await self.db.commit()
        await self.db.refresh(report)
        return report

    async def get_latest_report(self, report_type: str = "weekly") -> InsightsReport | None:
        """Get the most recent report of given type."""
        stmt = (
            select(InsightsReport)
            .where(InsightsReport.report_type == report_type)
            .order_by(InsightsReport.generated_at.desc())
            .limit(1)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_report_by_id(self, report_id: UUID) -> InsightsReport | None:
        """Get specific report by ID."""
        stmt = select(InsightsReport).where(InsightsReport.id == report_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_reports(
        self,
        report_type: str | None = None,
        limit: int = 10,
        offset: int = 0,
    ) -> list[InsightsReport]:
        """List reports with pagination."""
        stmt = select(InsightsReport).order_by(InsightsReport.generated_at.desc())
        if report_type:
            stmt = stmt.where(InsightsReport.report_type == report_type)
        stmt = stmt.limit(limit).offset(offset)
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def _extract_trending_topics(
        self,
        assessments: list[TriageAssessment],
    ) -> list[dict[str, Any]]:
        return extract_trending_topics(assessments)

    async def _calculate_sentiment_trend(
        self,
        period_start: datetime,
        period_end: datetime,
    ) -> dict[str, Any]:
        return await calculate_sentiment_trend(self.db, period_start, period_end)

    @staticmethod
    def _parse_risk_factor(factor: str) -> str | None:
        return parse_risk_factor(factor)

    @staticmethod
    def _generate_summary(
        total_count: int,
        high_risk_count: int,
        trending_topics: list[dict[str, Any]],
        sentiment_data: dict[str, Any],
    ) -> str:
        return generate_template_summary(
            total_count, high_risk_count, trending_topics, sentiment_data
        )


def get_insights_service(db: AsyncSession) -> InsightsService:
    """Dependency to get insights service instance."""
    return InsightsService(db)
