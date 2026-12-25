"""Helper mappers for admin appointment routes."""
from __future__ import annotations

from app.domains.mental_health.models import Counselor
from app.models import User
from app.routes.admin.utils import build_avatar_url, decrypt_user_email
from app.schemas.admin.appointments import AppointmentUser, CounselorResponse


def _map_counselor(counselor: Counselor) -> CounselorResponse:
    return CounselorResponse(
        id=counselor.id,
        name=counselor.name,
        specialization=counselor.specialization,
        image_url=counselor.image_url,
        is_available=counselor.is_available,
    )


def _map_user(user: User) -> AppointmentUser:
    email_plain = decrypt_user_email(user.email)
    profile_photo = user.profile.profile_photo_url if user.profile else None
    return AppointmentUser(
        id=user.id,
        email=email_plain,
        avatar_url=build_avatar_url(email_plain, user.id, size=96, profile_photo_url=profile_photo),
    )
