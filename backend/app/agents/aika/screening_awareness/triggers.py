"""Information gap analysis and contextual probe selection for screening awareness."""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .profile_loader import (
    NATURAL_PROBES,
    DimensionStatus,
    NaturalProbe,
    ScreeningDimension,
    ScreeningGapAnalysis,
)

logger = logging.getLogger(__name__)


async def analyze_screening_gaps(
    db: AsyncSession,
    user_id: int,
    conversation_history: List[Dict[str, str]],
    current_message: str,
    session_id: Optional[str] = None,
) -> ScreeningGapAnalysis:
    """Analyze what screening information we're missing for this user.

    Determines stale/missing dimensions, appropriate contextual probe,
    and affective discordance between self-report and AI detection.
    """
    from app.domains.mental_health.models.assessments import (
        ConversationRiskAssessment,
        UserScreeningProfile,
    )
    from app.domains.mental_health.models.journal import JournalEntry

    analysis = ScreeningGapAnalysis(user_id=user_id)

    latest_journal_stmt = (
        select(JournalEntry)
        .where(JournalEntry.user_id == user_id)
        .order_by(JournalEntry.entry_date.desc())
        .limit(1)
    )
    latest_assessment_stmt = (
        select(ConversationRiskAssessment)
        .where(ConversationRiskAssessment.user_id == user_id)
        .order_by(ConversationRiskAssessment.created_at.desc())
        .limit(1)
    )

    journal_res = await db.execute(latest_journal_stmt)
    assessment_res = await db.execute(latest_assessment_stmt)

    latest_journal = journal_res.scalar_one_or_none()
    latest_assessment = assessment_res.scalar_one_or_none()

    if (
        latest_journal
        and latest_assessment
        and latest_journal.valence is not None
        and latest_assessment.pleasure is not None
    ):
        p_delta = abs(latest_journal.valence - latest_assessment.pleasure)
        a_delta = (
            abs(latest_journal.arousal - latest_assessment.arousal)
            if (latest_journal.arousal is not None and latest_assessment.arousal is not None)
            else 0.0
        )
        total_delta = (p_delta + a_delta) / 2

        if total_delta > 0.8:
            analysis.discordance_level = "high"
            analysis.discordance_reason = (
                f"Significant gap: User reported {latest_journal.valence} pleasure "
                f"but AI detected {latest_assessment.pleasure}."
            )
        elif total_delta > 0.4:
            analysis.discordance_level = "medium"
            analysis.discordance_reason = (
                "Moderate gap between self-report and detected sentiment (Masking possible)."
            )
        elif total_delta > 0.2:
            analysis.discordance_level = "low"

    stmt = select(UserScreeningProfile).where(UserScreeningProfile.user_id == user_id)
    result = await db.execute(stmt)
    db_profile = result.scalar_one_or_none()

    profile_data = (db_profile.profile_data or {}) if db_profile else {}
    dimension_scores = profile_data.get("dimension_scores", {})

    dimension_mapping = {
        "depression": [ScreeningDimension.MOOD, ScreeningDimension.HOPE],
        "anxiety": [ScreeningDimension.ANXIETY],
        "stress": [ScreeningDimension.ACADEMIC],
        "sleep": [ScreeningDimension.SLEEP],
        "social": [ScreeningDimension.SOCIAL],
        "self_worth": [ScreeningDimension.SELF_WORTH],
    }

    now = datetime.utcnow()
    staleness_threshold = timedelta(days=7)

    for dim in ScreeningDimension:
        analysis.dimension_statuses[dim.value] = DimensionStatus(
            dimension=dim,
            needs_update=True,
            confidence=0.0,
        )

    for raw_dim, mapped_dims in dimension_mapping.items():
        if raw_dim in dimension_scores:
            score_data = dimension_scores[raw_dim]
            last_updated_str = score_data.get("last_updated")
            last_updated = None
            if last_updated_str:
                try:
                    last_updated = datetime.fromisoformat(last_updated_str.replace("Z", "+00:00"))
                except (ValueError, TypeError):
                    pass

            for mapped_dim in mapped_dims:
                status = analysis.dimension_statuses[mapped_dim.value]
                status.last_assessed = last_updated
                status.confidence = min(1.0, score_data.get("indicator_count", 0) * 0.2)
                status.recent_indicators = score_data.get("last_indicators", [])

                if last_updated:
                    status.staleness_days = (now - last_updated).days
                    status.needs_update = (now - last_updated) > staleness_threshold
                else:
                    status.staleness_days = 999
                    status.needs_update = True

    priority_gaps = []
    for probe in NATURAL_PROBES:
        dim_status = analysis.dimension_statuses.get(probe.dimension.value)
        if dim_status and dim_status.needs_update:
            priority_gaps.append((probe.priority, probe.dimension))

    priority_gaps.sort(
        key=lambda x: (x[0], analysis.dimension_statuses[x[1].value].staleness_days),
        reverse=True,
    )

    analysis.priority_gaps = [gap[1] for gap in priority_gaps]
    suggested_probe = _select_contextual_probe(
        gaps=analysis.priority_gaps,
        conversation_history=conversation_history,
        current_message=current_message,
    )
    analysis.suggested_probe = suggested_probe

    logger.debug(
        "Gap analysis for user %s: gaps=%s, suggested_probe=%s",
        user_id,
        [g.value for g in analysis.priority_gaps[:3]],
        suggested_probe.dimension.value if suggested_probe else "none",
    )

    return analysis


def _select_contextual_probe(
    gaps: List[ScreeningDimension],
    conversation_history: List[Dict[str, str]],
    current_message: str,
) -> Optional[NaturalProbe]:
    """Select the most contextually appropriate probe."""
    if not gaps:
        return None

    message_lower = current_message.lower()
    recent_context = " ".join([msg.get("content", "").lower() for msg in conversation_history[-3:]])

    context_signals = {
        "greeting": any(w in message_lower for w in ["hai", "halo", "hi", "hello", "pagi", "siang", "malam"]),
        "how_are_you_response": any(w in message_lower for w in ["baik", "fine", "oke", "okay", "lumayan"]),
        "mentions_tired": any(w in message_lower for w in ["capek", "lelah", "tired", "exhausted", "lemas"]),
        "mentions_night": any(w in message_lower for w in ["malam", "tidur", "night", "sleep", "insomnia"]),
        "academic_stress": any(
            w in message_lower for w in ["tugas", "kuliah", "ujian", "skripsi", "dosen", "nilai", "deadline"]
        ),
        "mentions_alone": any(w in message_lower for w in ["sendiri", "alone", "lonely", "kesepian"]),
        "mentions_worry": any(w in message_lower for w in ["khawatir", "worry", "cemas", "takut", "anxious"]),
        "after_mood_discussion": "perasaan" in recent_context or "mood" in recent_context,
        "after_negative_disclosure": any(w in recent_context for w in ["sedih", "stress", "susah", "berat"]),
        "transitional_moment": message_lower.endswith("?") or len(message_lower.split()) < 10,
    }

    matching_probes = []
    for dim in gaps:
        for probe in NATURAL_PROBES:
            if probe.dimension == dim:
                matched_triggers = [
                    trigger for trigger in probe.context_triggers if context_signals.get(trigger, False)
                ]
                if matched_triggers:
                    matching_probes.append((len(matched_triggers), probe.priority, probe))

    if matching_probes:
        matching_probes.sort(key=lambda x: (x[0], x[1]), reverse=True)
        return matching_probes[0][2]

    if context_signals["transitional_moment"] or context_signals["greeting"]:
        for dim in gaps[:1]:
            for probe in NATURAL_PROBES:
                if probe.dimension == dim:
                    return probe

    return None
