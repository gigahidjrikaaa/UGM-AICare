"""Pydantic request and response schemas for admin testing endpoints."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class CreateTestUserRequest(BaseModel):
    """Request to create a test user."""

    email: Optional[EmailStr] = None
    name: str = Field(..., min_length=1, max_length=100)
    role: str = Field(default="user", pattern="^(user|counselor|admin)$")
    university: Optional[str] = "Universitas Gadjah Mada"
    major: Optional[str] = None
    year_of_study: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = "Yogyakarta"
    specialties: Optional[List[str]] = None
    schedule: Optional[Dict] = None


class CreateTestUserResponse(BaseModel):
    """Response with created user details."""

    user_id: int
    email: str
    name: str
    role: str
    created_at: str


class SeedDatabaseRequest(BaseModel):
    """Request to seed the database with test data."""

    users_count: int = Field(default=5, description="Number of student users to create")
    counselors_count: int = Field(default=2, description="Number of counselors to create")
    admins_count: int = Field(default=1, description="Number of admins to create")


class SeedDatabaseResponse(BaseModel):
    """Response after seeding."""

    users_created: int
    counselors_created: int
    admins_created: int
    details: List[str]


class SeedScreeningProfilesRequest(BaseModel):
    """Request to seed synthetic screening profiles for test users."""

    profiles_count: int = Field(default=12, ge=1, le=200)
    include_critical: bool = Field(default=True)
    requires_attention_ratio: float = Field(default=0.35, ge=0.0, le=1.0)


class SeedScreeningProfilesResponse(BaseModel):
    """Response after seeding synthetic screening profiles."""

    requested_profiles: int
    processed_profiles: int
    created_profiles: int
    updated_profiles: int
    risk_distribution: Dict[str, int]
    details: List[str]


class SimulateConversationRequest(BaseModel):
    """Request to simulate a conversation."""

    user_id: int
    messages: List[str] = Field(..., min_length=1, max_length=20, description="List of user messages")
    risk_level: Optional[str] = Field(None, pattern="^(low|med|high|critical)$")
    auto_classify: bool = Field(default=True, description="Automatically classify with STA")
    simulate_real_chat: bool = Field(
        default=False,
        description="Simulate real chat with AI responses via /chat endpoint",
    )


class SimulateRealChatRequest(BaseModel):
    """Request to simulate a real chat conversation."""

    user_id: int
    user_messages: List[str] = Field(
        ...,
        min_length=1,
        max_length=20,
        description="List of user messages to send sequentially",
    )
    enable_sta: bool = Field(default=True, description="Enable STA risk analysis in chat flow")
    enable_tca: bool = Field(default=True, description="Enable TCA intervention generation")


class ConversationMessage(BaseModel):
    """Single conversation message."""

    role: str
    content: str
    timestamp: str


class SimulateConversationResponse(BaseModel):
    """Response with conversation details."""

    conversation_id: str
    session_id: str
    user_id: int
    messages_created: int
    conversations_created: int
    classification: Optional[dict] = None
    case_created: Optional[bool] = None


class SimulateRealChatResponse(BaseModel):
    """Response from real chat simulation."""

    session_id: str
    user_id: int
    conversation_turns: int
    ai_responses: List[str]
    risk_assessment: Optional[Dict] = None
    intervention_generated: bool = False
    case_created: bool = False
    final_history: List[Dict[str, str]]
    agent_routing_log: Optional[List[str]] = None


class FullUserFlowSimulationRequest(BaseModel):
    """Request to run end-to-end user flow simulation in one API call."""

    user_id: int
    user_messages: List[str] = Field(..., min_length=1, max_length=20)
    enable_sta: bool = True
    enable_tca: bool = True


class FullUserFlowSimulationResponse(BaseModel):
    """Response for full flow simulation summary."""

    user_id: int
    session_id: str
    ai_responses: List[str]
    escalation_triggered: bool
    case_id: Optional[str] = None
    case_status: Optional[str] = None
    case_severity: Optional[str] = None
    assigned_counselor_id: Optional[int] = None
    assigned_counselor_user_id: Optional[int] = None
    assigned_counselor_name: Optional[str] = None
    counselor_can_see_case: bool = False
    counselor_case_page: str = "/counselor/cases"
    autopilot_actions: List[Dict[str, Any]] = Field(default_factory=list)
    notes: List[str] = Field(default_factory=list)


class ListTestUsersResponse(BaseModel):
    """Response with list of test users."""

    users: List[dict]
    total: int


class DeleteTestDataRequest(BaseModel):
    """Request to delete test data."""

    user_ids: Optional[List[int]] = Field(None, description="Specific user IDs to delete")
    delete_all_test_users: bool = Field(
        default=False,
        description="Delete all users with email containing 'test'",
    )
    delete_conversations: bool = Field(default=True, description="Also delete conversations")


class DeleteTestDataResponse(BaseModel):
    """Response after deleting test data."""

    users_deleted: int
    conversations_deleted: int
    messages_deleted: int


class BatchTestRequest(BaseModel):
    """Request to run a batch of scenarios for RQ verification."""

    scenarios: Optional[List[Dict[str, str]]] = Field(
        None,
        description="List of scenarios with 'id', 'input', 'expected_risk'",
    )
    rq1_eval_file: Optional[str] = Field(
        None,
        description="RQ1 evaluation file type (e.g., 'rq1') to load from disk",
    )


class BatchTestResponse(BaseModel):
    """Response for batch test."""

    total_tests: int
    passed: int
    failed: int
    results: List[Dict]
    metrics: Optional[Dict] = None


class LogTailResponse(BaseModel):
    """Response for backend log tail data."""

    log_file: str
    returned_lines: int
    total_lines: int
    lines: List[str]


class AutopilotReplayResponse(BaseModel):
    """Response for autopilot replay execution."""

    scenario: str
    parameters: Dict[str, Any]
    command: str
    exit_code: int
    stdout_tail: List[str]
    stderr_tail: List[str]
    artifact_path: str
    artifact: Optional[Dict] = None


class AutopilotReplayRequest(BaseModel):
    """Request parameters for autopilot replay scenario execution."""

    scenario: Literal["attestation_pipeline", "case_management", "mixed_operations"] = (
        "attestation_pipeline"
    )
    action_a_type: Optional[
        Literal["publish_attestation", "mint_badge", "create_checkin", "create_case"]
    ] = None
    action_a_risk: Optional[Literal["none", "low", "moderate", "high", "critical"]] = None
    action_b_type: Optional[
        Literal["publish_attestation", "mint_badge", "create_checkin", "create_case"]
    ] = None
    action_b_risk: Optional[Literal["none", "low", "moderate", "high", "critical"]] = None
    auto_approve: bool = True
    wait_timeout_seconds: Optional[int] = Field(default=None, ge=10, le=600)
    wait_interval_seconds: Optional[float] = Field(default=None, ge=0.2, le=10.0)
