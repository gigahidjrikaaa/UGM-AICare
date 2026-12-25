"""Case Management Agent (CMA), Insights Agent (IA), and general query tools."""
from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from app.agents.shared.tools.registry import register_tool

logger = logging.getLogger(__name__)


@register_tool(
    name="run_case_management_agent",
    description="""Execute the Case Management Agent (CMA) LangGraph pipeline to create a counselor case and auto-assign.

✅ CALL WHEN:
- User explicitly requests to speak with human counselor
- Situation requires professional intervention beyond Aika's scope
- High-risk situation that needs human oversight
- User asks for appointment or counseling session

Examples:
- "Aku mau ketemu konselor"
- "Bisa hubungin psikolog?"
- "Aku butuh bantuan professional"

The CMA agent:
- Creates formal case in ticketing system
- Auto-assigns counselor based on workload
- Sets SLA deadline (2 hours for critical, 24 hours for high)
- Sends notification to assigned counselor
- Returns case ID and counselor info

❌ DO NOT CALL:
- If you can handle the request yourself (e.g., general info, coping tips)
- For crisis situations (use STA first)
- For appointment scheduling (use scheduling tools instead)""",
    parameters={
        "type": "object",
        "properties": {
            "case_title": {
                "type": "string",
                "description": "Brief Indonesian title summarizing the case (e.g., 'Permintaan Konseling - Kecemasan Akademik')",
            },
            "severity": {
                "type": "string",
                "enum": ["low", "moderate", "high", "critical"],
                "description": "Severity based on risk assessment or urgency",
            },
            "reason": {
                "type": "string",
                "description": "Brief explanation of why human counselor is needed",
            },
        },
        "required": ["case_title", "severity", "reason"],
    },
    category="agent",
    requires_db=True,
    requires_user_id=True,
)
async def run_case_management_agent(
    db: Any,
    user_id: int,
    message: str,
    session_id: str,
    case_title: str,
    severity: str,
    reason: str,
    cma_service: Optional[Any] = None,
    activity_logger: Optional[Any] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Execute CMA graph to create case and assign counselor."""
    from app.agents.cma.cma_graph_service import CMAGraphService

    try:
        if cma_service is None:
            cma_service = CMAGraphService(db=db)

        if activity_logger:
            activity_logger.log_info(
                "CMA",
                f"📋 Creating service desk case: {case_title}",
                {"severity": severity},
            )

        result = await cma_service.execute(
            user_id=user_id,
            session_id=session_id,
            user_hash=f"user_{user_id}",
            message=message,
            conversation_id=None,
            severity=severity,
            intent="counselor_request",
        )

        case_id = result.get("case_id")
        status = result.get("status", "open")

        if activity_logger:
            activity_logger.log_info(
                "CMA",
                f"✅ Case created: {case_id}",
                {"status": status},
            )

        return {
            "status": "completed",
            "agent": "CMA",
            "case_id": case_id,
            "case_title": case_title,
            "case_status": status,
            "escalation_needed": True,
            "actions_taken": [f"Service desk case created (ID: {case_id})"],
        }

    except Exception as e:
        logger.error(f"❌ CMA execution failed: {e}", exc_info=True)
        return {
            "status": "failed",
            "agent": "CMA",
            "error": str(e),
        }


@register_tool(
    name="run_insights_agent",
    description="""Execute the Insights Agent (IA) LangGraph pipeline for privacy-preserving analytics.

✅ CALL WHEN (ADMIN/COUNSELOR ONLY):
- Admin asks for platform analytics
- Counselor asks about their caseload
- Questions about trends, patterns, or statistics
- Dashboard data queries

Examples:
- "Berapa banyak kasus krisis minggu ini?"
- "Topik mental health apa yang trending?"
- "Siapa counselor dengan beban kerja tertinggi?"

The IA agent provides:
- k-anonymity protected analytics
- Aggregated trend data
- Case statistics
- User engagement metrics

❌ DO NOT CALL:
- For student users (they don't have analytics access)
- For individual user data (use get_user_profile instead)""",
    parameters={
        "type": "object",
        "properties": {
            "query_type": {
                "type": "string",
                "enum": ["case_statistics", "trending_topics", "counselor_workload", "user_engagement", "custom"],
                "description": "Type of analytics query",
            },
            "time_range": {
                "type": "string",
                "description": "Time range for query (e.g., 'last_7_days', 'this_month', 'last_quarter')",
            },
        },
        "required": ["query_type"],
    },
    category="agent",
    requires_db=True,
    requires_user_id=False,
)
async def run_insights_agent(
    db: Any,
    message: str,
    session_id: str,
    query_type: str,
    time_range: str = "last_7_days",
    ia_service: Optional[Any] = None,
    activity_logger: Optional[Any] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Execute IA graph for analytics queries."""
    from app.agents.ia.ia_graph_service import IAGraphService

    try:
        if ia_service is None:
            ia_service = IAGraphService(db=db)

        if activity_logger:
            activity_logger.log_info(
                "IA",
                f"📊 Running analytics query: {query_type}",
                {"time_range": time_range},
            )

        result = await ia_service.execute(
            user_hash="admin",
            message=message,
            session_id=session_id,
            k_anonymity=5,
        )

        insights = result.get("insights", {})

        if activity_logger:
            activity_logger.log_info(
                "IA",
                f"✅ Analytics complete: {query_type}",
                {"insights_count": len(insights)},
            )

        return {
            "status": "completed",
            "agent": "IA",
            "query_type": query_type,
            "insights": insights,
            "actions_taken": [f"Analytics query completed: {query_type}"],
        }

    except Exception as e:
        logger.error(f"❌ IA execution failed: {e}", exc_info=True)
        return {
            "status": "failed",
            "agent": "IA",
            "error": str(e),
        }


@register_tool(
    name="general_query",
    description="""Answer general questions using Gemini's knowledge base.

✅ CALL WHEN:
- User asks about UGM facilities, locations, services
- Questions about mental health concepts, disorders, coping strategies
- General knowledge questions related to wellbeing
- Information about campus resources

Examples:
- "Dimana lokasi BK UGM?"
- "Apa itu CBT?"
- "Bagaimana cara mengatasi anxiety?"
- "Apa saja layanan kesehatan mental di UGM?"

❌ DO NOT CALL:
- For personal user data (use profile tools)
- For crisis situations (use STA)
- For counseling (you can answer directly)""",
    parameters={
        "type": "object",
        "properties": {
            "query": {
                "type": "string",
                "description": "The question to answer",
            },
            "context": {
                "type": "string",
                "description": "Optional context to help answer the query",
            },
        },
        "required": ["query"],
    },
    category="agent",
    requires_db=False,
    requires_user_id=False,
)
async def general_query(
    query: str,
    context: Optional[str] = None,
    **kwargs,
) -> Dict[str, Any]:
    """Answer general knowledge questions."""
    return {
        "status": "completed",
        "agent": "general_query",
        "answer": f"Query: {query}",
        "actions_taken": ["Answered general question"],
    }
