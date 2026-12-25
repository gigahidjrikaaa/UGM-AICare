"""CMA LangGraph state machine builder and cached accessor."""
from __future__ import annotations

from langgraph.graph import END, StateGraph
from langgraph.graph.state import CompiledStateGraph

from app.agents.graph_state import CMAState

from .assignment import auto_assign_node
from .case_nodes import (
    calculate_sla_node,
    create_case_node,
    ingest_escalation_node,
    notify_counsellor_node,
)
from .scheduling import schedule_appointment_node


def _build_cma_graph() -> CompiledStateGraph:
    """Build and compile the CMA LangGraph state machine.

    Graph structure:
        START -> ingest_escalation -> create_case -> calculate_sla ->
        auto_assign -> schedule_appt -> notify_counsellor -> END
    """
    workflow = StateGraph(CMAState)

    workflow.add_node("ingest_escalation", ingest_escalation_node)
    workflow.add_node("create_case", create_case_node)
    workflow.add_node("calculate_sla", calculate_sla_node)
    workflow.add_node("auto_assign", auto_assign_node)
    workflow.add_node("schedule_appt", schedule_appointment_node)
    workflow.add_node("notify_counsellor", notify_counsellor_node)

    workflow.set_entry_point("ingest_escalation")
    workflow.add_edge("ingest_escalation", "create_case")
    workflow.add_edge("create_case", "calculate_sla")
    workflow.add_edge("calculate_sla", "auto_assign")
    workflow.add_edge("auto_assign", "schedule_appt")
    workflow.add_edge("schedule_appt", "notify_counsellor")
    workflow.add_edge("notify_counsellor", END)

    return workflow.compile()  # type: ignore[return-value]


_cma_graph: CompiledStateGraph | None = None


def get_cma_graph() -> CompiledStateGraph:
    """Return the cached CMA compiled graph, building it on first call."""
    global _cma_graph
    if _cma_graph is None:
        _cma_graph = _build_cma_graph()
    return _cma_graph
