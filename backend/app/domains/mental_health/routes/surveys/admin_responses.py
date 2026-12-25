"""Admin survey response listing, analytics, and CSV export endpoints."""
from __future__ import annotations

import csv
from io import StringIO
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.domains.mental_health.models import (
    Survey,
    SurveyAnswer,
    SurveyQuestion,
    SurveyResponse,
)

from .schemas import SurveyAnswerResponse, SurveySubmissionResponse

router = APIRouter()


@router.get("/{survey_id}/responses", response_model=List[SurveySubmissionResponse])
async def get_survey_responses(survey_id: int, db: AsyncSession = Depends(get_async_db)):
    result = await db.execute(
        select(SurveyResponse)
        .filter(SurveyResponse.survey_id == survey_id)
        .order_by(desc(SurveyResponse.created_at))
    )
    responses = result.scalars().all()

    response_models = []
    for response in responses:
        ans_result = await db.execute(
            select(SurveyAnswer.id, SurveyQuestion.question_text, SurveyAnswer.answer_text)
            .join(SurveyQuestion)
            .filter(SurveyAnswer.response_id == response.id)
        )
        answers = ans_result.all()
        response_models.append(
            SurveySubmissionResponse(
                id=response.id,
                user_id=response.user_id,
                created_at=response.created_at,
                answers=[
                    SurveyAnswerResponse(
                        id=a.id,
                        question_text=a.question_text,
                        answer_text=a.answer_text,
                    )
                    for a in answers
                ],
            )
        )
    return response_models


@router.get("/{survey_id}/analytics")
async def get_survey_analytics(
    survey_id: int,
    db: AsyncSession = Depends(get_async_db),
):
    """Return simple analytics summary for a survey."""
    total_res_q = await db.execute(
        select(func.count(SurveyResponse.id)).filter(SurveyResponse.survey_id == survey_id)
    )
    total_responses = int(total_res_q.scalar() or 0)

    qres = await db.execute(select(SurveyQuestion).filter(SurveyQuestion.survey_id == survey_id))
    questions: List[SurveyQuestion] = list(qres.scalars().all())

    per_question: List[Dict[str, Any]] = []
    for q in questions:
        ares = await db.execute(
            select(SurveyAnswer.answer_text)
            .join(SurveyResponse, SurveyAnswer.response_id == SurveyResponse.id)
            .filter(SurveyResponse.survey_id == survey_id, SurveyAnswer.question_id == q.id)
        )
        answers = [row[0] for row in ares.all()]

        summary: Dict[str, Any] = {
            "question_id": q.id,
            "question_text": q.question_text,
            "question_type": q.question_type,
        }
        if q.question_type == "multiple-choice":
            counts: Dict[str, int] = {}
            for a in answers:
                if a is None:
                    continue
                counts[a] = counts.get(a, 0) + 1
            summary["counts"] = counts
        elif q.question_type == "rating":
            values: List[int] = []
            for a in answers:
                try:
                    values.append(int(str(a).strip()))
                except Exception:
                    continue
            hist: Dict[str, int] = {}
            for v in values:
                key = str(v)
                hist[key] = hist.get(key, 0) + 1
            avg = (sum(values) / len(values)) if values else None
            summary["histogram"] = hist
            summary["average"] = avg
        else:
            summary["responses"] = len(answers)
        per_question.append(summary)

    return {"survey_id": survey_id, "total_responses": total_responses, "questions": per_question}


@router.get("/{survey_id}/responses/export")
async def export_survey_responses_csv(
    survey_id: int,
    db: AsyncSession = Depends(get_async_db),
):
    """Export responses as CSV."""
    sres = await db.execute(select(Survey).filter(Survey.id == survey_id))
    if not sres.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Survey not found")

    rows = await db.execute(
        select(
            SurveyResponse.id,
            SurveyResponse.user_id,
            SurveyResponse.created_at,
            SurveyAnswer.question_id,
            SurveyQuestion.question_text,
            SurveyAnswer.answer_text,
        )
        .join(SurveyAnswer, SurveyAnswer.response_id == SurveyResponse.id)
        .join(SurveyQuestion, SurveyAnswer.question_id == SurveyQuestion.id)
        .filter(SurveyResponse.survey_id == survey_id)
        .order_by(SurveyResponse.created_at.desc())
    )
    data = rows.all()

    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["response_id", "user_id", "created_at", "question_id", "question_text", "answer_text"]
    )
    for r in data:
        writer.writerow([r[0], r[1], r[2].isoformat() if r[2] else "", r[3], r[4], r[5]])
    csv_text = buf.getvalue()
    headers = {"Content-Disposition": f"attachment; filename=survey_{survey_id}_responses.csv"}
    return Response(content=csv_text, media_type="text/csv", headers=headers)
