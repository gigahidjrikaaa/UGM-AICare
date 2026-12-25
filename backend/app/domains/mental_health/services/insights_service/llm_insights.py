"""LLM-powered insights generation using Gemini."""
from __future__ import annotations

import json
import logging
from datetime import datetime
from typing import Any

from app.core import llm

from .analytics import generate_template_summary
from .constants import INSIGHTS_GEMINI_MODEL

logger = logging.getLogger(__name__)


def _strip_json_fences(response_text: str) -> str:
    if "```json" in response_text:
        json_start = response_text.find("```json") + 7
        json_end = response_text.find("```", json_start)
        return response_text[json_start:json_end].strip()
    if "```" in response_text:
        json_start = response_text.find("```") + 3
        json_end = response_text.find("```", json_start)
        return response_text[json_start:json_end].strip()
    return response_text


async def generate_llm_insights(
    *,
    total_count: int,
    high_risk_count: int,
    trending_topics: list[dict[str, Any]],
    sentiment_data: dict[str, Any],
    severity_distribution: dict[str, int],
    period_start: datetime,
    period_end: datetime,
) -> dict[str, Any]:
    """Generate LLM-powered insights using Gemini."""
    high_risk_pct = (high_risk_count / total_count * 100) if total_count > 0 else 0
    avg_sentiment = sentiment_data.get("avg_sentiment", 0.0)
    avg_risk = sentiment_data.get("avg_risk", 0.0)

    topics_summary = (
        ", ".join([f"{t['topic']} ({t['count']})" for t in trending_topics[:5]])
        if trending_topics
        else "No trending topics identified"
    )
    severity_summary = (
        ", ".join([f"{level}: {count}" for level, count in severity_distribution.items()])
        if severity_distribution
        else "No severity data"
    )
    period_days = (period_end - period_start).days

    prompt = f"""You are an expert mental health analytics specialist for a university counseling system. 
Analyze the following aggregated, k-anonymized mental health assessment data and provide actionable insights for administrators.

**IMPORTANT:** All data has been aggregated and anonymized to protect student privacy. You are analyzing population-level trends, NOT individual students.

**Report Period:** {period_start.strftime('%Y-%m-%d')} to {period_end.strftime('%Y-%m-%d')} ({period_days} days)

**Aggregated Statistics:**
- Total Assessments: {total_count}
- High/Critical Risk Cases: {high_risk_count} ({high_risk_pct:.1f}%)
- Average Sentiment Score: {avg_sentiment:.2f} (scale 0-1, higher is better)
- Average Risk Score: {avg_risk:.2f} (scale 0-1, lower is better)
- Severity Distribution: {severity_summary}

**Trending Topics (Top 5):**
{topics_summary}

**Your Task:**
Generate a comprehensive analysis in JSON format with three components:

1. **summary** (2-4 sentences): A professional, actionable summary for administrators. Highlight key findings, concerning trends, and overall mental health climate. Be specific with numbers.

2. **patterns** (array of 3-5 patterns): Identify emerging patterns or trends. Each pattern should have:
   - "title": Short descriptive title
   - "description": What the pattern indicates
   - "severity": "low", "medium", or "high"
   - "trend": "increasing", "stable", or "decreasing" (based on the data)

3. **recommendations** (array of 3-5 actionable items): Specific recommendations for administrators. Each should have:
   - "title": Short action title
   - "description": Detailed recommendation
   - "priority": "low", "medium", or "high"
   - "category": "intervention", "resource", "communication", or "monitoring"

**Guidelines:**
- Be objective and evidence-based
- Avoid alarmist language while being direct about concerns
- Focus on actionable insights, not generic advice
- Consider university counseling context (exam periods, academic stress, etc.)
- If data shows positive trends, acknowledge them

**Output ONLY valid JSON (no markdown, no explanation):**
```json
{{
  "summary": "Your professional summary here...",
  "patterns": [
    {{"title": "...", "description": "...", "severity": "...", "trend": "..."}}
  ],
  "recommendations": [
    {{"title": "...", "description": "...", "priority": "...", "category": "..."}}
  ]
}}
```"""

    try:
        response_text = await llm.generate_gemini_response_with_fallback(
            history=[{"role": "user", "content": prompt}],
            model=INSIGHTS_GEMINI_MODEL,
            max_tokens=2048,
            temperature=0.2,
            system_prompt=None,
            json_mode=True,
        )
        analysis = json.loads(_strip_json_fences(response_text))

        if not isinstance(analysis.get("summary"), str):
            analysis["summary"] = generate_template_summary(
                total_count, high_risk_count, trending_topics, sentiment_data
            )
        if not isinstance(analysis.get("patterns"), list):
            analysis["patterns"] = []
        if not isinstance(analysis.get("recommendations"), list):
            analysis["recommendations"] = []

        return analysis
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse Gemini JSON response: {e}")
        raise
    except Exception as e:
        logger.error(f"Gemini API call failed: {e}")
        raise
