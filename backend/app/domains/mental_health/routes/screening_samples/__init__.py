"""User-facing screening endpoints package."""
from __future__ import annotations

from fastapi import APIRouter

from .instruments_routes import (
    get_my_instrument_history,
    list_formal_instruments,
    router as instruments_router,
    submit_formal_instrument,
)
from .samples_and_consent import (
    get_my_insights,
    get_my_screening_samples,
    get_my_trajectory,
    router as samples_consent_router,
    set_personalization_consent,
    set_self_report_consent,
    submit_self_report,
)
from .schemas import (
    ConsentRequest,
    ConsentResponse,
    DimensionSampleOut,
    InsightItem,
    InsightsResponse,
    InstrumentHistoryResponse,
    InstrumentItemOut,
    InstrumentListResponse,
    InstrumentOptionOut,
    InstrumentOut,
    InstrumentSubmissionOut,
    InstrumentSubmitRequest,
    InstrumentSubmitResponse,
    PersonalizationConsentRequest,
    PersonalizationConsentResponse,
    SelfReportRequest,
    SelfReportResponse,
    TrajectoryAggregateOut,
    TrajectoryPointOut,
    TrajectoryResponse,
)

router = APIRouter(prefix="/api/v1/screening", tags=["Screening"])
router.include_router(samples_consent_router)
router.include_router(instruments_router)

__all__ = [
    "router",
    "DimensionSampleOut",
    "SelfReportRequest",
    "SelfReportResponse",
    "ConsentRequest",
    "ConsentResponse",
    "InsightItem",
    "InsightsResponse",
    "PersonalizationConsentRequest",
    "PersonalizationConsentResponse",
    "TrajectoryPointOut",
    "TrajectoryAggregateOut",
    "TrajectoryResponse",
    "InstrumentOptionOut",
    "InstrumentItemOut",
    "InstrumentOut",
    "InstrumentListResponse",
    "InstrumentSubmissionOut",
    "InstrumentHistoryResponse",
    "InstrumentSubmitRequest",
    "InstrumentSubmitResponse",
    "get_my_screening_samples",
    "get_my_trajectory",
    "submit_self_report",
    "set_self_report_consent",
    "get_my_insights",
    "set_personalization_consent",
    "list_formal_instruments",
    "get_my_instrument_history",
    "submit_formal_instrument",
]
