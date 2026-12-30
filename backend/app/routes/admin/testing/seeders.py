"""Synthetic database and screening profile seeding endpoints."""
from __future__ import annotations

import logging
import random
import secrets
from datetime import datetime, timedelta
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.dependencies import get_admin_user
from app.domains.mental_health.models.appointments import AppointmentType, Counselor
from app.domains.mental_health.models.assessments import UserScreeningProfile
from app.models import User

from .schemas import (
    SeedDatabaseRequest,
    SeedDatabaseResponse,
    SeedScreeningProfilesRequest,
    SeedScreeningProfilesResponse,
)
from .seed_data import (
    ADMIN_NAMES,
    CITIES,
    COUNSELOR_DATA,
    MAJORS,
    SCREENING_DIMENSIONS,
    SCREENING_SCORE_RANGES,
    STUDENT_NAMES,
    random_birth_date,
)

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/seed", response_model=SeedDatabaseResponse, status_code=status.HTTP_201_CREATED)
async def seed_database(
    request: SeedDatabaseRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> SeedDatabaseResponse:
    """Seed the database with comprehensive test data including users and counselors."""
    logger.info(f"Admin {admin_user.id} seeding database")

    created_details: List[str] = []

    for i in range(min(request.users_count, len(STUDENT_NAMES))):
        name = STUDENT_NAMES[i]
        random_suffix = secrets.token_hex(4)
        sanitized_name = name.lower().replace(" ", ".").replace(",", "").replace(".", "")
        email = f"{sanitized_name}.test.{random_suffix}@mail.ugm.ac.id"
        gender = "Male" if i % 2 == 0 else "Female"

        user = User(
            email=email,
            name=name,
            first_name=name.split()[0],
            last_name=name.split()[-1] if " " in name else None,
            role="user",
            university="Universitas Gadjah Mada",
            is_active=True,
            email_verified=True,
            created_at=datetime.now(),
            google_sub=f"test_{secrets.token_hex(16)}",
            date_of_birth=random_birth_date(2000, 2004),
            gender=gender,
            city=random.choice(CITIES),
            major=random.choice(MAJORS),
            year_of_study=str(random.randint(2021, 2024)),
            sentiment_score=random.uniform(-0.3, 0.7),
            wallet_address=f"0x{secrets.token_hex(20)}",
            profile_photo_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={email}",
            preferred_name=name.split()[0],
            pronouns="He/Him" if gender == "Male" else "She/Her",
            phone=f"+628{random.randint(1000000000, 9999999999)}",
            consent_data_sharing=True,
            consent_research=True,
            consent_emergency_contact=True,
        )
        db.add(user)
        created_details.append(f"Student: {name} ({email})")

    for i in range(min(request.counselors_count, len(COUNSELOR_DATA))):
        data = COUNSELOR_DATA[i]
        name = data["name"]
        random_suffix = secrets.token_hex(4)
        sanitized_name = name.lower().replace(" ", ".").replace(",", "").replace(".", "")[:20]
        email = f"{sanitized_name}.test.{random_suffix}@ugm.ac.id"
        gender = "Female" if any(x in name.lower() for x in ["ibu", "dr. sinta", "ratna"]) else "Male"

        user = User(
            email=email,
            name=name,
            first_name=name.split()[0],
            last_name=name.split()[-1] if " " in name else None,
            role="counselor",
            university="Universitas Gadjah Mada",
            is_active=True,
            email_verified=True,
            created_at=datetime.now(),
            google_sub=f"test_{secrets.token_hex(16)}",
            date_of_birth=random_birth_date(1975, 1990),
            gender=gender,
            city="Yogyakarta",
            profile_photo_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={email}",
            preferred_name=name.split()[0],
            pronouns="He/Him" if gender == "Male" else "She/Her",
            phone=f"+628{random.randint(1000000000, 9999999999)}",
            consent_data_sharing=True,
        )
        db.add(user)
        await db.flush()

        counselor = Counselor(
            user_id=user.id,
            name=name,
            specialization=data["specialization"],
            image_url=user.profile_photo_url,
            is_available=True,
            bio=data["bio"],
            education=data["education"],
            certifications=data["certifications"],
            years_of_experience=data["years_of_experience"],
            languages=data["languages"],
            availability_schedule=data["availability_schedule"],
            consultation_fee=data["consultation_fee"],
            rating=data["rating"],
            total_reviews=data["total_reviews"],
        )
        db.add(counselor)
        created_details.append(
            f"Counselor: {name} ({email}) - Schedule: {list(data['availability_schedule'].keys())}"
        )

    for i in range(min(request.admins_count, len(ADMIN_NAMES))):
        name = ADMIN_NAMES[i]
        random_suffix = secrets.token_hex(4)
        sanitized_name = f"admin{i+1}.test.{random_suffix}"
        email = f"{sanitized_name}@ugm.ac.id"

        user = User(
            email=email,
            name=name,
            first_name="Admin",
            last_name=f"UGM {i+1}",
            role="admin",
            university="Universitas Gadjah Mada",
            is_active=True,
            email_verified=True,
            created_at=datetime.now(),
            google_sub=f"test_{secrets.token_hex(16)}",
            city="Yogyakarta",
            profile_photo_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={email}",
        )
        db.add(user)
        created_details.append(f"Admin: {name} ({email})")

    existing_types = await db.execute(select(AppointmentType))
    if not existing_types.scalars().first():
        appointment_types = [
            AppointmentType(
                id=1,
                name="General Counseling",
                duration_minutes=60,
                description="Konseling umum untuk berbagai masalah kesehatan mental",
            ),
            AppointmentType(
                id=2,
                name="Academic Counseling",
                duration_minutes=45,
                description="Konseling terkait masalah akademik dan stres belajar",
            ),
            AppointmentType(
                id=3,
                name="Career Counseling",
                duration_minutes=45,
                description="Konseling karir dan perencanaan masa depan",
            ),
            AppointmentType(
                id=4,
                name="Crisis Intervention",
                duration_minutes=90,
                description="Intervensi krisis untuk keadaan darurat kesehatan mental",
            ),
        ]
        for apt in appointment_types:
            db.add(apt)
        created_details.append("Created 4 appointment types")

    await db.commit()
    logger.info(
        f"Seeded database: {request.users_count} students, "
        f"{request.counselors_count} counselors, {request.admins_count} admins"
    )

    return SeedDatabaseResponse(
        users_created=min(request.users_count, len(STUDENT_NAMES)),
        counselors_created=min(request.counselors_count, len(COUNSELOR_DATA)),
        admins_created=min(request.admins_count, len(ADMIN_NAMES)),
        details=created_details,
    )


@router.post(
    "/seed-screening",
    response_model=SeedScreeningProfilesResponse,
    status_code=status.HTTP_201_CREATED,
)
async def seed_screening_profiles(
    request: SeedScreeningProfilesRequest,
    db: AsyncSession = Depends(get_async_db),
    admin_user: User = Depends(get_admin_user),
) -> SeedScreeningProfilesResponse:
    """Seed synthetic screening profiles for test users so admin Screening page has realistic data."""
    logger.info("Admin %s seeding screening profiles: %s", admin_user.id, request.model_dump())

    users_result = await db.execute(
        select(User)
        .where(User.email.ilike("%test%"), User.role == "user")
        .order_by(User.created_at.desc())
    )
    candidate_users = users_result.scalars().all()

    if not candidate_users:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No test student users found. Seed users first from Testing page.",
        )

    risk_levels = ["none", "mild", "moderate", "severe"]
    if request.include_critical:
        risk_levels.append("critical")

    selected_users = random.sample(
        candidate_users, min(request.profiles_count, len(candidate_users))
    )
    created_profiles = 0
    updated_profiles = 0
    risk_distribution: Dict[str, int] = {
        "none": 0,
        "mild": 0,
        "moderate": 0,
        "severe": 0,
        "critical": 0,
    }
    details: List[str] = []
    selected_user_ids = [user.id for user in selected_users]
    existing_by_user_id: Dict[int, UserScreeningProfile] = {}
    if selected_user_ids:
        existing_rows = (
            await db.execute(
                select(UserScreeningProfile).where(
                    UserScreeningProfile.user_id.in_(selected_user_ids)
                )
            )
        ).scalars().all()
        existing_by_user_id = {int(row.user_id): row for row in existing_rows}

    for user in selected_users:
        risk = random.choice(risk_levels)
        risk_distribution[risk] = risk_distribution.get(risk, 0) + 1

        min_score, max_score = SCREENING_SCORE_RANGES[risk]
        dimension_scores: Dict[str, Dict[str, Any]] = {}

        for dim in SCREENING_DIMENSIONS:
            current_score = round(random.uniform(min_score, max_score), 3)
            if dim == "crisis" and risk in {"critical", "severe"}:
                current_score = round(max(current_score, random.uniform(0.68, 0.96)), 3)
            if dim == "substance" and risk in {"none", "mild"}:
                current_score = round(random.uniform(0.02, 0.28), 3)

            protective_score = round(random.uniform(0.02, 0.55), 3)
            trend = random.choice(["improving", "stable", "worsening"])

            dimension_scores[dim] = {
                "current_score": current_score,
                "protective_score": protective_score,
                "indicator_count": random.randint(1, 12),
                "last_updated": datetime.utcnow().isoformat(),
                "trend": trend,
            }

        ranked_dimensions = sorted(
            SCREENING_DIMENSIONS,
            key=lambda dim: dimension_scores[dim]["current_score"]
            - (dimension_scores[dim]["protective_score"] * 0.5),
            reverse=True,
        )
        primary_concerns = ranked_dimensions[:3]
        protective_factors = [
            dim
            for dim in SCREENING_DIMENSIONS
            if dimension_scores[dim]["protective_score"] >= 0.35
            and dimension_scores[dim]["current_score"] < 0.45
        ][:3]

        requires_attention = (
            risk in {"moderate", "severe", "critical"}
            and random.random() < max(request.requires_attention_ratio, 0.2)
        ) or (risk == "critical")

        profile_data: Dict[str, Any] = {
            "risk_trajectory": random.choice(["improving", "stable", "declining"]),
            "dimension_scores": dimension_scores,
            "primary_concerns": primary_concerns,
            "protective_factors": protective_factors,
            "intervention_history": [],
            "screening_metadata": {
                "seeded_by": admin_user.id,
                "seeded_at": datetime.utcnow().isoformat(),
                "seed_version": "v1",
            },
        }

        existing_profile = existing_by_user_id.get(int(user.id))

        if existing_profile:
            existing_profile.profile_data = profile_data
            existing_profile.overall_risk = risk
            existing_profile.requires_attention = requires_attention
            existing_profile.total_messages_analyzed = random.randint(20, 220)
            existing_profile.total_sessions_analyzed = random.randint(2, 30)
            existing_profile.last_intervention_at = (
                datetime.utcnow() - timedelta(days=random.randint(0, 14))
                if requires_attention
                else None
            )
            existing_profile.updated_at = datetime.utcnow()
            updated_profiles += 1
            details.append(f"Updated profile for user #{user.id} ({user.email}) -> {risk}")
        else:
            profile = UserScreeningProfile(
                user_id=user.id,
                profile_data=profile_data,
                overall_risk=risk,
                requires_attention=requires_attention,
                total_messages_analyzed=random.randint(20, 220),
                total_sessions_analyzed=random.randint(2, 30),
                last_intervention_at=(
                    datetime.utcnow() - timedelta(days=random.randint(0, 14))
                    if requires_attention
                    else None
                ),
            )
            db.add(profile)
            created_profiles += 1
            details.append(f"Created profile for user #{user.id} ({user.email}) -> {risk}")

    await db.commit()

    return SeedScreeningProfilesResponse(
        requested_profiles=request.profiles_count,
        processed_profiles=len(selected_users),
        created_profiles=created_profiles,
        updated_profiles=updated_profiles,
        risk_distribution=risk_distribution,
        details=details,
    )
