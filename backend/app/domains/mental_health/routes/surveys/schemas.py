"""Pydantic schemas and option normalization helpers for survey routes."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional, Union

from pydantic import BaseModel


def _normalize_options(question_type: str, raw: Optional[Any]) -> Optional[dict]:
    """Ensure options are stored as JSON-compatible dicts."""
    if question_type == "rating":
        payload = raw or {}
        scale = payload.get("scale", {}) if isinstance(payload, dict) else {}
        min_v = scale.get("min", 1)
        max_v = scale.get("max", 5)
        if not isinstance(min_v, int) or not isinstance(max_v, int) or min_v >= max_v:
            min_v, max_v = 1, 5
        return {"scale": {"min": int(min_v), "max": int(max_v)}}

    if question_type == "multiple-choice":
        if isinstance(raw, dict) and "choices" in raw:
            choices = raw.get("choices")
        else:
            choices = raw
        cleaned = [str(choice) for choice in choices] if isinstance(choices, list) else []
        return {"choices": cleaned} if cleaned else None

    if isinstance(raw, dict):
        return raw

    return None


class SurveyQuestionCreate(BaseModel):
    question_text: str
    question_type: str
    options: Optional[Union[List[str], Dict[str, Any]]] = None


class SurveyCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    questions: List[SurveyQuestionCreate]


class SurveyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    is_active: Optional[bool] = None


class SurveyQuestionUpsert(BaseModel):
    id: Optional[int] = None
    question_text: str
    question_type: str
    options: Optional[Union[List[str], Dict[str, Any]]] = None


class SurveyQuestionResponse(BaseModel):
    id: int
    question_text: str
    question_type: str
    options: Optional[Union[List[str], Dict[str, Any]]] = None

    class Config:
        from_attributes = True


class SurveyResponseModel(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    questions: List[SurveyQuestionResponse]

    class Config:
        from_attributes = True


class SurveyAnswerResponse(BaseModel):
    id: int
    question_text: str
    answer_text: str

    class Config:
        from_attributes = True


class SurveySubmissionResponse(BaseModel):
    id: int
    user_id: int
    created_at: datetime
    answers: List[SurveyAnswerResponse]

    class Config:
        from_attributes = True


class SurveyAnswerCreate(BaseModel):
    question_id: int
    answer_text: str


class SurveyResponseCreate(BaseModel):
    answers: List[SurveyAnswerCreate]
