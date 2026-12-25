"""Sending email.

Two ways, picked by which settings exist:
- BREVO_API_KEY set: send over HTTPS with Brevo's API. Use this on hosts that block
  SMTP ports (e.g. Render's free tier).
- Otherwise SMTP (e.g. Gmail with an app password).

If neither is configured, emails are skipped with a warning, so local development
and tests work without it.
"""
import logging
import smtplib
from email.message import EmailMessage

import httpx

import config

logger = logging.getLogger("explora.emails")

BREVO_URL = "https://api.brevo.com/v3/smtp/email"


def is_configured() -> bool:
    return bool(config.BREVO_API_KEY or (config.SMTP_USER and config.SMTP_PASSWORD))


def send_email(to: str, subject: str, body: str) -> None:
    """Send a plain-text email. Never raises: failures are logged, not shown to the user."""
    if not is_configured():
        logger.warning("Email is not configured (BREVO_API_KEY or SMTP_USER / SMTP_PASSWORD); skipped email to %s", to)
        return
    if config.BREVO_API_KEY:
        _send_with_brevo(to, subject, body)
    else:
        _send_with_smtp(to, subject, body)


def _send_with_brevo(to: str, subject: str, body: str) -> None:
    payload = {
        "sender": {"name": "Explora", "email": config.SMTP_FROM},
        "to": [{"email": to}],
        "subject": subject,
        "textContent": body,
    }
    try:
        res = httpx.post(BREVO_URL, json=payload, headers={"api-key": config.BREVO_API_KEY}, timeout=15)
        res.raise_for_status()
    except httpx.HTTPStatusError as exc:
        logger.error("Brevo rejected email to %s: %s %s", to, exc.response.status_code, exc.response.text)
    except httpx.HTTPError:
        logger.exception("Failed to send email to %s", to)


def _send_with_smtp(to: str, subject: str, body: str) -> None:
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
