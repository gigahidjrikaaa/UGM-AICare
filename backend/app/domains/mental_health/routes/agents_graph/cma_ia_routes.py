"""CMA (Case Management Agent) and IA (Insights Agent) graph endpoints."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.cma.cma_graph_service import CMAGraphService
from app.agents.ia.ia_graph_service import IAGraphService
from app.database import get_async_db

from .helpers import compute_execution_time_ms
from .schemas import (
    IAGraphRequest,
    IAGraphResponse,
    SDAGraphRequest,
    SDAGraphResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/cma/execute", response_model=SDAGraphResponse, status_code=status.HTTP_200_OK)
async def execute_sda_graph(
    request: SDAGraphRequest,
    db: AsyncSession = Depends(get_async_db),
) -> SDAGraphResponse:
    """Execute Case Management Agent (CMA) workflow via LangGraph."""
    try:
        service = CMAGraphService(db)
        result = await service.execute(
            user_id=request.user_id,
            session_id=request.session_id,
            user_hash=request.user_hash,
            message=request.message,
            conversation_id=request.conversation_id,
            severity=request.severity,
            intent=request.intent,
            risk_score=request.risk_score,
            triage_assessment_id=request.triage_assessment_id,
        )
        return SDAGraphResponse(
            success=len(result.get("errors", [])) == 0,
            execution_id=result.get("execution_id", "unknown"),
            execution_path=result.get("execution_path", []),
            case_created=result.get("case_created", False),
            case_id=result.get("case_id"),
            case_severity=result.get("case_severity"),
            sla_breach_at=result.get("sla_breach_at"),
            assigned_to=result.get("assigned_to"),
            errors=result.get("errors", []),
            execution_time_ms=compute_execution_time_ms(result),
        )
    except ValueError as exc:
        logger.warning("Invalid CMA request: %s", exc)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except Exception as exc:
        logger.error("CMA graph execution failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"CMA graph execution failed: {str(exc)}",
        )


@router.get("/cma/health", status_code=status.HTTP_200_OK)
async def sda_graph_health() -> Dict[str, Any]:
    """Health check for CMA graph endpoint."""
    return {
        "status": "healthy",
        "graph": "cma",
        "name": "Case Management Agent",
        "version": "1.0.0",
        "langgraph_enabled": True,
        "supported_severities": ["high", "critical"],
        "sla_policies": {"critical": "1 hour", "high": "4 hours"},
    }


@router.post("/ia/execute", response_model=IAGraphResponse, status_code=status.HTTP_200_OK)
async def execute_ia_graph(
    request: IAGraphRequest,
    db: AsyncSession = Depends(get_async_db),
) -> IAGraphResponse:
    """Execute Insights Agent workflow for privacy-preserving analytics."""
    try:
        start_date = datetime.fromisoformat(request.start_date.replace("Z", "+00:00"))
        end_date = datetime.fromisoformat(request.end_date.replace("Z", "+00:00"))

        service = IAGraphService(db)
        result = await service.execute(
            question_id=request.question_id,
            start_date=start_date,
            end_date=end_date,
            user_hash=request.user_hash,
        )

        analytics_result = result.get("analytics_result", {})

        return IAGraphResponse(
            success=len(result.get("errors", [])) == 0,
            execution_id=result.get("execution_id", "unknown"),
            execution_path=result.get("execution_path", []),
            query_validated=result.get("query_validated", False),
            consent_validated=result.get("consent_validated", False),
            privacy_enforced=result.get("privacy_enforced", False),
            query_completed=result.get("query_completed", False),
            result=analytics_result,
            interpretation=result.get("interpretation"),
            trends=result.get("trends"),
            summary=result.get("summary"),
            recommendations=result.get("recommendations"),
            pdf_url=result.get("pdf_url"),
            privacy_metadata={
                "k_value": 5,
                "epsilon_used": (
                    analytics_result.get("differential_privacy_budget_used", 0.0)
                    if analytics_result
                    else 0.0
                ),
                "delta_used": (
                    analytics_result.get("dp_delta", 0.0) if analytics_result else 0.0
                ),
                "dp_enabled": (
                    bool(analytics_result.get("dp_enabled", False))
                    if analytics_result
                    else False
                ),
                "dp_budget_remaining": (
                    analytics_result.get("dp_budget_remaining")
                    if analytics_result
                    else None
                ),
            },
            errors=result.get("errors", []),
            execution_time_ms=compute_execution_time_ms(result),
        )
    except Exception as exc:
        logger.error("IA graph execution failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"IA graph execution failed: {str(exc)}",
        )


@router.get("/ia/health", status_code=status.HTTP_200_OK)
async def ia_graph_health() -> Dict[str, Any]:
    """Health check for IA graph endpoint."""
    return {
        "status": "healthy",
        "graph": "ia",
        "name": "Insights Agent",
        "version": "1.0.0",
        "langgraph_enabled": True,
        "privacy_features": [
            "k-anonymity",
            "allow-listed queries",
            "consent validation",
            "differential-privacy (Laplace, rolling epsilon budget)",
        ],
    }
