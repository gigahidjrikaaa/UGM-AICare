"""Counselor outbound email service.

Lets counselors send templated, brand-styled emails to students in their
caseload directly from the counselor portal. Every send is:

- **scope-checked** — the target student must be in the counselor's caseload
  (the same conversation-scope definition the rest of the portal uses);
- **logged** — an audit row (who, to whom, which template, when, outcome) is
  persisted; the custom message body is stored redacted;
- **rate-limited** — per-counselor daily cap prevents the portal becoming a
  bulk-mail surface (bulk outreach belongs to admin campaigns);
- **consent-aware** — the send records whether the student had opted into
  email contact, and surfaces that in the result so the UI can warn.

Peer supporters deliberately do NOT get this channel: they are students, and
direct email to peers would bypass the moderated in-app chat + supervision
model. Their channel is the in-app peer thread.
"""

from __future__ import annotations

from app.core.redaction import sanitize_text
from app.utils.email_utils import send_email

from .db_templates import (
    _db_row_to_template,
    _key_exists,
    admin_create_template,
    admin_delete_template,
    admin_get_template,
    admin_list_templates,
    admin_update_template,
    build_preview,
    resolve_template_from_db,
    resolve_templates_from_db,
)
from .replies import reply_address_for_thread, verify_reply_address
from .sender import send_student_email
from .templates import (
    DAILY_LIMIT_PER_COUNSELOR,
    PREVIEW_DISCLAIMER,
    EmailTemplate,
    _TEMPLATES,
    _wrap_branded_html,
    build_branded_email,
    get_template,
    get_template_safe,
    list_templates,
    render_email,
)

__all__ = [
    "DAILY_LIMIT_PER_COUNSELOR",
    "PREVIEW_DISCLAIMER",
    "EmailTemplate",
    "_TEMPLATES",
    "_db_row_to_template",
    "_key_exists",
    "_wrap_branded_html",
    "admin_create_template",
    "admin_delete_template",
    "admin_get_template",
    "admin_list_templates",
    "admin_update_template",
    "build_branded_email",
    "build_preview",
    "get_template",
    "get_template_safe",
    "list_templates",
    "render_email",
    "reply_address_for_thread",
    "resolve_template_from_db",
    "resolve_templates_from_db",
    "sanitize_text",
    "send_email",
    "send_student_email",
    "verify_reply_address",
]
