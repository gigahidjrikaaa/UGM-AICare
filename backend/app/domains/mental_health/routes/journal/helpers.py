"""Helpers and background reflection analysis for journal routes."""
from __future__ import annotations

import logging
from typing import Optional

from sqlalchemy import select

from app.core.llm import generate_response
from app.database import AsyncSessionLocal
from app.domains.mental_health.models import JournalEntry, JournalReflectionPoint
from app.domains.mental_health.schemas.journal import JournalReflectionPointCreate
from app.domains.mental_health.services.journal_affective import (
    infer_dominance_from_content as _infer_dominance_from_content,
)

logger = logging.getLogger(__name__)


def _normalize_tags(raw_tags: list[str]) -> list[str]:
    seen: set[str] = set()
    normalized: list[str] = []
    for raw_tag in raw_tags:
        tag = raw_tag.strip()
        if not tag:
            continue
        key = tag.lower()
        if key in seen:
            continue
        seen.add(key)
        normalized.append(tag)
    return normalized


async def analyze_journal_entry_for_insights(
    user_id: int,
    journal_entry_id: int,
    journal_content: str,
    valence: Optional[float],
    arousal: Optional[float],
) -> None:
    """Run best-effort post-save analysis (reflection + inferred dominance)."""
    async with AsyncSessionLocal() as db:
        logger.info(
            "Starting AI analysis for journal entry ID: %s (user=%s)",
            journal_entry_id,
            user_id,
        )

        result = await db.execute(
            select(JournalEntry).where(
                JournalEntry.id == journal_entry_id,
                JournalEntry.user_id == user_id,
            )
        )
        journal_entry = result.scalar_one_or_none()
        if journal_entry is None:
            logger.warning(
                "Skipping journal analysis because entry %s for user %s was not found",
                journal_entry_id,
                user_id,
            )
            return

        reflection_text: Optional[str] = None
        inferred_dominance = _infer_dominance_from_content(journal_content, valence, arousal)

        if inferred_dominance is not None:
            journal_entry.inferred_dominance = inferred_dominance
            db.add(journal_entry)

        try:
            system_prompt_for_reflection = """
You are a compassionate AI assistant. Your role is to gently analyze the following journal entry.
Identify 1-2 potential underlying emotional themes, recurring patterns, or core beliefs that the user might be expressing, possibly related to unresolved feelings or past experiences.
Frame your observations as gentle, open-ended questions or soft reflections that could encourage deeper self-understanding.
DO NOT diagnose, give advice, or use clinical jargon. Focus on empathy and curiosity.
Example observations:
- "It sounds like there's a strong feeling of 'not being good enough' that comes up in different situations. I wonder where that might stem from?"
- "There's a recurring theme of seeking external validation. What might it feel like to find that validation from within?"
- "You mentioned a memory from childhood. How do you feel that experience might be echoing in your present feelings?"
Keep the reflection concise (1-2 sentences).
"""
            history = [{"role": "user", "content": journal_content}]
            ai_reflection_text = await generate_response(
                history=history,
                model="gemini_google",
                system_prompt=system_prompt_for_reflection,
                max_tokens=512,
                temperature=0.5,
            )
            if ai_reflection_text and not ai_reflection_text.startswith("Error:"):
                reflection_text = ai_reflection_text.strip()
        except Exception as exc:  # pragma: no cover - best effort background path
            logger.warning(
                "Journal reflection generation failed for entry %s: %s",
                journal_entry_id,
                exc,
            )

        if reflection_text:
            reflection_data = JournalReflectionPointCreate(
                journal_entry_id=journal_entry_id,
                user_id=user_id,
                reflection_text=reflection_text,
            )
            db.add(JournalReflectionPoint(**reflection_data.model_dump()))

        if not db.new and not db.dirty:
            return

        try:
            await db.commit()
            logger.info(
                "Journal analysis persisted for entry %s (dominance=%s, reflection=%s)",
                journal_entry_id,
                inferred_dominance,
                bool(reflection_text),
            )
        except Exception as exc:  # pragma: no cover - best effort background path
            await db.rollback()
            logger.error(
                "Error persisting journal analysis for entry %s: %s",
                journal_entry_id,
                exc,
                exc_info=True,
            )
