"""Dashboard historical trends endpoint and time-series builders."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import bindparam, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Case, CaseStatusEnum, TriageAssessment
from app.schemas.admin.dashboard import HistoricalDataPoint, TrendsResponse

logger = logging.getLogger(__name__)

router = APIRouter()


async def _compute_sentiment_trend(
    db: AsyncSession,
    start: datetime,
    now: datetime,
    bucket_size_days: int,
) -> List[HistoricalDataPoint]:
    sentiment_data: List[HistoricalDataPoint] = []
    sentiment_stmt = (
        select(TriageAssessment.created_at, TriageAssessment.risk_score)
        .where(TriageAssessment.created_at >= start)
        .where(TriageAssessment.created_at < now)
        .order_by(TriageAssessment.created_at.asc())
    )
    sentiment_rows = (await db.execute(sentiment_stmt)).all()

    current_date = start
    row_idx = 0
    num_rows = len(sentiment_rows)

    while current_date < now:
        bucket_end = current_date + timedelta(days=bucket_size_days)

        bucket_risks = []
        while row_idx < num_rows and sentiment_rows[row_idx].created_at < bucket_end:
            if sentiment_rows[row_idx].risk_score is not None:
                bucket_risks.append(float(sentiment_rows[row_idx].risk_score))
            row_idx += 1

        sentiment_score = None
        if bucket_risks:
            avg_risk = sum(bucket_risks) / len(bucket_risks)
            sentiment_score = round(max(0.0, min(1.0, 1.0 - avg_risk)) * 100, 2)

        sentiment_data.append(
            HistoricalDataPoint(
                date=current_date.date(),
                value=sentiment_score,
            )
        )
        current_date = bucket_end

    return sentiment_data


async def _compute_case_volume_trends(
    db: AsyncSession,
    start: datetime,
    now: datetime,
    bucket_size_days: int,
) -> tuple[List[HistoricalDataPoint], List[HistoricalDataPoint]]:
    cases_opened_data: List[HistoricalDataPoint] = []
    cases_closed_data: List[HistoricalDataPoint] = []

    opened_stmt = (
        select(Case.created_at)
        .where(Case.created_at >= start)
        .where(Case.created_at < now)
        .order_by(Case.created_at.asc())
    )
    closed_stmt = (
        select(Case.updated_at)
        .where(Case.status == CaseStatusEnum.closed)
        .where(Case.updated_at >= start)
        .where(Case.updated_at < now)
        .order_by(Case.updated_at.asc())
    )

    opened_rows = (await db.execute(opened_stmt)).scalars().all()
    closed_rows = (await db.execute(closed_stmt)).scalars().all()

    current_date = start
    o_idx, c_idx = 0, 0
    num_opened, num_closed = len(opened_rows), len(closed_rows)

    while current_date < now:
        bucket_end = current_date + timedelta(days=bucket_size_days)

        opened_count = 0
        while o_idx < num_opened and opened_rows[o_idx] < bucket_end:
            opened_count += 1
            o_idx += 1

        closed_count = 0
        while c_idx < num_closed and closed_rows[c_idx] < bucket_end:
            closed_count += 1
            c_idx += 1

        cases_opened_data.append(HistoricalDataPoint(date=current_date.date(), value=opened_count))
        cases_closed_data.append(HistoricalDataPoint(date=current_date.date(), value=closed_count))
        current_date = bucket_end

    return cases_opened_data, cases_closed_data


async def _compute_topic_trends(
    db: AsyncSession,
    start: datetime,
    now: datetime,
    bucket_size_days: int,
) -> dict[str, List[HistoricalDataPoint]]:
    try:
        bind = db.get_bind()
        dialect_name = getattr(getattr(bind, "dialect", None), "name", None)
    except Exception:
        dialect_name = None

    top_topics: List[str] = []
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
            top_topics = [str(t).strip('"') for t, _ in rows]
        except Exception as e:
            logger.warning(f"Failed to extract top topics: {e}")
            await db.rollback()

    topic_trends: dict[str, List[HistoricalDataPoint]] = {topic: [] for topic in top_topics}

    if dialect_name == "postgresql" and top_topics:
        sql = text(
            """
            SELECT
                date_trunc('day', created_at) - (CAST(EXTRACT(day FROM created_at - :start) AS integer) % :bucket_size) * interval '1 day' AS bucket_start,
                lower(trim(elem)) AS topic,
                COUNT(*) AS cnt
            FROM (
              SELECT
                created_at,
                jsonb_array_elements_text(
                  CASE
                    WHEN jsonb_typeof(triage_assessments.risk_factors::jsonb) = 'array'
                    THEN triage_assessments.risk_factors::jsonb
                    ELSE '[]'::jsonb
                  END
                ) AS elem
              FROM triage_assessments
              WHERE triage_assessments.created_at >= :start
                AND triage_assessments.created_at < :now
                AND triage_assessments.risk_factors IS NOT NULL
            ) t
            WHERE lower(trim(elem)) IN :top_topics
            GROUP BY bucket_start, topic
            ORDER BY bucket_start ASC
            """
        ).bindparams(bindparam("top_topics", expanding=True))
        try:
            rows = (
                await db.execute(
                    sql,
                    {
                        "start": start,
                        "now": now,
                        "bucket_size": bucket_size_days,
                        "top_topics": tuple(top_topics),
                    },
                )
            ).all()

            results_map = {(r.bucket_start.date(), r.topic): r.cnt for r in rows}

            for topic in top_topics:
                current_date = start
                while current_date < now:
                    count = results_map.get((current_date.date(), topic), 0)
                    topic_trends[topic].append(
                        HistoricalDataPoint(date=current_date.date(), value=count)
                    )
                    current_date = current_date + timedelta(days=bucket_size_days)
        except Exception as e:
            logger.warning(f"Failed to fetch optimized topic trends: {e}")
            await db.rollback()
            for topic in top_topics:
                topic_trends[topic] = []
                current_date = start
                while current_date < now:
                    topic_trends[topic].append(
                        HistoricalDataPoint(date=current_date.date(), value=0)
                    )
                    current_date = current_date + timedelta(days=bucket_size_days)

    elif top_topics:
        assessments_stmt = (
            select(TriageAssessment.created_at, TriageAssessment.risk_factors)
            .where(TriageAssessment.created_at >= start)
            .where(TriageAssessment.created_at < now)
            .where(TriageAssessment.risk_factors.is_not(None))
            .order_by(TriageAssessment.created_at.asc())
        )
        rows = (await db.execute(assessments_stmt)).all()

        current_date = start
        row_idx = 0
        num_rows = len(rows)

        while current_date < now:
            bucket_end = current_date + timedelta(days=bucket_size_days)
            bucket_topic_counts = {topic: 0 for topic in top_topics}

            while row_idx < num_rows and rows[row_idx].created_at < bucket_end:
                factors = rows[row_idx].risk_factors
                if isinstance(factors, list):
                    for factor in factors:
                        normalized = str(factor).strip().lower()
                        if normalized in bucket_topic_counts:
                            bucket_topic_counts[normalized] += 1
                row_idx += 1

            for topic in top_topics:
                topic_trends[topic].append(
                    HistoricalDataPoint(
                        date=current_date.date(),
                        value=bucket_topic_counts[topic],
                    )
                )
            current_date = bucket_end

    return topic_trends


@router.get("/trends", response_model=TrendsResponse)
async def get_trends(
    time_range: int = Query(30, description="Time range in days (7, 30, 90)"),
    db: AsyncSession = Depends(get_async_db),
    admin_user=Depends(get_admin_user),
) -> TrendsResponse:
    """Get historical trend data for dashboard charts."""
    del admin_user
    now = datetime.utcnow()
    window_days = min(max(time_range, 1), 365)
    start = now - timedelta(days=window_days)

    if window_days <= 7:
        bucket_size_days = 1
    elif window_days <= 30:
        bucket_size_days = 3
    else:
        bucket_size_days = 7

    sentiment_data = await _compute_sentiment_trend(db, start, now, bucket_size_days)
    cases_opened_data, cases_closed_data = await _compute_case_volume_trends(
        db, start, now, bucket_size_days
    )
    topic_trends = await _compute_topic_trends(db, start, now, bucket_size_days)

    return TrendsResponse(
        sentiment_trend=sentiment_data,
        cases_opened_trend=cases_opened_data,
        cases_closed_trend=cases_closed_data,
        topic_trends=topic_trends,
        time_range_days=window_days,
        bucket_size_days=bucket_size_days,
    )
