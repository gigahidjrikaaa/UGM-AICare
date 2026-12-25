"""Pydantic request and response schemas for LangGraph agent graph endpoints."""
from __future__ import annotations

from typing import Any, Dict, List

from pydantic import BaseModel, Field


class STAGraphRequest(BaseModel):
    """Request payload for STA graph execution."""

    user_id: int = Field(..., description="User database ID")
    session_id: str = Field(..., description="Session identifier")
    user_hash: str = Field(..., description="Anonymized user identifier")
    message: str = Field(..., description="User message to analyze")
    conversation_id: int | None = Field(None, description="Optional conversation ID")


class RiskAssessment(BaseModel):
    """Risk assessment output from STA."""

    risk_level: int = Field(..., description="Risk level 0-3")
    risk_score: float = Field(..., description="Normalized risk score 0.0-1.0")
    severity: str = Field(..., description="Severity: low/moderate/high/critical")
    intent: str = Field(..., description="Detected user intent")
    next_step: str = Field(..., description="Routing decision: tca/cma/end")


class STAGraphResponse(BaseModel):
    """Response from STA graph execution."""

    success: bool = Field(..., description="Whether execution succeeded without errors")
    execution_id: str = Field(..., description="Unique execution tracking ID")
    execution_path: List[str] = Field(..., description="List of nodes executed")
    risk_assessment: RiskAssessment
    triage_assessment_id: int | None = Field(None, description="Database ID of triage assessment")
    errors: List[str] = Field(default_factory=list, description="Errors encountered during execution")
    execution_time_ms: float | None = Field(None, description="Total execution time in milliseconds")


class SCAGraphRequest(BaseModel):
    """Request payload for TCA graph execution."""

    user_id: int = Field(..., description="User database ID")
    session_id: str = Field(..., description="Session identifier")
    user_hash: str = Field(..., description="Anonymized user identifier")
    message: str = Field(..., description="User message for coaching")
    conversation_id: int | None = Field(None, description="Optional conversation ID")
    severity: str = Field(..., description="Risk severity from STA (low/moderate/high/critical)")
    intent: str = Field(..., description="Detected intent from STA")
    triage_assessment_id: int | None = Field(None, description="Database ID of triage assessment")


class SCAGraphResponse(BaseModel):
    """Response from TCA graph execution."""

    success: bool = Field(..., description="Whether execution succeeded without errors")
    execution_id: str = Field(..., description="Unique execution tracking ID")
    execution_path: List[str] = Field(..., description="List of nodes executed")
    intervention_type: str | None = Field(None, description="Type of intervention plan")
    intervention_plan_id: int | None = Field(None, description="Database ID of intervention plan")
    plan_persisted: bool = Field(False, description="Whether plan was saved to database")
    errors: List[str] = Field(default_factory=list, description="Errors encountered during execution")
    execution_time_ms: float | None = Field(None, description="Total execution time in milliseconds")


class SDAGraphRequest(BaseModel):
    """Request payload for CMA graph execution."""

    user_id: int = Field(..., description="User database ID")
    session_id: str = Field(..., description="Session identifier")
    user_hash: str = Field(..., description="Anonymized user identifier")
    message: str = Field(..., description="User message triggering escalation")
    conversation_id: int | None = Field(None, description="Optional conversation ID")
    severity: str = Field(..., description="Risk severity from STA (must be 'high' or 'critical')")
    intent: str = Field(..., description="Detected intent from STA")
    risk_score: float = Field(..., description="Numerical risk score from STA (0.0-1.0)")
    triage_assessment_id: int | None = Field(None, description="Database ID of triage assessment")


class SDAGraphResponse(BaseModel):
    """Response from CMA graph execution."""

    success: bool = Field(..., description="Whether execution succeeded without errors")
    execution_id: str = Field(..., description="Unique execution tracking ID")
    execution_path: List[str] = Field(..., description="List of nodes executed")
    case_created: bool = Field(False, description="Whether case was created")
    case_id: int | None = Field(None, description="Database ID of created case")
    case_severity: str | None = Field(None, description="Case severity level")
    sla_breach_at: str | None = Field(None, description="ISO timestamp when SLA will breach")
    assigned_to: str | None = Field(None, description="Counsellor assignment info")
    errors: List[str] = Field(default_factory=list, description="Errors encountered during execution")
    execution_time_ms: float | None = Field(None, description="Total execution time in milliseconds")


class IAGraphRequest(BaseModel):
    """Request payload for IA graph execution."""

    question_id: str = Field(..., description="ID of allow-listed analytics question")
    start_date: str = Field(..., description="Query start date (ISO format)")
    end_date: str = Field(..., description="Query end date (ISO format)")
    user_hash: str = Field(..., description="Anonymized analyst identifier")


class IAGraphResponse(BaseModel):
    """Response from IA graph execution."""

    success: bool = Field(..., description="Whether execution succeeded without errors")
    execution_id: str = Field(..., description="Unique execution tracking ID")
    execution_path: List[str] = Field(..., description="List of nodes executed")
    query_validated: bool = Field(..., description="Whether query parameters passed validation")
    consent_validated: bool = Field(..., description="Whether consent was validated")
    privacy_enforced: bool = Field(..., description="Whether privacy safeguards were applied")
    query_completed: bool = Field(..., description="Whether analytics query completed")
    result: Dict[str, Any] | None = Field(None, description="Analytics query results with privacy metadata")
    interpretation: str | None = Field(None, description="Natural language interpretation of results")
    trends: List[Dict[str, Any]] | None = Field(None, description="Identified patterns and trends")
    summary: str | None = Field(None, description="Executive summary of key findings")
    recommendations: List[Dict[str, Any]] | None = Field(None, description="Actionable recommendations for admins")
    pdf_url: str | None = Field(None, description="URL to downloadable PDF report")
    privacy_metadata: Dict[str, Any] = Field(
        default_factory=lambda: {"k_value": 5, "epsilon_used": 0.0, "delta_used": 0.0},
        description="Privacy safeguard metadata",
    )
    query_name: str = Field(default="", description="Name of the executed query")
    errors: List[str] = Field(default_factory=list, description="Errors encountered")
    execution_time_ms: float | None = Field(None, description="Total execution time in milliseconds")
