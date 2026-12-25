"""Pydantic schemas for user-facing screening samples and formal instruments."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class DimensionSampleOut(BaseModel):
    dimension: str
    current_score: float
    protective_score: float
    net_score: float
    instrument: Optional[str] = None
    normalized_score: float
    source: str
    created_at: datetime


class SelfReportRequest(BaseModel):
    phq2: Optional[List[int]] = Field(None, description="Two PHQ-2 items, each 0-3")
    gad2: Optional[List[int]] = Field(None, description="Two GAD-2 items, each 0-3")


class SelfReportResponse(BaseModel):
    recorded: bool
    result: dict


class ConsentRequest(BaseModel):
    granted: bool


class ConsentResponse(BaseModel):
    consent_self_report: bool


class InsightItem(BaseModel):
    intervention_key: str
    label: str
    n: int
    improved: int
    improvement_rate: float


class InsightsResponse(BaseModel):
    interventions: List[InsightItem]
    self_report_consent: bool
    personalization_consent: bool


class PersonalizationConsentRequest(BaseModel):
    granted: bool


class PersonalizationConsentResponse(BaseModel):
    consent_personalization: bool


class TrajectoryPointOut(BaseModel):
    date: str
    value: float = Field(..., description="0-4 risk scale (conversation level or 4*total/max)")
    kind: str = Field(..., description="'conversation_risk' or 'formal_screening'")
    label: str
    severity_band: Optional[str] = None
    instrument: Optional[str] = None


class TrajectoryAggregateOut(BaseModel):
    direction: str
    delta: float
    slope_per_week: float
    n: int


class TrajectoryResponse(BaseModel):
    points: List[TrajectoryPointOut]
    trajectory: TrajectoryAggregateOut


class InstrumentOptionOut(BaseModel):
    value: int
    label: str


class InstrumentItemOut(BaseModel):
    text: str
    is_crisis_item: bool


class InstrumentOut(BaseModel):
    code: str
    name: str
    dimension: str
    timeframe: str
    options: List[InstrumentOptionOut]
    items: List[InstrumentItemOut]
    disclaimer: str
    reference: str


class InstrumentListResponse(BaseModel):
    instruments: List[InstrumentOut]


class InstrumentSubmissionOut(BaseModel):
    id: int
    instrument: str
    total_score: int
    max_score: int
    normalized_score: float
    severity_band: str
    severity_label: str
    crisis_flag: bool
    created_at: datetime


class InstrumentHistoryResponse(BaseModel):
    submissions: List[InstrumentSubmissionOut]


class InstrumentSubmitRequest(BaseModel):
    responses: List[int] = Field(description="One 0-3 answer per instrument item")


class InstrumentSubmitResponse(BaseModel):
    recorded: bool
    result: dict
