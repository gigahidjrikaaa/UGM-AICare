"""Admin CRUD endpoints for surveys and survey questions."""
from __future__ import annotations

import logging
from typing import Dict, List, Set

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, desc, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.domains.mental_health.models import Survey, SurveyAnswer, SurveyQuestion

from .schemas import (
    SurveyCreate,
    SurveyQuestionUpsert,
    SurveyResponseModel,
    SurveyUpdate,
    _normalize_options,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("", response_model=List[SurveyResponseModel])
async def get_surveys(db: AsyncSession = Depends(get_async_db)):
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .order_by(desc(Survey.created_at))
    )
    return result.scalars().all()


@router.post("", response_model=SurveyResponseModel, status_code=status.HTTP_201_CREATED)
async def create_survey(survey_data: SurveyCreate, db: AsyncSession = Depends(get_async_db)):
    db_survey = Survey(
        title=survey_data.title,
        description=survey_data.description,
        category=survey_data.category,
    )
    db.add(db_survey)
    await db.commit()
    await db.refresh(db_survey)

    for question_data in survey_data.questions:
        payload = question_data.dict()
        options = _normalize_options(payload["question_type"], payload.get("options"))
        db_question = SurveyQuestion(
            survey_id=db_survey.id,
            question_text=payload["question_text"],
            question_type=payload["question_type"],
            options=options,
        )
        db.add(db_question)

    await db.commit()
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.id == db_survey.id)
    )
    return result.scalar_one()


@router.get("/{survey_id}", response_model=SurveyResponseModel)
async def get_survey(survey_id: int, db: AsyncSession = Depends(get_async_db)):
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.id == survey_id)
    )
    survey = result.scalar_one_or_none()
    if not survey:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Survey not found")
    return survey


@router.put("/{survey_id}", response_model=SurveyResponseModel)
async def update_survey(
    survey_id: int,
    survey_data: SurveyUpdate,
    db: AsyncSession = Depends(get_async_db),
):
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.id == survey_id)
    )
    db_survey = result.scalar_one_or_none()
    if not db_survey:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Survey not found")

    update_data = survey_data.dict(exclude_unset=True)
    if "is_active" in update_data and update_data["is_active"] is True:
        try:
            await db.execute(update(Survey).where(Survey.id != survey_id).values(is_active=False))
        except Exception as exc:
            logger.error("Error deactivating other surveys while activating %s: %s", survey_id, exc)
    for key, value in update_data.items():
        setattr(db_survey, key, value)

    db.add(db_survey)
    await db.commit()
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.id == survey_id)
    )
    return result.scalar_one()


@router.delete("/{survey_id}", status_code=status.HTTP_200_OK)
async def delete_survey(survey_id: int, db: AsyncSession = Depends(get_async_db)):
    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.id == survey_id)
    )
    db_survey = result.scalar_one_or_none()
    if not db_survey:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Survey not found")

    await db.delete(db_survey)
    await db.commit()
    return {"detail": "deleted"}


@router.put("/{survey_id}/questions/bulk", response_model=SurveyResponseModel)
async def upsert_survey_questions(
    survey_id: int,
    questions: List[SurveyQuestionUpsert],
    db: AsyncSession = Depends(get_async_db),
):
    """Replace survey questions with provided set (create/update/delete missing)."""
    result = await db.execute(select(Survey).filter(Survey.id == survey_id))
    survey = result.scalar_one_or_none()
    if not survey:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Survey not found")

    result = await db.execute(select(SurveyQuestion).filter(SurveyQuestion.survey_id == survey_id))
    existing_list: List[SurveyQuestion] = list(result.scalars().all())
    existing_by_id: Dict[int, SurveyQuestion] = {
        q.id: q for q in existing_list if q.id is not None
    }

    incoming_ids: Set[int] = set(q.id for q in questions if q.id is not None)  # type: ignore

    delete_ids = [
        q.id for q in existing_list if q.id is not None and q.id not in incoming_ids
    ]
    if delete_ids:
        await db.execute(
            delete(SurveyAnswer).where(SurveyAnswer.question_id.in_(delete_ids))
        )
        await db.execute(
            delete(SurveyQuestion).where(SurveyQuestion.id.in_(delete_ids))
        )

    for item in questions:
        normalized_options = _normalize_options(item.question_type, item.options)
        if item.id and item.id in existing_by_id:
            db_q = existing_by_id[item.id]
            db_q.question_text = item.question_text
            db_q.question_type = item.question_type
            db_q.options = normalized_options
            db.add(db_q)
        else:
            db_q = SurveyQuestion(
                survey_id=survey_id,
                question_text=item.question_text,
                question_type=item.question_type,
                options=normalized_options,
            )
            db.add(db_q)

    await db.commit()

    result = await db.execute(
        select(Survey)
        .options(selectinload(Survey.questions))
        .filter(Survey.id == survey_id)
    )
    updated = result.scalar_one_or_none()
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Survey not found after update",
        )
    return updated
