"""
Photo & video uploads.

Flow (file bytes never touch this server or the database):
  1. POST /media/upload-url   -> backend picks a storage path and returns a signed upload URL
  2. browser PUTs the file directly to that URL (Supabase Storage)
  3. POST /media              -> backend verifies the object exists, checks size/type,
                                 and records a MediaAsset row
  4. PUT  /media/{id}/thumbnail (videos) -> set the poster image after uploading it the same way
"""
import uuid
from datetime import datetime
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

import config
import storage
from auth.sign_up import get_current_active_user
from database import get_session
from models import Journal, MediaAsset, User

router = APIRouter(prefix="/media", tags=["media"])

MediaKind = Literal["image", "video", "thumbnail"]

ALLOWED_TYPES = {
    "image": {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif"},
    "video": {"video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov"},
}
ALLOWED_TYPES["thumbnail"] = ALLOWED_TYPES["image"]

MAX_BYTES = {"image": config.MAX_IMAGE_BYTES, "thumbnail": config.MAX_IMAGE_BYTES, "video": config.MAX_VIDEO_BYTES}


# ==========================================
# Schemas
# ==========================================

class UploadUrlRequest(BaseModel):
    kind: MediaKind
    mime_type: str
    file_size: int = Field(gt=0)


class UploadUrlResponse(BaseModel):
    upload_url: str
    storage_path: str
    public_url: str


class MediaCreate(BaseModel):
    kind: Literal["image", "video"]
    storage_path: str
    journal_id: Optional[uuid.UUID] = None
    width: Optional[int] = Field(default=None, gt=0)
    height: Optional[int] = Field(default=None, gt=0)
    duration_seconds: Optional[float] = Field(default=None, ge=0)
    thumbnail_path: Optional[str] = None  # videos: poster uploaded with kind="thumbnail"


class ThumbnailUpdate(BaseModel):
    thumbnail_path: str


class MediaRead(BaseModel):
    id: uuid.UUID
    journal_id: Optional[uuid.UUID]
    file_type: str
    file_url: str
    mime_type: str
    file_size: int
    width: Optional[int]
    height: Optional[int]
    duration_seconds: Optional[float]
    thumbnail_url: Optional[str]
    created_at: datetime


# ==========================================
# Helpers
# ==========================================

def require_storage() -> None:
    if not storage.is_configured():
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Media storage is not configured")


def user_prefix(kind: str, user: User) -> str:
    """Images and thumbnails go in pictures/, videos in videos/, namespaced per user."""
    folder = "videos" if kind == "video" else "pictures"
    subfolder = "/thumbnails" if kind == "thumbnail" else ""
    return f"{folder}/{user.id}{subfolder}/"


def verify_upload(path: str, kind: str, user: User) -> storage.ObjectInfo:
    """Checks that `path` belongs to this user and that the uploaded file is acceptable."""
    if not path.startswith(user_prefix(kind, user)) or ".." in path:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid storage path")

    try:
        info = storage.get_object_info(path)
    except storage.StorageError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc))
    if info is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File has not been uploaded")

    # Signed upload URLs cannot enforce size/type, so check the stored object itself
    max_mb = MAX_BYTES[kind] // (1024 * 1024)
    if info.size > MAX_BYTES[kind] or info.content_type not in ALLOWED_TYPES[kind]:
        storage.delete_objects([path])
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Uploaded file is too large (max {max_mb} MB) or not a supported type",
        )
    return info


def get_owned_media(media_id: uuid.UUID, user: User, db: Session) -> MediaAsset:
    asset = db.get(MediaAsset, media_id)
    if not asset or asset.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Media not found")
    return asset


# ==========================================
# API Routes
# ==========================================

@router.post("/upload-url", response_model=UploadUrlResponse)
def create_upload_url(data: UploadUrlRequest, current_user: User = Depends(get_current_active_user)):
    """Validates the file's type/size and returns a one-object signed upload URL."""
    require_storage()
    extension = ALLOWED_TYPES[data.kind].get(data.mime_type)
    if extension is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Unsupported file type: {data.mime_type}")
    max_mb = MAX_BYTES[data.kind] // (1024 * 1024)
    if data.file_size > MAX_BYTES[data.kind]:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"File is too large (max {max_mb} MB)")

    path = f"{user_prefix(data.kind, current_user)}{uuid.uuid4()}.{extension}"
    try:
        upload_url = storage.create_signed_upload_url(path)
    except storage.StorageError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc))
    return UploadUrlResponse(upload_url=upload_url, storage_path=path, public_url=storage.public_url(path))


@router.post("", response_model=MediaRead, status_code=status.HTTP_201_CREATED)
def register_media(
    data: MediaCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_session),
):
    """Records an uploaded file (call after the browser finished uploading it)."""
    require_storage()
    if data.journal_id is not None:
        journal = db.get(Journal, data.journal_id)
        if not journal or journal.user_id != current_user.id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Scrapbook journal not found")

    info = verify_upload(data.storage_path, data.kind, current_user)
    thumbnail_path = data.thumbnail_path if data.kind == "video" else None
    if thumbnail_path:
        verify_upload(thumbnail_path, "thumbnail", current_user)

    asset = MediaAsset(
        user_id=current_user.id,
        journal_id=data.journal_id,
        storage_path=data.storage_path,
        file_url=storage.public_url(data.storage_path),
        file_type=data.kind,
        mime_type=info.content_type,
        file_size=info.size,
        width=data.width,
        height=data.height,
        duration_seconds=data.duration_seconds,
        thumbnail_path=thumbnail_path,
        thumbnail_url=storage.public_url(thumbnail_path) if thumbnail_path else None,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


@router.get("", response_model=List[MediaRead])
def list_media(
    journal_id: Optional[uuid.UUID] = Query(default=None),
    kind: Optional[Literal["image", "video"]] = Query(default=None),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_session),
):
    """The user's uploads, newest first; optionally filtered to one journal or kind."""
    statement = select(MediaAsset).where(MediaAsset.user_id == current_user.id)
    if journal_id is not None:
        statement = statement.where(MediaAsset.journal_id == journal_id)
    if kind is not None:
        statement = statement.where(MediaAsset.file_type == kind)
    return db.exec(statement.order_by(MediaAsset.created_at.desc())).all()


@router.put("/{media_id}/thumbnail", response_model=MediaRead)
def set_video_thumbnail(
    media_id: uuid.UUID,
    data: ThumbnailUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_session),
):
    """Sets a video's poster image (a captured frame or a custom image)."""
    require_storage()
    asset = get_owned_media(media_id, current_user, db)
    if asset.file_type != "video":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only videos have thumbnails")
    verify_upload(data.thumbnail_path, "thumbnail", current_user)

    previous = asset.thumbnail_path
    asset.thumbnail_path = data.thumbnail_path
    asset.thumbnail_url = storage.public_url(data.thumbnail_path)
    db.add(asset)
    db.commit()
    db.refresh(asset)

    if previous and previous != data.thumbnail_path:
        storage.delete_objects([previous])
    return asset


@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_media(
    media_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_session),
):
    asset = get_owned_media(media_id, current_user, db)
    paths = [asset.storage_path, asset.thumbnail_path]
    db.delete(asset)
    db.commit()
    storage.delete_objects(paths)
    return None
