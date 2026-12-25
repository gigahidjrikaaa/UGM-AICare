"""Post-turn screening profile update helper for background STA review."""
from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


async def _update_screening_profile_from_assessment(
    *,
    db: AsyncSession,
    user_id: int,
    assessment: Any,
    session_id: Any,
    conversation_id: Any = None,
) -> None:
    """Map STA dimension scores onto the user's longitudinal screening profile.

    Failures are caught and logged without re-raising.
    """
    try:
        from app.domains.mental_health.screening import (
            ExtractionResult,
            update_screening_profile,
        )

        extraction = ExtractionResult()
        extraction.crisis_detected = assessment.crisis_detected
        extraction.confidence = 0.8  # High confidence — full conversation analysed.

        _DIMENSION_FIELDS = (
            "depression",
            "anxiety",
            "stress",
            "sleep",
            "social",
            "academic",
            "self_worth",
            "substance",
            "crisis",
        )

        for dim_name in _DIMENSION_FIELDS:
            dim_score = getattr(assessment.screening, dim_name, None)
            if dim_score is None:
                continue

            if dim_score.is_protective:
                extraction.protective_updates[dim_name] = dim_score.score
            else:
                extraction.dimension_updates[dim_name] = dim_score.score

            extraction.indicators_found.extend(
                {
                    "dimension": dim_name,
                    "weight": dim_score.score,
                    "is_protective": dim_score.is_protective,
                    "excerpt": evidence[:100],
                }
                for evidence in dim_score.evidence
            )

        if not (extraction.dimension_updates or extraction.protective_updates):
            logger.debug("[BACKGROUND] No screening indicators extracted for user %s.", user_id)
            return

        profile = await update_screening_profile(
            db=db,
            user_id=user_id,
            extraction_result=extraction,
            session_id=session_id,
            decay_factor=0.95,  # Slow decay for longitudinal tracking.
            source="conversation",
            source_entity_id=(str(conversation_id) if conversation_id is not None else None),
        )
        logger.info(
            "[BACKGROUND] Screening profile updated — user=%s, risk=%s, "
            "concerns=%s, requires_attention=%s",
            user_id,
            profile.overall_risk_level.value,
            profile.primary_concerns,
            profile.requires_attention,
        )

    except Exception as exc:
        logger.warning(
            "[BACKGROUND] Screening profile update failed (non-critical): %s", exc
        )
