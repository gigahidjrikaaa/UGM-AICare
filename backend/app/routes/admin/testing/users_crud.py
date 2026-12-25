"""Test user CRUD and test-data cleanup endpoints."""
from __future__ import annotations

import logging
import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models import Conversation, Message
from app.domains.mental_health.models.assessments import UserScreeningProfile
from app.models import User

from .schemas import (
    CreateTestUserRequest,
    CreateTestUserResponse,
    DeleteTestDataRequest,
    DeleteTestDataResponse,
    ListTestUsersResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/users", response_model=CreateTestUserResponse, status_code=status.HTTP_201_CREATED)
async def create_test_user(
    request: CreateTestUserRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> CreateTestUserResponse:
    """Create a test user with randomized data."""
    logger.info(f"Admin {admin_user.id} creating test user: {request.name}")

    if not request.email:
        random_suffix = secrets.token_hex(4)
        sanitized_name = request.name.lower().replace(" ", ".")
        request.email = f"{sanitized_name}.test.{random_suffix}@ugm.ac.id"

    result = await db.execute(select(User).where(User.email == request.email))
    existing_user = result.scalar_one_or_none()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User with email {request.email} already exists",
        )

    new_user = User(
        email=request.email,
        name=request.name,
        first_name=request.name.split()[0] if " " in request.name else request.name,
        last_name=(
            request.name.split()[-1]
            if " " in request.name and len(request.name.split()) > 1
            else None
        ),
        role=request.role,
        university=request.university,
        major=request.major,
        year_of_study=request.year_of_study,
        gender=request.gender,
        city=request.city,
        is_active=True,
        email_verified=True,
        created_at=datetime.now(),
        google_sub=f"test_{secrets.token_hex(16)}",
    )

    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    if request.role == "counselor" and request.specialties:
        logger.info(f"Counselor {new_user.id} specialties: {request.specialties}")

    logger.info(f"Test user created: ID={new_user.id}, Email={new_user.email}")

    return CreateTestUserResponse(
        user_id=new_user.id,
        email=new_user.email,
        name=new_user.name or "",
        role=new_user.role,
        created_at=(
            new_user.created_at.isoformat()
            if new_user.created_at
            else datetime.now().isoformat()
        ),
    )


@router.get("/users", response_model=ListTestUsersResponse)
async def list_test_users(
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> ListTestUsersResponse:
    """List all test users (emails containing 'test')."""
    logger.info(f"Admin {admin_user.id} requesting test users list")

    result = await db.execute(
        select(User).where(User.email.ilike("%test%")).order_by(User.created_at.desc())
    )
    users = result.scalars().all()

    users_data = [
        {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "university": user.university,
            "major": user.major,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        }
        for user in users
    ]

    return ListTestUsersResponse(users=users_data, total=len(users_data))


@router.delete("/cleanup", response_model=DeleteTestDataResponse)
async def delete_test_data(
    request: DeleteTestDataRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> DeleteTestDataResponse:
    """Delete test users and their associated data."""
    logger.warning(f"Admin {admin_user.id} deleting test data: {request.dict()}")

    users_deleted = 0
    conversations_deleted = 0
    messages_deleted = 0
    user_ids_to_delete = []

    if request.delete_all_test_users:
        result = await db.execute(select(User.id).where(User.email.ilike("%test%")))
        user_ids_to_delete = [row[0] for row in result.fetchall()]
    elif request.user_ids:
        user_ids_to_delete = request.user_ids

    if not user_ids_to_delete:
        return DeleteTestDataResponse(
            users_deleted=0,
            conversations_deleted=0,
            messages_deleted=0,
        )

    screening_result = await db.execute(
        select(UserScreeningProfile).where(
            UserScreeningProfile.user_id.in_(user_ids_to_delete)
        )
    )
    for profile in screening_result.scalars().all():
        await db.delete(profile)

    if request.delete_conversations:
        for user_id in user_ids_to_delete:
            conv_result = await db.execute(
                select(Conversation.session_id)
                .where(Conversation.user_id == user_id)
                .distinct()
            )
            session_ids = [row[0] for row in conv_result.fetchall()]

            conv_delete_result = await db.execute(
                select(Conversation).where(Conversation.user_id == user_id)
            )
            for conv in conv_delete_result.scalars().all():
                await db.delete(conv)
                conversations_deleted += 1

            for session_id in session_ids:
                msg_delete_result = await db.execute(
                    select(Message).where(Message.session_id == session_id)
                )
                for msg in msg_delete_result.scalars().all():
                    await db.delete(msg)
                    messages_deleted += 1

    for user_id in user_ids_to_delete:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user:
            await db.delete(user)
            users_deleted += 1

    await db.commit()

    logger.info(
        f"Test data deleted: users={users_deleted}, "
        f"conversations={conversations_deleted}, messages={messages_deleted}"
    )

    return DeleteTestDataResponse(
        users_deleted=users_deleted,
        conversations_deleted=conversations_deleted,
        messages_deleted=messages_deleted,
    )
