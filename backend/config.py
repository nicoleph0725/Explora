"""
Application settings, loaded once from the environment (and backend/.env).

Every other module imports from here instead of calling os.getenv / load_dotenv itself.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")


def _required(name: str) -> str:
    value = (os.getenv(name) or "").strip()
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name} (see backend/.env.example)")
    return value


def _flag(name: str) -> bool:
    return (os.getenv(name) or "").strip().lower() in {"1", "true", "yes"}


DATABASE_URL = _required("DATABASE_URL")

# Auth
SECRET_KEY = _required("SECRET_KEY")
ALGORITHM = (os.getenv("ALGORITHM") or "HS256").strip()
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Supabase Storage (media uploads). Optional so tests/CI can run without it;
# media endpoints return 503 when it is not configured.
SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").strip().rstrip("/")
SUPABASE_KEY = (os.getenv("SUPABASE_KEY") or "").strip()  # secret / service-role key: backend only
SUPABASE_BUCKET = (os.getenv("SUPABASE_BUCKET") or "scrapbook-media").strip()

# Upload limits. Supabase's free plan caps a single object at 50 MB.
MAX_IMAGE_BYTES = 15 * 1024 * 1024
MAX_VIDEO_BYTES = int(os.getenv("MAX_VIDEO_BYTES") or 50 * 1024 * 1024)

# Enables /debug/* endpoints and request latency logging. Never set in production.
DEBUG = _flag("DEBUG")

# CORS: localhost (any port) is always allowed for local development.
# In production, set CORS_ORIGINS to the deployed frontend's origin(s), comma-separated,
# e.g. CORS_ORIGINS=https://explora.vercel.app (scheme + host, no trailing slash).
CORS_ORIGIN_REGEX = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in (os.getenv("CORS_ORIGINS") or "").split(",")
    if origin.strip()
]

# Email (password reset). Gmail: SMTP_USER is the address, SMTP_PASSWORD an app password.
# Without SMTP_USER / SMTP_PASSWORD, emails are skipped with a warning.
SMTP_HOST = (os.getenv("SMTP_HOST") or "smtp.gmail.com").strip()
SMTP_PORT = int(os.getenv("SMTP_PORT") or 587)
SMTP_USER = (os.getenv("SMTP_USER") or "").strip()
SMTP_PASSWORD = (os.getenv("SMTP_PASSWORD") or "").replace(" ", "").strip()
SMTP_FROM = (os.getenv("SMTP_FROM") or SMTP_USER).strip()
# Brevo (HTTPS email API). If set, used instead of SMTP. SMTP_FROM must be a sender verified in Brevo.
BREVO_API_KEY = (os.getenv("BREVO_API_KEY") or "").strip()

# Public URL of the frontend, used to build links in emails (no trailing slash).
FRONTEND_URL = (os.getenv("FRONTEND_URL") or "http://localhost:5173").strip().rstrip("/")
