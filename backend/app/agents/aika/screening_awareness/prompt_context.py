"""System-prompt and response enhancement helpers for screening awareness."""
from __future__ import annotations

import random
import sys
from typing import Dict, List, Optional, Tuple

from sqlalchemy.ext.asyncio import AsyncSession

from .profile_loader import ScreeningGapAnalysis
from .triggers import analyze_screening_gaps


def generate_screening_guidance(
    gap_analysis: ScreeningGapAnalysis,
    max_probes_per_session: int = 3,
) -> str:
    """Generate screening guidance to add to Aika's system prompt."""
    guidance_sections = []

    if gap_analysis.discordance_level != "none":
        discordance_text = f"""
## Unified Framework Awareness: Affective Discordance (INTERNAL)
**Discordance Level:** {gap_analysis.discordance_level}
**Reason:** {gap_analysis.discordance_reason}

**Instructions for Aika:**
"""
        if gap_analysis.discordance_level == "high":
            discordance_text += (
                "- CRITICAL: User's self-report is significantly more positive than detected sentiment. "
                "Possible crisis masking.\n"
                "- STRATEGY: Use validating, deep-probing questions to explore the 'underlying' feelings."
            )
        elif gap_analysis.discordance_level == "medium":
            discordance_text += (
                "- STRATEGY: Gentle Inquiry. Refer back to what THE USER themselves shared earlier and ask openly, "
                "without claiming to sense anything (e.g., 'Kamu bilang oke-oke aja — kemarin kamu cerita soal "
                "tumpukan tugas; sekarang masih terasa berat nggak?'). Never say you can feel/sense their burden, "
                "and never imply you see through them."
            )
        else:
            discordance_text += (
                "- STRATEGY: Silent Coaching. Be slightly more supportive/empathetic than usual, "
                "even if they claim to be fine."
            )

        guidance_sections.append(discordance_text)

    if gap_analysis.suggested_probe and gap_analysis.probes_this_session < max_probes_per_session:
        probe = gap_analysis.suggested_probe
        probe_text = random.choice(probe.probe_variations)

        gap_text = f"""
## Screening Awareness (Information Gap - INTERNAL)
**Dimension:** {probe.dimension.value}
**Goal:** {probe.information_goal}

**If natural, you may ask:** "{probe_text}"
"""
        guidance_sections.append(gap_text)

    if not guidance_sections:
        return ""

    header = "\n# INTERNAL SYSTEM GUIDANCE (DO NOT MENTION TO USER)\n"
    footer = """
**IMPORTANT RULES:**
1. Only follow this if it fits naturally - don't force it.
2. Maintain your persona as a genuine, non-clinical friend.
3. If they seem uncomfortable, back off immediately.
4. Never mention "screening", "assessment", or "discordance".
5. If they're in crisis, skip gathering info and focus on immediate safety.
"""
    return header + "\n".join(guidance_sections) + footer


async def enhance_response_with_probe(
    base_response: str,
    gap_analysis: ScreeningGapAnalysis,
    conversation_history: List[Dict[str, str]],
    preferred_model: Optional[str] = None,
) -> Tuple[str, bool]:
    """Enhance Aika's response with a natural screening probe if appropriate."""
    if not gap_analysis.suggested_probe:
        return base_response, False

    if base_response.rstrip().endswith("?"):
        return base_response, False

    from app.agents.shared.crisis_lexicon import has_crisis_signal

    if has_crisis_signal(base_response):
        return base_response, False

    probe = gap_analysis.suggested_probe
    probe_text = random.choice(probe.probe_variations)

    transitions = [
        "\n\nOh ya btw,",
        "\n\nBtw,",
        "\n\nOh iya,",
        "\n\nSekalian mau tanya,",
    ]
    transition = random.choice(transitions)

    if len(probe_text) < 80:
        enhanced = f"{base_response}{transition} {probe_text}"
        return enhanced, True

    return base_response, False


async def get_screening_aware_prompt_addition(
    db: AsyncSession,
    user_id: int,
    conversation_history: List[Dict[str, str]],
    current_message: str,
    session_id: Optional[str] = None,
) -> Tuple[str, ScreeningGapAnalysis]:
    """Get screening-aware addition to Aika's system prompt."""
    pkg = sys.modules.get(__package__) if __package__ else None
    analyze_fn = getattr(pkg, "analyze_screening_gaps", analyze_screening_gaps) if pkg else analyze_screening_gaps
    guidance_fn = getattr(pkg, "generate_screening_guidance", generate_screening_guidance) if pkg else generate_screening_guidance

    gap_analysis = await analyze_fn(
        db=db,
        user_id=user_id,
        conversation_history=conversation_history,
        current_message=current_message,
        session_id=session_id,
    )
    prompt_addition = guidance_fn(gap_analysis)
    return prompt_addition, gap_analysis
