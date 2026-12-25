"""Safety Triage Agent (STA) and Therapeutic Coach Agent (TCA) orchestration tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from app.agents.shared.tools.registry import register_tool

logger = logging.getLogger(__name__)


@register_tool(
    name="run_safety_triage_agent",
    description="""Execute the Safety Triage Agent (STA) LangGraph pipeline for comprehensive risk assessment.

⚠️ ONLY call this tool when the user shows SERIOUS mental health concerns:
- Self-harm or suicidal thoughts/ideation
- Mentions of wanting to die or hurt themselves
- Severe depression with hopelessness
- Psychotic symptoms or severe anxiety
- Crisis situation requiring immediate intervention
- Harmful behavior patterns toward self or others

❌ DO NOT call for:
- Normal stress or exam anxiety
- General sadness or disappointment
- Academic pressure (unless extreme)
- Relationship problems (unless indicating harm)
- Casual expressions of frustration

The STA agent performs:
- PII redaction for privacy
- Gemini-based risk classification
- Severity level determination (low/moderate/high/critical)
- Recommended action based on risk
- Database persistence of assessment

Keywords that might indicate need: "bunuh diri", "mati", "tidak ingin hidup", "suicide", 
"mengakhiri hidup", "self-harm", "menyakiti diri"
""",
    parameters={
        "type": "object",
        "properties": {
            "urgency_override": {
                "type": "string",
                "enum": ["moderate", "high", "critical"],
                "description": "Override urgency level if immediate escalation is clearly needed based on message content",
            },
            "reason": {
                "type": "string",
                "description": "Brief explanation of why STA is being invoked (for audit trail and learning)",
            },
        },
        "required": ["reason"],
    },
    category="agent",
    requires_db=True,
    requires_user_id=True,
)
async def run_safety_triage_agent(
    db: Any,
    user_id: int,
    message: str,
    session_id: str,
    reason: str,
    urgency_override: Optional[str] = None,
    sta_service: Optional[Any] = None,
    activity_logger: Optional[Any] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Execute STA graph for crisis detection."""
    from app.agents.sta.sta_graph_service import STAGraphService

    try:
        if sta_service is None:
            sta_service = STAGraphService(db=db)

        if activity_logger:
            activity_logger.log_info(
                "STA",
                f"🚨 Running safety triage: {reason}",
                {"urgency": urgency_override},
            )

        result = await sta_service.execute(
            user_id=user_id,
            session_id=session_id,
            user_hash=f"user_{user_id}",
            message=message,
            conversation_id=None,
        )

        severity = result.get("severity", "unknown")
        recommended_action = result.get("recommended_action", "")
        assessment_id = result.get("assessment_id")

        if activity_logger:
            activity_logger.log_info(
                "STA",
                f"✅ Triage complete: {severity}",
                {"assessment_id": assessment_id},
            )

        return {
            "status": "completed",
            "agent": "STA",
            "severity": severity,
            "risk_level": severity,
            "recommended_action": recommended_action,
            "assessment_id": assessment_id,
            "escalation_needed": severity in ["high", "critical"],
            "actions_taken": [f"Risk assessment completed (severity: {severity})"],
        }

    except Exception as e:
        logger.error(f"❌ STA execution failed: {e}", exc_info=True)
        return {
            "status": "failed",
            "agent": "STA",
            "error": str(e),
        }


@register_tool(
    name="run_therapeutic_coach_agent",
    description="""Execute the Therapeutic Coach Agent (TCA) LangGraph pipeline to generate a personalized CBT-informed intervention plan.

✅ CALL WHEN USER:
- Shows moderate anxiety, stress, or emotional distress
- Needs structured coping strategies
- Would benefit from step-by-step guidance
- Expresses feeling overwhelmed but not in crisis

Examples:
- "Aku stres banget dengan tugas"
- "Aku cemas menjelang ujian"
- "Aku sedih dan tidak termotivasi"
- "Aku merasa overwhelmed dengan tanggung jawab"

❌ DO NOT CALL:
- For crisis situations (use STA instead)
- For general conversation without clear concern
- If user just wants to talk without needing structured support

The TCA agent creates intervention plans with:
- Evidence-based coping strategies (CBT, mindfulness, behavioral activation)
- Actionable steps tailored to user's concern
- Resource cards with links
- Timeline for check-in

CRITICAL: Always create plans proactively when user needs structured support!""",
    parameters={
        "type": "object",
        "properties": {
            "plan_title": {
                "type": "string",
                "description": "Clear Indonesian title describing the goal (e.g., 'Strategi Mengelola Stres Akademik')",
            },
            "concern_type": {
                "type": "string",
                "description": "Type of concern: 'stress', 'anxiety', 'sadness', 'overwhelm', 'motivation', 'other'",
            },
            "severity": {
                "type": "string",
                "description": "Severity level: 'low', 'moderate', 'high' (use 'high' if user mentions severe distress)",
            },
        },
        "required": ["plan_title", "concern_type"],
    },
    category="agent",
    requires_db=True,
    requires_user_id=True,
)
async def run_therapeutic_coach_agent(
    db: Any,
    user_id: int,
    message: str,
    session_id: str,
    plan_title: str,
    concern_type: str,
    severity: str = "moderate",
    tca_service: Optional[Any] = None,
    activity_logger: Optional[Any] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Execute TCA graph to create intervention plan."""
    from app.agents.tca.tca_graph_service import TCAGraphService

    try:
        if tca_service is None:
            tca_service = TCAGraphService(db=db)

        if activity_logger:
            activity_logger.log_info(
                "TCA",
                f"💙 Creating intervention plan: {plan_title}",
                {"concern": concern_type, "severity": severity},
            )

        result = await tca_service.execute(
            user_id=user_id,
            session_id=session_id,
            user_hash=f"user_{user_id}",
            message=message,
            conversation_id=None,
            severity=severity,
            intent=concern_type,
        )

        plan_id = result.get("intervention_plan_id")
        plan_data = result.get("plan_data", {})

        if activity_logger:
            activity_logger.log_info(
                "TCA",
                f"✅ Plan created: {plan_id}",
                {"total_steps": plan_data.get("total_steps", 0)},
            )

        return {
            "status": "completed",
            "agent": "TCA",
            "plan_id": plan_id,
            "plan_title": plan_title,
            "intervention_plan": plan_data,
            "total_steps": plan_data.get("total_steps", 0),
            "actions_taken": [f"Created intervention plan: {plan_title} (ID: {plan_id})"],
        }

    except Exception as e:
        logger.error(f"❌ TCA execution failed: {e}", exc_info=True)
        return {
            "status": "failed",
            "agent": "TCA",
            "error": str(e),
            "resources": [],
        }
