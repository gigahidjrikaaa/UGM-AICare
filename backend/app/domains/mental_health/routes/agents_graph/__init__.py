"""LangGraph agent execution endpoints package."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_admin_user

from .cma_ia_routes import (
    execute_ia_graph,
    execute_sda_graph,
    ia_graph_health,
    router as cma_ia_router,
    sda_graph_health,
)
from .schemas import (
    IAGraphRequest,
    IAGraphResponse,
    RiskAssessment,
    SCAGraphRequest,
    SCAGraphResponse,
    SDAGraphRequest,
    SDAGraphResponse,
    STAGraphRequest,
    STAGraphResponse,
)
from .sta_tca_routes import (
    execute_sca_graph,
    execute_sta_graph,
    router as sta_tca_router,
    sca_graph_health,
    sta_graph_health,
)

router = APIRouter(
    prefix="/api/v1/agents/graph",
    tags=["Agent Graphs (LangGraph)"],
    dependencies=[Depends(get_admin_user)],
)
router.include_router(sta_tca_router)
router.include_router(cma_ia_router)

__all__ = [
    "router",
    "STAGraphRequest",
    "RiskAssessment",
    "STAGraphResponse",
    "SCAGraphRequest",
    "SCAGraphResponse",
    "SDAGraphRequest",
    "SDAGraphResponse",
    "IAGraphRequest",
    "IAGraphResponse",
    "execute_sta_graph",
    "sta_graph_health",
    "execute_sca_graph",
    "sca_graph_health",
    "execute_sda_graph",
    "sda_graph_health",
    "execute_ia_graph",
    "ia_graph_health",
]
