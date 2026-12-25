"""Testing endpoints for admin panel - simulate users and conversations."""
from __future__ import annotations

from fastapi import APIRouter

from .chat_simulation import (
    router as chat_simulation_router,
    simulate_full_user_flow,
    simulate_real_chat,
)
from .conversation_simulation import (
    router as conversation_simulation_router,
    simulate_conversation,
)
from .diagnostics import get_backend_logs, router as diagnostics_router, run_autopilot_replay
from .helpers import _SEVERITY_MAP, _tail_lines, _tail_text_lines, load_rq_data
from .rq1_eval import batch_test_scenarios, router as rq1_eval_router
from .rq2_rq3_eval import (
    generate_coaching_responses,
    router as rq2_rq3_eval_router,
    validate_orchestration,
    verify_privacy_preservation,
)
from .schemas import (
    AutopilotReplayRequest,
    AutopilotReplayResponse,
    BatchTestRequest,
    BatchTestResponse,
    ConversationMessage,
    CreateTestUserRequest,
    CreateTestUserResponse,
    DeleteTestDataRequest,
    DeleteTestDataResponse,
    FullUserFlowSimulationRequest,
    FullUserFlowSimulationResponse,
    ListTestUsersResponse,
    LogTailResponse,
    SeedDatabaseRequest,
    SeedDatabaseResponse,
    SeedScreeningProfilesRequest,
    SeedScreeningProfilesResponse,
    SimulateConversationRequest,
    SimulateConversationResponse,
    SimulateRealChatRequest,
    SimulateRealChatResponse,
)
from .seeders import router as seeders_router, seed_database, seed_screening_profiles
from .users_crud import (
    create_test_user,
    delete_test_data,
    list_test_users,
    router as users_crud_router,
)

router = APIRouter(tags=["Admin - Testing"], prefix="/testing")
router.include_router(diagnostics_router)
router.include_router(users_crud_router)
router.include_router(seeders_router)
router.include_router(chat_simulation_router)
router.include_router(conversation_simulation_router)
router.include_router(rq1_eval_router)
router.include_router(rq2_rq3_eval_router)

__all__ = [
    "router",
    "_SEVERITY_MAP",
    "load_rq_data",
    "_tail_lines",
    "_tail_text_lines",
    "CreateTestUserRequest",
    "CreateTestUserResponse",
    "SeedDatabaseRequest",
    "SeedDatabaseResponse",
    "SeedScreeningProfilesRequest",
    "SeedScreeningProfilesResponse",
    "SimulateConversationRequest",
    "SimulateRealChatRequest",
    "ConversationMessage",
    "SimulateConversationResponse",
    "SimulateRealChatResponse",
    "FullUserFlowSimulationRequest",
    "FullUserFlowSimulationResponse",
    "ListTestUsersResponse",
    "DeleteTestDataRequest",
    "DeleteTestDataResponse",
    "BatchTestRequest",
    "BatchTestResponse",
    "LogTailResponse",
    "AutopilotReplayResponse",
    "AutopilotReplayRequest",
    "get_backend_logs",
    "run_autopilot_replay",
    "create_test_user",
    "seed_database",
    "seed_screening_profiles",
    "list_test_users",
    "delete_test_data",
    "simulate_real_chat",
    "simulate_full_user_flow",
    "simulate_conversation",
    "batch_test_scenarios",
    "validate_orchestration",
    "generate_coaching_responses",
    "verify_privacy_preservation",
]
