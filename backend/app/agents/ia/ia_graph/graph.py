"""IA LangGraph state machine builder and cached accessor."""
from __future__ import annotations

from langgraph.graph import END, StateGraph
from langgraph.graph.state import CompiledStateGraph

from app.agents.graph_state import IAState

from .collection_nodes import (
    apply_k_anonymity_node,
    execute_analytics_node,
    ingest_query_node,
    validate_consent_node,
)
from .intelligence_nodes import export_pdf_node, interpret_results_node


def _build_ia_graph() -> CompiledStateGraph:
    """Build and compile the IA (Insights Agent) StateGraph."""
    workflow = StateGraph(IAState)

    workflow.add_node("ingest_query", ingest_query_node)
    workflow.add_node("validate_consent", validate_consent_node)
    workflow.add_node("apply_k_anonymity", apply_k_anonymity_node)
    workflow.add_node("execute_analytics", execute_analytics_node)

    workflow.add_node("interpret_results", interpret_results_node)
    workflow.add_node("export_pdf", export_pdf_node)

    workflow.set_entry_point("ingest_query")
    workflow.add_edge("ingest_query", "validate_consent")
    workflow.add_edge("validate_consent", "apply_k_anonymity")
    workflow.add_edge("apply_k_anonymity", "execute_analytics")

    workflow.add_edge("execute_analytics", "interpret_results")
    workflow.add_edge("interpret_results", "export_pdf")
    workflow.add_edge("export_pdf", END)

    return workflow.compile()


_ia_graph: CompiledStateGraph | None = None


def get_ia_graph() -> CompiledStateGraph:
    """Return the cached IA compiled graph, building it on first call."""
    global _ia_graph
    if _ia_graph is None:
        _ia_graph = _build_ia_graph()
    return _ia_graph
