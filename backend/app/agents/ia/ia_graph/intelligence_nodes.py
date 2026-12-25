"""IA Phase 2 nodes: LLM interpretation and PDF report export."""
from __future__ import annotations

import logging
import sys
from datetime import datetime
from types import ModuleType

from app.agents.graph_state import IAState
from app.core.langfuse_config import trace_agent

logger = logging.getLogger(__name__)


def _pkg() -> ModuleType:
    """Resolve the ``ia_graph`` package dynamically for test monkeypatching."""
    return sys.modules[__package__]


@trace_agent("IA_InterpretResults")
async def interpret_results_node(state: IAState) -> IAState:
    """Node: Generate LLM interpretation of k-anonymized analytics results."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "ia:interpret_results", "ia")

    try:
        if (
            not state.get("ia_context", {}).get("query_completed")
            or not state.get("ia_context", {}).get("analytics_result")
        ):
            raise ValueError("Analytics results not available for interpretation")

        analytics = state.get("ia_context", {}).get("analytics_result", {})
        data = analytics.get("data", [])
        chart = analytics.get("chart", {})
        notes = analytics.get("notes", [])

        question_id = state.get("ia_context", {}).get("question_id", "")
        start_date = state.get("ia_context", {}).get("start_date")
        end_date = state.get("ia_context", {}).get("end_date")

        if not isinstance(start_date, datetime) or not isinstance(end_date, datetime):
            raise ValueError("Invalid date range for interpretation")

        interpreter = pkg.InsightsInterpreter()

        logger.info(f"IA generating interpretation for {len(data)} data points")
        interpretation_result = await interpreter.interpret_analytics(
            question_id=question_id,
            data=data,
            chart=chart,
            notes=notes,
            start_date=start_date,
            end_date=end_date,
        )

        state.setdefault("ia_context", {})["interpretation"] = interpretation_result.get(
            "interpretation", ""
        )
        state.setdefault("ia_context", {})["trends"] = interpretation_result.get("trends", [])
        state.setdefault("ia_context", {})["summary"] = interpretation_result.get("summary", "")
        state.setdefault("ia_context", {})["recommendations"] = interpretation_result.get(
            "recommendations", []
        )

        state.setdefault("execution_path", []).append("ia:interpret_results")
        state.setdefault("ia_context", {})["interpretation_completed"] = True

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "ia:interpret_results")

        logger.info(
            f"IA interpretation completed: {len(interpretation_result.get('trends', []))} trends, "
            f"{len(interpretation_result.get('recommendations', []))} recommendations"
        )

    except Exception as e:
        error_msg = f"Result interpretation failed: {str(e)}"
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)

        state.setdefault("ia_context", {})["interpretation"] = (
            "Interpretasi tidak tersedia saat ini."
        )
        state.setdefault("ia_context", {})["trends"] = []
        state.setdefault("ia_context", {})["summary"] = ""
        state.setdefault("ia_context", {})["recommendations"] = []

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "ia:interpret_results", error_msg)

    return state


@trace_agent("IA_ExportPDF")
async def export_pdf_node(state: IAState) -> IAState:
    """Node: Export comprehensive analytics report as PDF."""
    pkg = _pkg()
    execution_id = state.get("execution_id")
    if execution_id:
        pkg.execution_tracker.start_node(execution_id, "ia:export_pdf", "ia")

    try:
        from app.agents.ia.pdf_generator import generate_pdf_report

        pdf_url = generate_pdf_report(state)

        state.setdefault("ia_context", {})["pdf_url"] = pdf_url
        state.setdefault("execution_path", []).append("ia:export_pdf")

        if execution_id:
            pkg.execution_tracker.complete_node(execution_id, "ia:export_pdf")

        if pdf_url:
            logger.info(f"IA PDF export successful: {pdf_url}")
        else:
            logger.warning("IA PDF export returned None")

    except Exception as e:
        error_msg = f"PDF export failed: {str(e)}"
        logger.error(error_msg, exc_info=True)
        state.setdefault("errors", []).append(error_msg)
        state.setdefault("ia_context", {})["pdf_url"] = None

        if execution_id:
            pkg.execution_tracker.fail_node(execution_id, "ia:export_pdf", error_msg)

    return state
