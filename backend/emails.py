"""Sending email over SMTP (e.g. Gmail with an app password).

If SMTP isn't configured, emails are skipped with a warning, so local development
and tests work without it.
"""
import logging
import smtplib
from email.message import EmailMessage

import config

logger = logging.getLogger("explora.emails")


def is_configured() -> bool:
    return bool(config.SMTP_USER and config.SMTP_PASSWORD)


def send_email(to: str, subject: str, body: str) -> None:
    """Send a plain-text email. Never raises: failures are logged, not shown to the user."""
    if not is_configured():
        logger.warning("SMTP is not configured (SMTP_USER / SMTP_PASSWORD); skipped email to %s", to)
        return

    message = EmailMessage()
    message["From"] = f"Explora <{config.SMTP_FROM}>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    try:
        with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=15) as smtp:
            smtp.starttls()
            smtp.login(config.SMTP_USER, config.SMTP_PASSWORD)
            smtp.send_message(message)
    except (smtplib.SMTPException, OSError):
        logger.exception("Failed to send email to %s", to)
