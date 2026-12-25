"""Surveys admin & user routes package."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_admin_user

from .admin_crud import (
    create_survey,
    delete_survey,
    get_survey,
    get_surveys,
    router as admin_crud_router,
    update_survey,
    upsert_survey_questions,
)
from .admin_responses import (
    export_survey_responses_csv,
    get_survey_analytics,
    get_survey_responses,
    router as admin_responses_router,
)
from .schemas import (
    SurveyAnswerCreate,
    SurveyAnswerResponse,
    SurveyCreate,
    SurveyQuestionCreate,
    SurveyQuestionResponse,
    SurveyQuestionUpsert,
    SurveyResponseCreate,
    SurveyResponseModel,
    SurveySubmissionResponse,
    SurveyUpdate,
    _normalize_options,
)
from .user_routes import get_active_survey, submit_survey_response, user_router

router = APIRouter(
    tags=["Admin - Surveys"],
    dependencies=[Depends(get_admin_user)],
)
router.include_router(admin_crud_router, prefix="/api/v1/admin/surveys")
router.include_router(admin_responses_router, prefix="/api/v1/admin/surveys")

__all__ = [
    "router",
    "user_router",
    "_normalize_options",
    "SurveyQuestionCreate",
    "SurveyCreate",
    "SurveyUpdate",
    "SurveyQuestionUpsert",
    "SurveyQuestionResponse",
    "SurveyResponseModel",
    "SurveyAnswerResponse",
    "SurveySubmissionResponse",
    "SurveyAnswerCreate",
    "SurveyResponseCreate",
    "get_surveys",
    "create_survey",
    "get_survey",
    "update_survey",
    "delete_survey",
    "get_survey_responses",
    "get_active_survey",
    "submit_survey_response",
    "upsert_survey_questions",
    "get_survey_analytics",
    "export_survey_responses_csv",
]
