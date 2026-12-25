"""Pydantic request and response schemas for counselor routes."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class CounselorAgentDecisionItem(BaseModel):
    id: int
    action_type: str
    policy_decision: Optional[str] = None
    risk_level: str
    status: str
    created_at: datetime
    executed_at: Optional[datetime] = None

    user_id: Optional[int] = None
    session_id: Optional[str] = None
    intent: Optional[str] = None
    next_step: Optional[str] = None
    agent_reasoning: Optional[str] = None

    chain_id: Optional[int] = None
    tx_hash: Optional[str] = None
    explorer_tx_url: Optional[str] = None

    attestation_record_id: Optional[int] = None
    attestation_status: Optional[str] = None
    attestation_last_error: Optional[str] = None
    attestation_tx_hash: Optional[str] = None
    attestation_schema: Optional[str] = None
    attestation_type: Optional[str] = None
    attestation_decision: Optional[str] = None
    attestation_feedback_redacted: Optional[str] = None


class CounselorAgentDecisionListResponse(BaseModel):
    items: list[CounselorAgentDecisionItem]
    total: int


class CounselorCaseAttestationResponse(BaseModel):
    found: bool
    record_id: Optional[int] = None
    status: Optional[str] = None
    schema: Optional[str] = None
    attestation_type: Optional[str] = None
    decision: Optional[str] = None
    feedback_redacted: Optional[str] = None
    tx_hash: Optional[str] = None
    chain_id: Optional[int] = None
    autopilot_action_id: Optional[int] = None
    created_at: Optional[str] = None
    processed_at: Optional[str] = None


class CounselorAlertSchema(BaseModel):
    id: str
    alert_type: str
    severity: str
    title: str
    message: str
    link: Optional[str] = None
    created_at: str
    expires_at: Optional[str] = None
    is_seen: bool
    seen_at: Optional[str] = None


class CounselorAlertListResponse(BaseModel):
    alerts: list[CounselorAlertSchema]
    total: int
    unread_count: int
    limit: int
    offset: int


class CounselorCaseStatusUpdate(BaseModel):
    """Request body for counselor case status update."""

    status: str = Field(..., description="New status: in_progress, resolved, closed")
    note: str | None = Field(None, description="Optional note explaining the change")
    resolution_notes: str | None = Field(
        None,
        description="Structured outcome for resolved transitions (how the case was resolved)",
    )


class CounselorNoteCreate(BaseModel):
    """Request body for creating a counselor case note."""

    note: str = Field(..., min_length=1, max_length=5000)
