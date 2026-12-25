"""Campaign message personalization and HTML email delivery."""

from __future__ import annotations

import logging
from datetime import date, datetime as DateTimeType

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.campaign import Campaign
from app.models.user import User
from app.services.user_normalization import current_risk_level as current_risk_level_for_user
from app.services.user_normalization import display_name as display_name_for_user

logger = logging.getLogger(__name__)


def _build_campaign_html(
    *,
    user_name: str,
    message_text: str,
    campaign_name: str,
    frontend_url: str,
) -> str:
    return f"""
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {{
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }}
                    .header {{
                        background: linear-gradient(135deg, #00153a 0%, #001f5c 100%);
                        color: white;
                        padding: 30px;
                        border-radius: 10px 10px 0 0;
                        text-align: center;
                    }}
                    .content {{
                        background: white;
                        padding: 30px;
                        border: 1px solid #e0e0e0;
                        border-top: none;
                    }}
                    .message {{
                        white-space: pre-wrap;
                        background: #f5f5f5;
                        padding: 20px;
                        border-radius: 8px;
                        margin: 20px 0;
                    }}
                    .footer {{
                        background: #f9f9f9;
                        padding: 20px;
                        border-radius: 0 0 10px 10px;
                        text-align: center;
                        font-size: 0.9em;
                        color: #666;
                        border: 1px solid #e0e0e0;
                        border-top: none;
                    }}
                    .cta-button {{
                        display: inline-block;
                        padding: 12px 30px;
                        background: #FFCA40;
                        color: #00153a;
                        text-decoration: none;
                        border-radius: 8px;
                        font-weight: bold;
                        margin: 20px 0;
                    }}
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>🌟 UGM AI-Care Outreach</h1>
                    <p>Proactive Mental Health Support</p>
                </div>
                <div class="content">
                    <h2>Hello {user_name},</h2>
                    <div class="message">
                        {message_text}
                    </div>
                    <p>We're here to support your mental health and well-being. If you'd like to talk, we're available 24/7.</p>
                    <center>
                        <a href="{frontend_url}/chat" class="cta-button">Start a Conversation</a>
                    </center>
                </div>
                <div class="footer">
                    <p><strong>Campaign:</strong> {campaign_name}</p>
                    <p>This is an automated message from UGM AI-Care Support System.</p>
                    <p>If you need immediate assistance, please contact your campus counseling center.</p>
                </div>
            </body>
            </html>
            """


async def send_campaign_message(
    db: AsyncSession,
    campaign: Campaign,
    user: User,
) -> bool:
    """Send campaign message to a user via TCA email."""
    try:
        from app.core.settings import get_settings
        from app.utils.email_utils import send_email

        settings = get_settings()
        frontend_url = settings.frontend_url

        user_email = user.email
        if not user_email:
            logger.error(f"No email found for user {user.id}")
            return False

        user_name = display_name_for_user(user) or user_email.split("@")[0]

        case_count = 0
        risk_score = current_risk_level_for_user(user) or "N/A"
        days_inactive = 0

        last_activity_date = getattr(user, "last_activity_date", None)
        if getattr(user, "profile", None) is not None:
            last_activity_date = user.profile.last_activity_date or last_activity_date

        if last_activity_date:
            today = date.today()
            if isinstance(last_activity_date, date):
                days_inactive = (today - last_activity_date).days
            elif isinstance(last_activity_date, DateTimeType):
                last_activity = last_activity_date.date()
                days_inactive = (today - last_activity).days
            else:
                days_inactive = 0

        message_text = campaign.message_template
        message_text = message_text.replace("{name}", user_name)
        message_text = message_text.replace("{user_name}", user_name)
        message_text = message_text.replace("{sentiment_score}", f"{user.sentiment_score:.2f}")
        message_text = message_text.replace("{risk_score}", risk_score)
        message_text = message_text.replace("{case_count}", str(case_count))
        message_text = message_text.replace("{days_inactive}", str(days_inactive))

        html_content = _build_campaign_html(
            user_name=user_name,
            message_text=message_text,
            campaign_name=campaign.name,
            frontend_url=frontend_url,
        )

        subject = f"UGM AI-Care: {campaign.name}"
        success = send_email(
            recipient_email=user_email,
            subject=subject,
            html_content=html_content,
        )

        if success:
            logger.info(f"✅ Campaign email sent to {user_email} (User ID: {user.id})")
        else:
            logger.error(f"❌ Failed to send campaign email to {user_email}")

        return success

    except Exception as e:
        logger.error(f"Failed to send message to user {user.id}: {e}")
        return False
