"""Accounts: password hashing, JWT issuing and checking, and the /auth routes."""
import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import EmailStr, Field
from sqlmodel import Session, SQLModel, delete, select

import emails
import storage

from config import ACCESS_TOKEN_EXPIRE_MINUTES, ALGORITHM, FRONTEND_URL, SECRET_KEY
from database import get_session
from models import Journal, MediaAsset, Page, User

from .rate_limit import check_rate_limit, client_ip

router = APIRouter(prefix="/auth", tags=["auth"])

MIN_PASSWORD_LENGTH = 8


# ==========================================
# Schemas (Data Transfer Objects)
# ==========================================

class Token(SQLModel):
    access_token: str
    token_type: str


class UserCreate(SQLModel):
    full_name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=128)


class ForgotPasswordRequest(SQLModel):
    email: EmailStr


class ResetPasswordRequest(SQLModel):
    token: str = Field(min_length=1, max_length=2000)
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=128)


class UserUpdate(SQLModel):
    full_name: str = Field(min_length=1, max_length=120)


class UserRead(SQLModel):
    id: uuid.UUID
    email: str
    full_name: Optional[str] = None
    created_at: datetime


# Password hashing context using Bcrypt
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Tells FastAPI where the frontend sends credentials to get a token
oauth_2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")


# ==========================================
# Helper Functions
# ==========================================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def get_user(db: Session, email: str) -> Optional[User]:
    return db.exec(select(User).where(User.email == normalize_email(email))).first()


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    user = get_user(db, email)
    if not user or not verify_password(password, user.hashed_password):
        return None
    return user


# ==========================================
# Token Management & Auth Dependencies
# ==========================================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Encodes user data and an expiry time into a signed JWT."""
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=15))
    return jwt.encode({**data, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


def issue_token(user: User) -> Token:
    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return Token(access_token=access_token, token_type="bearer")


def get_current_user(token: str = Depends(oauth_2_scheme), db: Session = Depends(get_session)) -> User:
    """Decodes & verifies the Bearer JWT and loads the matching user."""
    credential_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise credential_exception
    email = payload.get("sub")
    # Special-purpose tokens (e.g. password reset links) can't be used to log in
    if email is None or payload.get("purpose") is not None:
        raise credential_exception

    user = get_user(db, email=email)
    if user is None:
        raise credential_exception
    return user


# ==========================================
# Password reset tokens
# ==========================================
# A reset token is a short-lived JWT carrying a fingerprint of the current
# password hash. Changing the password changes the fingerprint, so each link
# works once, and old links die when the password changes.

RESET_TOKEN_MINUTES = 30
RESET_PURPOSE = "password-reset"


def _password_fingerprint(user: User) -> str:
    return hashlib.sha256(user.hashed_password.encode()).hexdigest()[:16]


def create_reset_token(user: User) -> str:
    return create_access_token(
        data={"sub": user.email, "purpose": RESET_PURPOSE, "pwd": _password_fingerprint(user)},
        expires_delta=timedelta(minutes=RESET_TOKEN_MINUTES),
    )


def user_from_reset_token(db: Session, token: str) -> Optional[User]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None
    if payload.get("purpose") != RESET_PURPOSE or not payload.get("sub"):
        return None
    user = get_user(db, payload["sub"])
    if user is None or payload.get("pwd") != _password_fingerprint(user):
        return None
    return user


def send_reset_email(user: User) -> None:
    link = f"{FRONTEND_URL}/#reset-password?token={create_reset_token(user)}"
    name = (user.full_name or "").strip() or "there"
    emails.send_email(
        to=user.email,
        subject="Reset your Explora password",
        body=(
            f"Hi {name},\n\n"
            "Someone (hopefully you) asked to reset the password for your Explora account.\n"
            f"Open this link within {RESET_TOKEN_MINUTES} minutes to choose a new password:\n\n"
            f"{link}\n\n"
            "If you didn't ask for this, you can ignore this email. Your password won't change.\n\n"
            "Explora"
        ),
    )


# ==========================================
# API Routes
# ==========================================
# Plain `def` (not `async def`): the DB driver is synchronous, so FastAPI runs
# these in a threadpool instead of blocking the event loop.

@router.post("/token", response_model=Token)
def login_for_access_token(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_session),
):
    # Per IP, plus per account so one password can't be guessed from many IPs.
    check_rate_limit(f"login-ip:{client_ip(request)}", limit=20)
    check_rate_limit(f"login-email:{normalize_email(form_data.username)}", limit=10)
    user = authenticate_user(db, email=form_data.username, password=form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return issue_token(user)


@router.get("/users/me/", response_model=UserRead)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_session),
):
    """Email a reset link, or say there's no account with that email.

    Telling users there's no account does reveal which emails are registered, but
    signup already does that ("Email is already registered"), and it's clearer
    for someone who mistyped their email. Rate limits slow down bulk checking.
    """
    email = normalize_email(data.email)
    check_rate_limit(f"forgot-ip:{client_ip(request)}", limit=5)
    check_rate_limit(f"forgot-email:{email}", limit=3, window_seconds=15 * 60)

    user = get_user(db, email)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="There's no account with this email.")
    background_tasks.add_task(send_reset_email, user)  # sent after the response, so it returns quickly
    return {"message": "We've sent a reset link to your email."}


class ResetTokenCheck(SQLModel):
    token: str = Field(min_length=1, max_length=2000)


@router.post("/reset-password/check")
def check_reset_token(data: ResetTokenCheck, request: Request, db: Session = Depends(get_session)):
    """Lets the reset page say straight away if a link is expired or already used."""
    check_rate_limit(f"reset-check-ip:{client_ip(request)}", limit=20)
    if user_from_reset_token(db, data.token) is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This reset link is invalid or has expired.")
    return {"valid": True}


@router.post("/reset-password", response_model=Token)
def reset_password(data: ResetPasswordRequest, request: Request, db: Session = Depends(get_session)):
    """Set a new password from a reset link, and log the user in."""
    check_rate_limit(f"reset-ip:{client_ip(request)}", limit=10)
    user = user_from_reset_token(db, data.token)
    if user is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This reset link is invalid or has expired.")

    user.hashed_password = get_password_hash(data.password)
    db.add(user)
    db.commit()
    db.refresh(user)
    return issue_token(user)


@router.patch("/users/me", response_model=UserRead)
def update_users_me(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Update the current user's display name."""
    name = data.full_name.strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Name can't be empty")
    current_user.full_name = name
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/signup", response_model=Token)
def sign_up(data: UserCreate, request: Request, db: Session = Depends(get_session)):
    check_rate_limit(f"signup-ip:{client_ip(request)}", limit=5)
    if get_user(db, email=data.email):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email is already registered")

    new_user = User(
        email=normalize_email(data.email),
        full_name=data.full_name.strip(),
        hashed_password=get_password_hash(data.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return issue_token(new_user)


@router.delete("/users/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    """Permanently delete the user, their journals and pages, and all their uploaded media."""
    journal_ids = db.exec(select(Journal.id).where(Journal.user_id == current_user.id)).all()
    media = db.exec(select(MediaAsset).where(MediaAsset.user_id == current_user.id)).all()
    storage_paths = [path for m in media for path in (m.storage_path, m.thumbnail_path)]

    if journal_ids:
        db.exec(delete(Page).where(Page.journal_id.in_(journal_ids)))
    db.exec(delete(MediaAsset).where(MediaAsset.user_id == current_user.id))
    db.exec(delete(Journal).where(Journal.user_id == current_user.id))
    db.delete(current_user)
    db.commit()

    storage.delete_objects(storage_paths)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
