"""Profile update and JITAI sample persistence service for screening."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .constants import INSTRUMENT_REFERENCES, IndicatorSeverity, ScreeningDimension
from .models import DimensionScore, ExtractionResult, ScreeningProfile

if TYPE_CHECKING:
    from app.domains.mental_health.models.assessments import ScreeningDimensionSample

logger = logging.getLogger(__name__)


def _jitai_enabled() -> bool:
    """True when the outcome-adaptive (JITAI) loop is enabled."""
    try:
        from app.core.settings import settings

        return bool(settings.jitai_enabled)
    except Exception:
        return False


def build_dimension_samples(
    *,
    user_id: int,
    profile: ScreeningProfile,
    source: str = "conversation",
    source_entity_id: Optional[str] = None,
    confidence: Optional[float] = None,
) -> List["ScreeningDimensionSample"]:
    """Build append-only samples for every tracked dimension in *profile*."""
    from app.domains.mental_health.models.assessments import ScreeningDimensionSample

    samples: List[ScreeningDimensionSample] = []
    for dim_key, dim in profile.dimension_scores.items():
        net = max(0.0, float(dim.current_score) - float(dim.protective_score) * 0.5)
        samples.append(
            ScreeningDimensionSample(
                user_id=user_id,
                dimension=dim_key,
                current_score=float(dim.current_score),
                protective_score=float(dim.protective_score),
                net_score=net,
                instrument=(dim.instrument or None),
                normalized_score=float(dim.current_score),
                source=source,
                source_entity_id=source_entity_id,
                confidence=confidence,
            )
        )
    return samples


async def update_screening_profile(
    db: AsyncSession,
    user_id: int,
    extraction_result: ExtractionResult,
    session_id: Optional[str] = None,
    decay_factor: float = 0.95,
    source: str = "conversation",
    source_entity_id: Optional[str] = None,
) -> ScreeningProfile:
    """Update user's screening profile with new extraction results."""
    from app.domains.mental_health.models.assessments import UserScreeningProfile

    stmt = select(UserScreeningProfile).where(UserScreeningProfile.user_id == user_id)
    result = await db.execute(stmt)
    db_profile = result.scalar_one_or_none()

    if db_profile:
        profile_data = db_profile.profile_data or {}
        profile = ScreeningProfile(
            user_id=user_id,
            **{k: v for k, v in profile_data.items() if k != "user_id"},
        )
    else:
        profile = ScreeningProfile(user_id=user_id)

    for score in profile.dimension_scores.values():
        score.current_score *= decay_factor
        score.protective_score *= decay_factor

    for dim_key, weight in extraction_result.dimension_updates.items():
        if dim_key not in profile.dimension_scores:
            instrument_info = INSTRUMENT_REFERENCES.get(dim_key, {})
            profile.dimension_scores[dim_key] = DimensionScore(
                dimension=ScreeningDimension(dim_key),
                instrument=instrument_info.get("instrument", ""),
            )

        score = profile.dimension_scores[dim_key]
        score.current_score = min(1.0, score.current_score + weight * 0.3)
        score.indicator_count += 1
        score.last_updated = datetime.utcnow()
        score.severity_label = profile.get_severity_label(dim_key, score.current_score)

        for indicator in extraction_result.indicators_found:
            if indicator.get("dimension") == dim_key and not indicator.get("is_protective"):
                if len(score.last_indicators) >= 5:
                    score.last_indicators.pop(0)
                score.last_indicators.append(indicator.get("excerpt", "")[:100])

    for dim_key, weight in extraction_result.protective_updates.items():
        if dim_key not in profile.dimension_scores:
            instrument_info = INSTRUMENT_REFERENCES.get(dim_key, {})
            profile.dimension_scores[dim_key] = DimensionScore(
                dimension=ScreeningDimension(dim_key),
                instrument=instrument_info.get("instrument", ""),
            )

        score = profile.dimension_scores[dim_key]
        score.protective_score = min(1.0, score.protective_score + weight * 0.3)

    profile.total_messages_analyzed += 1
    profile.last_analyzed = datetime.utcnow()
    profile.overall_risk_level = profile.get_severity()

    sorted_dims = sorted(
        [(k, v.current_score - v.protective_score * 0.5) for k, v in profile.dimension_scores.items()],
        key=lambda x: x[1],
        reverse=True,
    )
    profile.primary_concerns = [d[0] for d in sorted_dims[:3] if d[1] > 0.2]

    profile.protective_factors = [
        k for k, v in profile.dimension_scores.items() if v.protective_score > 0.3
    ]

    profile.requires_attention = (
        profile.overall_risk_level in (IndicatorSeverity.MODERATE, IndicatorSeverity.SEVERE, IndicatorSeverity.CRITICAL)
        or extraction_result.crisis_detected
    )

    profile_dict = profile.model_dump(mode="json")

    if db_profile:
        db_profile.profile_data = profile_dict
        db_profile.updated_at = datetime.utcnow()
        db_profile.overall_risk = profile.overall_risk_level.value
        db_profile.requires_attention = profile.requires_attention
    else:
        db_profile = UserScreeningProfile(
            user_id=user_id,
            profile_data=profile_dict,
            overall_risk=profile.overall_risk_level.value,
            requires_attention=profile.requires_attention,
        )
        db.add(db_profile)

    await db.flush()

    logger.info(
        "📊 Screening profile updated for user %s: risk=%s, concerns=%s, requires_attention=%s",
        user_id,
        profile.overall_risk_level.value,
        profile.primary_concerns,
        profile.requires_attention,
    )

    if _jitai_enabled():
        try:
            samples = build_dimension_samples(
                user_id=user_id,
                profile=profile,
                source=source,
                source_entity_id=source_entity_id,
                confidence=extraction_result.confidence,
            )
            if samples:
                db.add_all(samples)
                await db.flush()
        except Exception as exc:
            logger.warning("Failed to record screening samples for user %s: %s", user_id, exc)

        try:
            from app.services.intervention_outcome_service import (
                measure_open_assignments_for_user,
            )

            await measure_open_assignments_for_user(db, user_id)
        except Exception as exc:
            logger.warning("Outcome measurement hook failed for user %s: %s", user_id, exc)

    return profile
