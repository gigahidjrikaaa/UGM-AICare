"""TCA LangGraph state machine builder and cached accessor."""
from __future__ import annotations

from langgraph.graph import END, StateGraph
from langgraph.graph.state import CompiledStateGraph

from app.agents.graph_state import TCAState

from .generation_node import generate_plan_node
from .persistence_node import persist_plan_node
from .triage_nodes import (
    determine_intervention_type_node,
    ingest_triage_signal_node,
    safety_review_node,
)


def _build_tca_graph() -> CompiledStateGraph:
    """Build and compile the TCA LangGraph state machine.

    Graph structure:
        START -> ingest_triage_signal -> determine_intervention_type ->
        safety_review -> generate_plan -> persist_plan -> END
    """
    workflow = StateGraph(TCAState)

    workflow.add_node("ingest_triage_signal", ingest_triage_signal_node)
    workflow.add_node("determine_intervention_type", determine_intervention_type_node)
    workflow.add_node("generate_plan", generate_plan_node)
    workflow.add_node("safety_review", safety_review_node)
    workflow.add_node("persist_plan", persist_plan_node)

    workflow.set_entry_point("ingest_triage_signal")
    workflow.add_edge("ingest_triage_signal", "determine_intervention_type")
    workflow.add_edge("determine_intervention_type", "safety_review")
    workflow.add_edge("safety_review", "generate_plan")
    workflow.add_edge("generate_plan", "persist_plan")
    workflow.add_edge("persist_plan", END)

    return workflow.compile()


_tca_graph: CompiledStateGraph | None = None


def get_tca_graph() -> CompiledStateGraph:
    """Return the cached TCA compiled graph, building it on first call."""
    global _tca_graph
    if _tca_graph is None:
        _tca_graph = _build_tca_graph()
    return _tca_graph
