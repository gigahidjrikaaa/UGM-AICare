"""Centralized FastAPI API router registration."""
from __future__ import annotations

from fastapi import FastAPI

from app.agents.cma.router import router as cma_router
from app.agents.ia.router import router as ia_router
from app.agents.sta.router import router as sta_router
from app.agents.tca.router import router as tca_router
from app.domains.mental_health.routes import (
    agents,
    agents_command,
    agents_graph,
    aika_stream,
    appointments,
    chat,
    clinical_analytics_routes,
    counselor,
    feedback,
    intervention_plans,
    journal,
    journal_prompts,
    langgraph_analytics,
    peer as peer_support_routes,
    peer_messaging,
    proactive_messages,
    quests,
    safety_triage,
    screening_samples,
    session_events,
    summary,
    surveys,
    user_sse,
)
from app.domains.mental_health.routes.email_inbound import router as email_inbound_router
from app.routes import (
    admin,
    auth,
    health,
    internal,
    link_did,
    link_ocid,
    onboarding,
    profile,
    proof,
    system,
)
from app.routes.admin import analytics as admin_analytics
from app.routes.admin import counselors as admin_counselors
from app.routes.admin import insights as admin_insights
from app.startup import startup_log


def register_routers(app: FastAPI) -> None:
    """Attach all domain, agent, admin, and health routers to the FastAPI app."""
    startup_log("Including API routers...")

    app.include_router(auth.router)
    app.include_router(chat.router)
    app.include_router(feedback.router)
    app.include_router(link_did.router)
    app.include_router(link_ocid.router)

    app.include_router(journal.router)
    app.include_router(journal_prompts.router)
    app.include_router(internal.router)
    app.include_router(session_events.session_event_router)
    app.include_router(summary.activity_router)
    app.include_router(summary.user_data_router)
    app.include_router(profile.router)
    app.include_router(onboarding.router)
    app.include_router(proof.router)
    app.include_router(quests.router)
    app.include_router(admin_counselors.router, prefix="/api/v1")
    app.include_router(counselor.router, prefix="/api/v1")
    app.include_router(admin.router)
    app.include_router(admin_insights.router)
    app.include_router(admin_analytics.router)
    app.include_router(agents.router)
    app.include_router(agents_command.router)
    app.include_router(agents_graph.router)
    app.include_router(langgraph_analytics.router)
    app.include_router(safety_triage.router)
    app.include_router(system.router)
    app.include_router(sta_router)
    app.include_router(tca_router)
    app.include_router(cma_router)
    app.include_router(ia_router)
    app.include_router(aika_stream.router, prefix="/api/v1")
    app.include_router(intervention_plans.router)
    app.include_router(proactive_messages.router, prefix="/api/v1")
    app.include_router(user_sse.router, prefix="/api/v1")
    app.include_router(peer_support_routes.router, prefix="/api/v1")
    app.include_router(peer_messaging.router, prefix="/api/v1")
    app.include_router(email_inbound_router, prefix="/api/v1")
    app.include_router(appointments.router)
    app.include_router(surveys.router)
    app.include_router(surveys.user_router)
    app.include_router(screening_samples.router)
    app.include_router(clinical_analytics_routes.router)
    app.include_router(health.router)
