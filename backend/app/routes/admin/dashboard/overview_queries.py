"""Dashboard overview endpoint and KPI / insights / alerts query helpers."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, desc, func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import (
    Appointment,
    Case,
    CaseSeverityEnum,
    CaseStatusEnum,
    InterventionCampaign,
    TriageAssessment,
)
from app.models import InsightsReport
from app.schemas.admin.dashboard import (
    AlertItem,
    DashboardKPIs,
    DashboardOverview,
    InsightsPanel,
    PatternInsight,
    RecommendationItem,
    SeverityDistribution,
    TrendingTopic,
)

logger = logging.getLogger(__name__)

router = APIRouter()


async def _fetch_dashboard_kpis(
    db: AsyncSession,
    now: datetime,
    start: datetime,
    prev_start: datetime,
    start_week: datetime,
    end_week: datetime,
) -> DashboardKPIs:
    """Compute top-level KPI metrics for the dashboard overview."""
    active_critical = int(
        (
            await db.execute(
                select(func.count()).where(
                    and_(
                        Case.status != CaseStatusEnum.closed,
                        Case.severity.in_((CaseSeverityEnum.high, CaseSeverityEnum.critical)),
                    )
                )
            )
        ).scalar()
        or 0
    )

    cases_opened_this_week = int(
        (
            await db.execute(
                select(func.count())
                .select_from(Case)
                .where(Case.created_at >= start_week)
                .where(Case.created_at < end_week)
            )
        ).scalar()
        or 0
    )

    cases_closed_this_week = int(
        (
            await db.execute(
                select(func.count())
                .select_from(Case)
                .where(Case.status == CaseStatusEnum.closed)
                .where(Case.updated_at >= start_week)
                .where(Case.updated_at < end_week)
            )
        ).scalar()
        or 0
    )

    appointments_this_week = int(
        (
            await db.execute(
                select(func.count())
                .select_from(Appointment)
                .where(Appointment.appointment_datetime >= start_week)
                .where(Appointment.appointment_datetime < end_week)
            )
        ).scalar()
        or 0
    )

    avg_resolution_hours = (
        await db.execute(
            select(func.avg(func.extract("epoch", Case.updated_at - Case.created_at) / 3600.0)).where(
                and_(
                    Case.status == CaseStatusEnum.closed,
                    Case.updated_at >= start,
                    Case.updated_at <= now,
                )
            )
        )
    ).scalar()
    avg_case_resolution_time = round(float(avg_resolution_hours), 2) if avg_resolution_hours else None

    sla_breach_count = int(
        (
            await db.execute(
                select(func.count()).where(
                    and_(
                        Case.sla_breach_at < now,
                        Case.status != CaseStatusEnum.closed,
                    )
                )
            )
        ).scalar()
        or 0
    )

    active_campaigns_count = int(
        (
            await db.execute(
                select(func.count())
                .select_from(InterventionCampaign)
                .where(
                    InterventionCampaign.is_active == True,  # noqa: E712
                    InterventionCampaign.status == "active",
                )
            )
        ).scalar()
        or 0
    )

    avg_risk = (
        await db.execute(
            select(func.avg(TriageAssessment.risk_score))
            .where(TriageAssessment.created_at >= start)
            .where(TriageAssessment.created_at <= now)
        )
    ).scalar()
    prev_avg_risk = (
        await db.execute(
            select(func.avg(TriageAssessment.risk_score))
            .where(TriageAssessment.created_at >= prev_start)
            .where(TriageAssessment.created_at < start)
        )
    ).scalar()

    overall_sentiment = None
    sentiment_delta = None
    if avg_risk is not None:
        overall_sentiment = round(max(0.0, min(1.0, 1.0 - float(avg_risk))) * 100, 2)
    if avg_risk is not None and prev_avg_risk is not None:
        curr_idx = 1.0 - float(avg_risk)
        prev_idx = 1.0 - float(prev_avg_risk)
        sentiment_delta = round((curr_idx - prev_idx) * 100, 2)

    return DashboardKPIs(
        active_critical_cases=active_critical,
        overall_sentiment=overall_sentiment,
        sentiment_delta=sentiment_delta,
        appointments_this_week=appointments_this_week,
        cases_opened_this_week=cases_opened_this_week,
        cases_closed_this_week=cases_closed_this_week,
        avg_case_resolution_time=avg_case_resolution_time,
        sla_breach_count=sla_breach_count,
        active_campaigns_count=active_campaigns_count,
    )


async def _build_insights_panel(
    db: AsyncSession,
    now: datetime,
    start: datetime,
    window_days: int,
    kpis: DashboardKPIs,
) -> InsightsPanel:
    """Build insights panel from latest IA report or live triage fallback."""
    latest_report = (
        await db.execute(select(InsightsReport).order_by(desc(InsightsReport.generated_at)).limit(1))
    ).scalar_one_or_none()

    if latest_report:
        ia_summary = latest_report.summary or "No summary available"
        trending: List[TrendingTopic] = []
        if latest_report.trending_topics and isinstance(latest_report.trending_topics, dict):
            topics_list = latest_report.trending_topics.get("topics", [])
            trending = [
                TrendingTopic(topic=t.get("topic", ""), count=t.get("count", 0))
                for t in topics_list
            ]
    else:
        trending = []
        try:
            bind = db.get_bind()
            dialect_name = getattr(getattr(bind, "dialect", None), "name", None)
        except Exception:
            dialect_name = None

        if dialect_name == "postgresql":
            sql = text(
                """
                SELECT lower(trim(elem)) AS topic, COUNT(*) AS cnt
                FROM (
                  SELECT jsonb_array_elements_text(
                    CASE 
                      WHEN jsonb_typeof(triage_assessments.risk_factors::jsonb) = 'array' 
                      THEN triage_assessments.risk_factors::jsonb
                      ELSE '[]'::jsonb
                    END
                  ) AS elem
                  FROM triage_assessments
                  WHERE triage_assessments.created_at >= :start 
                    AND triage_assessments.created_at <= :end
                    AND triage_assessments.risk_factors IS NOT NULL
                ) t
                WHERE elem IS NOT NULL AND trim(elem) != ''
                GROUP BY lower(trim(elem))
                ORDER BY cnt DESC
                LIMIT 5
                """
            )
            try:
                rows = (await db.execute(sql, {"start": start, "end": now})).all()
                trending = [TrendingTopic(topic=str(t).strip('"'), count=int(c or 0)) for t, c in rows]
            except Exception as e:
                logger.warning(f"Failed to extract trending topics from risk_factors: {e}")
                await db.rollback()
                trending = []
        else:
            hc_stmt = (
                select(TriageAssessment.severity_level, func.count())
                .where(TriageAssessment.created_at >= start)
                .where(TriageAssessment.created_at <= now)
                .group_by(TriageAssessment.severity_level)
                .order_by(func.count().desc())
                .limit(5)
            )
            rows = (await db.execute(hc_stmt)).all()
            trending = [TrendingTopic(topic=str(level), count=int(count)) for level, count in rows]

        high_crit = int(
            (
                await db.execute(
                    select(func.count())
                    .select_from(TriageAssessment)
                    .where(TriageAssessment.created_at >= start)
                    .where(TriageAssessment.created_at <= now)
                    .where(TriageAssessment.severity_level.in_(("high", "critical")))
                )
            ).scalar()
            or 0
        )
        sentiment_delta = kpis.sentiment_delta
        overall_sentiment = kpis.overall_sentiment
        trend_dir = "up" if (sentiment_delta or 0) >= 0 else "down"
        sentiment_txt = (
            f"Sentiment {trend_dir} by {abs(sentiment_delta or 0):.2f} points; current {overall_sentiment:.2f}%"
            if overall_sentiment is not None
            else "Sentiment unavailable"
        )
        top_topics = ", ".join([t.topic.strip('"') for t in trending]) if trending else "no dominant topics"
        ia_summary = (
            f"Past {window_days} days: {high_crit} high/critical triage findings; "
            f"{sentiment_txt}. Active critical cases: {kpis.active_critical_cases}. Trending: {top_topics}."
        )

    llm_patterns = None
    llm_recommendations = None
    llm_severity_dist = None
    llm_powered = None

    if latest_report and latest_report.sentiment_data and isinstance(latest_report.sentiment_data, dict):
        sd = latest_report.sentiment_data
        llm_powered = sd.get("llm_powered", None)

        raw_patterns = sd.get("patterns")
        if raw_patterns and isinstance(raw_patterns, list):
            llm_patterns = [
                PatternInsight(
                    title=p.get("title", ""),
                    description=p.get("description", ""),
                    severity=p.get("severity", "medium"),
                    trend=p.get("trend", "stable"),
                )
                for p in raw_patterns
                if isinstance(p, dict)
            ]

        raw_recs = sd.get("recommendations")
        if raw_recs and isinstance(raw_recs, list):
            llm_recommendations = [
                RecommendationItem(
                    title=r.get("title", ""),
                    description=r.get("description", ""),
                    priority=r.get("priority", "medium"),
                    category=r.get("category", "monitoring"),
                )
                for r in raw_recs
                if isinstance(r, dict)
            ]

        raw_sev = sd.get("severity_distribution")
        if raw_sev and isinstance(raw_sev, dict):
            llm_severity_dist = SeverityDistribution(
                low=int(raw_sev.get("low", 0)),
                medium=int(raw_sev.get("medium", 0)),
                high=int(raw_sev.get("high", 0)),
                critical=int(raw_sev.get("critical", 0)),
            )

    return InsightsPanel(
        trending_topics=trending,
        ia_summary=ia_summary,
        report_generated_at=latest_report.generated_at if latest_report else None,
        report_period=(
            f"{latest_report.period_start.strftime('%Y-%m-%d')} to {latest_report.period_end.strftime('%Y-%m-%d')}"
            if latest_report
            else None
        ),
        patterns=llm_patterns,
        recommendations=llm_recommendations,
        severity_distribution=llm_severity_dist,
        llm_powered=llm_powered,
    )


@router.get("/overview", response_model=DashboardOverview)
async def get_overview(
    time_range: int = Query(7, description="Time range in days (7, 30, 90)"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
) -> DashboardOverview:
    """Get comprehensive dashboard overview with KPIs, insights, and alerts.

    Supports time range filtering: 7d, 30d, 90d for trend analysis.
    """
    del admin_user
    now = datetime.utcnow()
    start_week = now - timedelta(days=now.weekday())
    end_week = start_week + timedelta(days=7)

    window_days = min(max(time_range, 1), 365)
    start = now - timedelta(days=window_days)
    prev_start = start - timedelta(days=window_days)

    kpis = await _fetch_dashboard_kpis(db, now, start, prev_start, start_week, end_week)
    insights = await _build_insights_panel(db, now, start, window_days, kpis)

    alerts_stmt = (
        select(Case)
        .where(Case.severity.in_((CaseSeverityEnum.high, CaseSeverityEnum.critical)))
        .where(Case.status != CaseStatusEnum.closed)
        .order_by(Case.created_at.desc())
        .limit(10)
    )
    alerts_rows = (await db.execute(alerts_stmt)).scalars().all()
    alerts = [
        AlertItem(
            case_id=str(item.id),
            severity=item.severity.value if hasattr(item.severity, "value") else str(item.severity),
            created_at=item.created_at,  # type: ignore[arg-type]
            session_id=getattr(item, "session_id", None),
            user_hash=getattr(item, "user_hash", ""),
            summary=getattr(item, "summary_redacted", None),
        )
        for item in alerts_rows
    ]

    return DashboardOverview(kpis=kpis, insights=insights, alerts=alerts)
