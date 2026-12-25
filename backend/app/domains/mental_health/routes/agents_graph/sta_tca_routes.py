"""STA (Safety Triage Agent) and TCA (Therapeutic Coach Agent) graph endpoints."""
from __future__ import annotations

import logging
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.sta.sta_graph_service import STAGraphService
from app.agents.tca.tca_graph_service import TCAGraphService
from app.database import get_async_db

from .helpers import compute_execution_time_ms
from .schemas import (
    RiskAssessment,
    SCAGraphRequest,
    SCAGraphResponse,
    STAGraphRequest,
    STAGraphResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/sta/execute", response_model=STAGraphResponse, status_code=status.HTTP_200_OK)
async def execute_sta_graph(
    request: STAGraphRequest,
    db: AsyncSession = Depends(get_async_db),
) -> STAGraphResponse:
    """Execute Safety Triage Agent (STA) workflow via LangGraph."""
    try:
        service = STAGraphService(db)
        result = await service.execute(
            user_id=request.user_id,
            session_id=request.session_id,
            user_hash=request.user_hash,
            message=request.message,
            conversation_id=request.conversation_id,
        )
        return STAGraphResponse(
            success=len(result.get("errors", [])) == 0,
            execution_id=result.get("execution_id", "unknown"),
            execution_path=result.get("execution_path", []),
            risk_assessment=RiskAssessment(
                risk_level=result.get("risk_level", 0),
                risk_score=result.get("risk_score", 0.0),
                severity=result.get("severity", "low"),
                intent=result.get("intent", "unknown"),
                next_step=result.get("next_step", "end"),
            ),
            triage_assessment_id=result.get("triage_assessment_id"),
            errors=result.get("errors", []),
            execution_time_ms=compute_execution_time_ms(result),
        )
    except Exception as exc:
        logger.error("STA graph execution failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"STA graph execution failed: {str(exc)}",
        )


@router.get("/sta/health", status_code=status.HTTP_200_OK)
async def sta_graph_health() -> Dict[str, Any]:
    """Health check for STA graph endpoint."""
    return {
        "status": "healthy",
        "graph": "sta",
        "name": "Safety Triage Agent",
        "version": "1.0.0",
        "langgraph_enabled": True,
    }


@router.post("/tca/execute", response_model=SCAGraphResponse, status_code=status.HTTP_200_OK)
async def execute_sca_graph(
    request: SCAGraphRequest,
    db: AsyncSession = Depends(get_async_db),
) -> SCAGraphResponse:
    """Execute Therapeutic Coach Agent (TCA) workflow via LangGraph."""
    try:
        service = TCAGraphService(db)
        result = await service.execute(
            user_id=request.user_id,
            session_id=request.session_id,
            user_hash=request.user_hash,
            message=request.message,
            conversation_id=request.conversation_id,
            severity=request.severity,
            intent=request.intent,
            triage_assessment_id=request.triage_assessment_id,
        )
        return SCAGraphResponse(
            success=len(result.get("errors", [])) == 0,
            execution_id=result.get("execution_id", "unknown"),
            execution_path=result.get("execution_path", []),
            intervention_type=result.get("intervention_type"),
            intervention_plan_id=result.get("intervention_plan_id"),
            plan_persisted=result.get("intervention_plan_id") is not None,
            errors=result.get("errors", []),
            execution_time_ms=compute_execution_time_ms(result),
        )
    except Exception as exc:
        logger.error("TCA graph execution failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"TCA graph execution failed: {str(exc)}",
        )


@router.get("/tca/health", status_code=status.HTTP_200_OK)
async def sca_graph_health() -> Dict[str, Any]:
    """Health check for TCA graph endpoint."""
    return {
        "status": "healthy",
        "graph": "tca",
        "name": "Therapeutic Coach Agent",
        "version": "1.0.0",
        "langgraph_enabled": True,
        "intervention_types": ["calm_down", "break_down_problem", "general_coping"],
    }
