"""Code-defined email templates and branded HTML rendering."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List

DAILY_LIMIT_PER_COUNSELOR = 30

PREVIEW_DISCLAIMER = (
    "Pratinjau — pesan ini BELUM terkirim. Student menerima versi ber-brand "
    "dengan alamat balasan yang masuk kembali ke thread AICare."
)


@dataclass(frozen=True)
class EmailTemplate:
    key: str
    label: str
    label_id: str
    description: str
    default_subject_id: str
    default_body_id: str
    supports_custom_message: bool = True


_TEMPLATES: Dict[str, EmailTemplate] = {
    t.key: t
    for t in (
        EmailTemplate(
            key="session_reminder",
            label="Session reminder",
            label_id="Pengingat sesi",
            description="Remind the student about an upcoming counseling session.",
            default_subject_id="Pengingat Sesi AICare",
            default_body_id=(
                "Halo {student_name},\n\n"
                "Ini pengingat dari {counselor_name} untuk sesi konseling terjadwal kita. "
                "Sampai jumpa di jadwal yang sudah disepakati — jangan ragu menghubungi "
                "aku jika perlu menyesuaikan waktu.\n\n"
                "{custom_message}"
            ),
        ),
        EmailTemplate(
            key="follow_up",
            label="Follow-up",
            label_id="Tindak lanjut",
            description="Check in after a session or conversation.",
            default_subject_id="Tindak Lanjut dari {counselor_name}",
            default_body_id=(
                "Halo {student_name},\n\n"
                "{counselor_name} di sini. Aku ingin menindaklanjuti percakapan kita "
                "terakhir — bagaimana kabarmu sekarang?\n\n"
                "{custom_message}"
            ),
        ),
        EmailTemplate(
            key="resource_share",
            label="Resource share",
            label_id="Berbagi resources",
            description="Share helpful resources or materials.",
            default_subject_id="Resources untukmu dari {counselor_name}",
            default_body_id=(
                "Halo {student_name},\n\n"
                "{counselor_name} membagikan beberapa resources yang mungkin membantu:\n\n"
                "{custom_message}"
            ),
        ),
        EmailTemplate(
            key="custom",
            label="Custom message",
            label_id="Pesan khusus",
            description="Write a free-form message (subject + body required).",
            default_subject_id="Pesan dari {counselor_name}",
            default_body_id="{custom_message}",
        ),
    )
}


def list_templates() -> List[EmailTemplate]:
    return list(_TEMPLATES.values())


def get_template(key: str) -> EmailTemplate:
    template = _TEMPLATES.get(key.strip().lower())
    if template is None:
        raise KeyError(f"Unknown email template: {key!r}")
    return template


def get_template_safe(key: str):
    """Non-raising lookup across code defaults (DB resolution is async)."""
    return _TEMPLATES.get(key.strip().lower())


def render_email(
    template: EmailTemplate,
    *,
    counselor_name: str,
    student_name: str,
    custom_message: str = "",
) -> Dict[str, str]:
    """Render subject/body from the template. Pure; raises ValueError when a
    custom-only template receives no message."""
    custom = (custom_message or "").strip()
    if template.key == "custom" and not custom:
        raise ValueError("Custom messages require message content")

    body = template.default_body_id.format(
        counselor_name=counselor_name,
        student_name=student_name,
        custom_message=custom,
    )
    subject = template.default_subject_id.format(counselor_name=counselor_name)
    return {"subject": subject, "body": body}


def _wrap_branded_html(greeting_name: str, body_lines: List[str], footer_note: str) -> str:
    """Brand-styled HTML matching the system password-reset emails."""
    body_html = "".join(f"<p style='margin: 0 0 12px 0;'>{line}</p>" for line in body_lines)
    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><title>UGM AICare</title></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background: #f4f6fa;">
      <div class="container" style="max-width: 600px; margin: 0 auto; padding: 0;">
        <div class="header" style="background: linear-gradient(135deg, #001D58 0%, #003875 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 22px;">🕊️ UGM AICare</h1>
          <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.85;">Your Mental Health Companion</p>
        </div>
        <div style="background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px;">
          <p style="margin: 0 0 16px 0; font-weight: bold;">Halo {greeting_name},</p>
          {body_html}
          <p style="margin: 24px 0 0;">
            <a href="https://ugm-aicare.com" style="display: inline-block; background: #FFCA40; color: #001D58; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">Buka AICare</a>
          </p>
        </div>
        <div class="footer" style="text-align: center; color: #666; font-size: 12px; margin-top: 20px; padding: 0 20px 10px;">
          <p style="margin: 8px 0;">{footer_note}</p>
          <p style="margin: 8px 0;">Keadaan darurat: SEJIWA 119 tekan 8 (24 jam) · Crisis Centre UGM 0851-0111-0800</p>
        </div>
      </div>
    </body>
    </html>
    """


def build_branded_email(
    template: EmailTemplate,
    *,
    counselor_name: str,
    student_name: str,
    custom_message: str = "",
) -> Dict[str, str]:
    """Render subject + branded HTML + plain-text alternative."""
    rendered = render_email(
        template,
        counselor_name=counselor_name,
        student_name=student_name,
        custom_message=custom_message,
    )

    paragraphs = [
        line.strip() or "&nbsp;"
        for line in rendered["body"].split("\n")
        if line.strip() or line.strip() == ""
    ]
    html = _wrap_branded_html(
        student_name,
        paragraphs,
        footer_note=(
            f"Pesan ini dikirim oleh {counselor_name} melalui UGM AICare. "
            "Balas melalui fitur pesan di aplikasi bila memungkinkan."
        ),
    )
    plain = rendered["body"]

    return {
        "subject": rendered["subject"],
        "html": html,
        "plain": plain,
    }
