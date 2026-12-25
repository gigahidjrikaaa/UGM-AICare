"""DB-backed email templates, admin CRUD, and preview rendering."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from sqlalchemy import select

from .templates import (
    PREVIEW_DISCLAIMER,
    EmailTemplate,
    build_branded_email,
    get_template,
    get_template_safe,
    list_templates,
    render_email,
)


def _db_row_to_template(row) -> EmailTemplate:
    return EmailTemplate(
        key=row.key,
        label=row.label,
        label_id=row.label,
        description=row.description or "",
        default_subject_id=row.subject,
        default_body_id=row.body_text,
    )


async def resolve_templates_from_db(db) -> List[EmailTemplate]:
    """Active templates from the DB (admin-editable), ordered by sort_order.
    Falls back to the code defaults when the table is empty."""
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    rows = (
        await db.execute(
            select(EmailTemplateModel)
            .where(EmailTemplateModel.is_active == True)  # noqa: E712
            .order_by(EmailTemplateModel.sort_order.asc(), EmailTemplateModel.id.asc())
        )
    ).scalars().all()
    if rows:
        return [_db_row_to_template(row) for row in rows]
    return list_templates()


async def resolve_template_from_db(db, key: str) -> Optional[EmailTemplate]:
    normalized = key.strip().lower()
    for template in await resolve_templates_from_db(db):
        if template.key == normalized:
            return template
    return None


async def admin_list_templates(db) -> List[Any]:
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    rows = (
        await db.execute(
            select(EmailTemplateModel).order_by(
                EmailTemplateModel.sort_order.asc(), EmailTemplateModel.id.asc()
            )
        )
    ).scalars().all()
    return list(rows)


async def admin_get_template(db, template_id: int):
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    row = (
        await db.execute(
            select(EmailTemplateModel).where(EmailTemplateModel.id == template_id)
        )
    ).scalar_one_or_none()
    if row is None:
        raise KeyError(f"Email template {template_id} not found")
    return row


async def _key_exists(db, normalized_key: str) -> bool:
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    row = (
        await db.execute(
            select(EmailTemplateModel.id)
            .where(EmailTemplateModel.key == normalized_key)
            .limit(1)
        )
    ).scalar_one_or_none()
    return row is not None


async def admin_create_template(
    db,
    *,
    key: str,
    label: str,
    subject: str,
    body_text: str,
    description: str = "",
    sort_order: int = 0,
    updated_by: Optional[int] = None,
):
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    normalized = key.strip().lower()
    if get_template_safe(normalized) is not None or (await _key_exists(db, normalized)):
        raise ValueError(f"Template key already exists: {normalized}")

    row = EmailTemplateModel(
        key=normalized,
        label=label.strip() or normalized,
        description=description.strip() or None,
        subject=subject.strip(),
        body_text=body_text,
        is_active=True,
        sort_order=sort_order,
        updated_by=updated_by,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


async def admin_update_template(
    db,
    template_id: int,
    *,
    label: Optional[str] = None,
    subject: Optional[str] = None,
    body_text: Optional[str] = None,
    description: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_order: Optional[int] = None,
    updated_by: Optional[int] = None,
):
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    row = (
        await db.execute(
            select(EmailTemplateModel).where(EmailTemplateModel.id == template_id)
        )
    ).scalar_one_or_none()
    if row is None:
        raise KeyError(f"Email template {template_id} not found")

    for field, value in (
        ("label", label),
        ("subject", subject),
        ("body_text", body_text),
        ("description", description),
        ("is_active", is_active),
        ("sort_order", sort_order),
    ):
        if value is not None:
            setattr(row, field, value)
    row.updated_by = updated_by
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


async def admin_delete_template(db, template_id: int) -> None:
    from app.domains.mental_health.models import EmailTemplate as EmailTemplateModel

    row = (
        await db.execute(
            select(EmailTemplateModel).where(EmailTemplateModel.id == template_id)
        )
    ).scalar_one_or_none()
    if row is None:
        raise KeyError(f"Email template {template_id} not found")
    await db.delete(row)
    await db.commit()


async def build_preview(
    db,
    *,
    counselor_name: str,
    student_name: str,
    template_key: str,
    custom_message: str = "",
) -> Dict[str, str]:
    """Render a template for preview WITHOUT sending. DB-backed template."""
    template = await resolve_template_from_db(db, template_key)
    if template is None:
        template = get_template(template_key)
    rendered = render_email(
        template,
        counselor_name=counselor_name,
        student_name=student_name,
        custom_message=custom_message,
    )
    branded = build_branded_email(
        template,
        counselor_name=counselor_name,
        student_name=student_name,
        custom_message=custom_message,
    )
    return {
        "template": template.key,
        "label": template.label_id,
        "subject": rendered["subject"],
        "html": branded["html"],
        "plain": branded["plain"],
        "disclaimer": PREVIEW_DISCLAIMER,
    }
