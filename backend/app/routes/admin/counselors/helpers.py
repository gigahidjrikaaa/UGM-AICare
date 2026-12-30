"""Helper functions and auth dependencies for admin counselor routes."""
from __future__ import annotations

from fastapi import Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_active_user
from app.domains.mental_health.models import Counselor as CounselorProfile
from app.models.agent_user import AgentRoleEnum, AgentUser
from app.models.user import User
from app.routes.admin.utils import decrypt_user_email, decrypt_user_field


async def require_admin(current_user: User = Depends(get_current_active_user)) -> User:
    """Dependency to ensure user has admin role."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


def _prepare_counselor_display(profile: CounselorProfile) -> CounselorProfile:
    """Ensure counselor fields are decrypted for client consumption."""
    if profile.name:
        decrypted_name = decrypt_user_field(profile.name)
        if decrypted_name:
            profile.name = decrypted_name

    if profile.user:
        if profile.user.name:
            decrypted_user_name = decrypt_user_field(profile.user.name)
            if decrypted_user_name:
                profile.user.name = decrypted_user_name
        if profile.user.email:
            profile.user.email = decrypt_user_email(profile.user.email)

    return profile


async def _ensure_counselor_profiles(db: AsyncSession) -> None:
    """Ensure counselor AND peer-supporter users have matching profile records.

    peer_supporter users reuse the Counselor profile table (with
    accepts_peer_cases=True) so the whole assignment/scope/alert stack works
    for them unchanged.
    """
    try:
        counselor_rows = await db.execute(
            select(User.id, User.name, User.email, User.role).where(
                User.role.in_(["counselor", "peer_supporter"])
            )
        )
        counselor_users = counselor_rows.all()
        if not counselor_users:
            return

        user_map = {row.id: row for row in counselor_users}
        existing_rows = await db.execute(
            select(CounselorProfile.user_id).where(CounselorProfile.user_id.is_not(None))
        )
        existing_ids = {row[0] for row in existing_rows if row[0] is not None}
        missing_ids = [user_id for user_id in user_map if user_id not in existing_ids]

        if not missing_ids:
            return

        for user_id in missing_ids:
            row = user_map[user_id]
            email = getattr(row, "email", None)
            display_name_encrypted = getattr(row, "name", None)

            display_name = decrypt_user_field(display_name_encrypted)
            if not display_name and email:
                display_name = decrypt_user_email(email)
            if not display_name:
                display_name = email or f"Counselor {user_id}"

            is_peer = getattr(row, "role", None) == "peer_supporter"
            profile = CounselorProfile(
                user_id=user_id,
                name=display_name,
                is_available=True,
                accepts_peer_cases=is_peer,
            )
            db.add(profile)

        # Shadow AgentUser rows: case assignment (admin + CMA service)
        # validates assignees against agent_users.id keyed by
        # Counselor.id — without these rows a fresh counselor can never
        # be assigned a case.
        await db.flush()

        linked_profiles = (
            await db.execute(
                select(CounselorProfile).where(CounselorProfile.user_id.is_not(None))
            )
        ).scalars().all()
        profile_user_ids = {p.user_id for p in linked_profiles if p.user_id is not None}
        role_by_user: dict[int, str] = {}
        if profile_user_ids:
            role_rows = (
                await db.execute(
                    select(User.id, User.role).where(User.id.in_(profile_user_ids))
                )
            ).all()
            role_by_user = {row.id: row.role for row in role_rows}

        agent_ids = [str(profile.id) for profile in linked_profiles]
        existing_agent_ids: set[str] = set()
        if agent_ids:
            existing_agent_ids = set(
                (
                    await db.execute(
                        select(AgentUser.id).where(AgentUser.id.in_(agent_ids))
                    )
                ).scalars().all()
            )

        for profile in linked_profiles:
            agent_id = str(profile.id)
            if agent_id not in existing_agent_ids:
                shadow_role = (
                    AgentRoleEnum.peer_supporter
                    if role_by_user.get(profile.user_id) == "peer_supporter"
                    else AgentRoleEnum.counselor
                )
                db.add(AgentUser(id=agent_id, role=shadow_role))
                existing_agent_ids.add(agent_id)

        await db.commit()
    except IntegrityError:
        await db.rollback()
    except Exception as e:
        print(f"Error ensuring counselor profiles: {e}")
        await db.rollback()
