"""User-facing survey endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import Survey, SurveyAnswer, SurveyResponse
from app.models import User

from .schemas import SurveyResponseCreate, SurveyResponseModel

user_router = APIRouter(
    prefix="/api/v1/surveys",
    tags=["Surveys"],
    dependencies=[Depends(get_current_active_user)],
)


@user_router.get("/active", response_model=SurveyResponseModel)
async def get_active_survey(db: AsyncSession = Depends(get_async_db)):
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.is_active == True)
        .order_by(desc(Survey.created_at))
    )
    survey = result.scalars().first()
    if not survey:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active survey found")
    return survey


@user_router.post("/{survey_id}/responses", status_code=status.HTTP_201_CREATED)
async def submit_survey_response(
    survey_id: int,
    response_data: SurveyResponseCreate,
    db: AsyncSession = Depends(get_async_db),
    user: User = Depends(get_current_active_user),
):
    db_response = SurveyResponse(survey_id=survey_id, user_id=user.id)
    db.add(db_response)
    await db.commit()
    await db.refresh(db_response)

    for answer_data in response_data.answers:
        db_answer = SurveyAnswer(response_id=db_response.id, **answer_data.dict())
        db.add(db_answer)

    await db.commit()
