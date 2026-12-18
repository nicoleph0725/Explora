import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlmodel import Session, delete, func, select

import storage
from auth.accounts import get_current_user
from database import get_session
from models import Journal, MediaAsset, Page, User

router = APIRouter(prefix="/journals", tags=["journals"])

DEFAULT_BG_COLOR = "#FAF6F0"
DEFAULT_PATTERN = "plain"

# Element fields that reference media. Media must live in object storage, so
# inline base64 ("data:...") payloads are rejected instead of bloating the DB.
MEDIA_FIELDS = ("imageUrl", "videoUrl", "posterUrl")

UNTITLED = "Untitled"
MAX_TITLE_LENGTH = 120
MAX_DESTINATION_LENGTH = 120
MAX_DESCRIPTION_LENGTH = 600


# ==========================================
# Schemas (Data Transfer Objects)
# ==========================================

class PageIn(BaseModel):
    """A page as sent by the editor."""

    pageNumber: Optional[int] = None
    bgColor: Optional[str] = None
    bgPattern: Optional[str] = None
    elements: List[Dict[str, Any]] = Field(default_factory=list)

    @field_validator("elements")
    @classmethod
    def no_inline_media(cls, elements: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        for el in elements:
            for field in MEDIA_FIELDS:
                value = el.get(field)
                if isinstance(value, str) and value.startswith("data:"):
                    raise ValueError(f"'{field}' must be an uploaded media URL, not inline data")
        return elements

    def to_record(self, journal_id: uuid.UUID, fallback_number: int) -> Page:
        now = datetime.now(timezone.utc)
        return Page(
            journal_id=journal_id,
            page_number=self.pageNumber or fallback_number,
            background_color=self.bgColor or DEFAULT_BG_COLOR,
            template_id=self.bgPattern or DEFAULT_PATTERN,
            elements=self.elements,
            created_at=now,
            updated_at=now,
        )


class JournalDetails(BaseModel):
    """The editable details shown on a journal's card and first page. Blank fields are stored as empty."""

    title: Optional[str] = Field(default=None, max_length=MAX_TITLE_LENGTH)
    destination: Optional[str] = Field(default=None, max_length=MAX_DESTINATION_LENGTH)
    description: Optional[str] = Field(default=None, max_length=MAX_DESCRIPTION_LENGTH)
    cover_image_url: Optional[str] = None

    @field_validator("title", "destination", "description", "cover_image_url", mode="before")
    @classmethod
    def blank_to_none(cls, value: Any) -> Any:
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value


class JournalCreate(JournalDetails):
    pages: Optional[List[PageIn]] = None


class JournalUpdate(JournalDetails):
    pass


class PagesSyncRequest(BaseModel):
    title: Optional[str] = None
    pages: List[PageIn]


# ==========================================
# Helpers
# ==========================================

def welcome_page(title: str) -> PageIn:
    return PageIn(
        pageNumber=1,
        bgPattern="dots",
        elements=[
            {
                "id": "el-welcome-title", "type": "text", "x": 200, "y": 80, "width": 360,
                "text": title, "fontFamily": "Playfair Display", "fontSize": 32, "fontWeight": "bold",
                "color": "#722F37", "textAlign": "center", "rotation": 0, "zIndex": 1,
            },
            {
                "id": "el-welcome-note", "type": "text", "x": 180, "y": 160, "width": 400,
                "text": "Click items from the left sidebar to add photos, stickers, and notes! "
                        "Drag them anywhere on the page.",
                "fontFamily": "Caveat", "fontSize": 22, "color": "#555", "textAlign": "center",
                "rotation": 0, "zIndex": 2,
            },
        ],
    )


def get_owned_journal(journal_id: uuid.UUID, user: User, db: Session) -> Journal:
    journal = db.get(Journal, journal_id)
    if not journal or journal.user_id != user.id:
        raise HTTPException(status_code=404, detail="Scrapbook journal not found")
    return journal


def format_page(page: Page) -> Dict[str, Any]:
    return {
        "id": str(page.id),
        "pageNumber": page.page_number,
        "title": f"Page {page.page_number}",
        "bgColor": page.background_color or DEFAULT_BG_COLOR,
        "bgPattern": page.template_id or DEFAULT_PATTERN,
        "elements": page.elements or [],
    }


def format_journal(journal: Journal, pages: Optional[List[Page]] = None, page_count: Optional[int] = None) -> Dict[str, Any]:
    """`pages=None` returns a summary (no page bodies), used by the journal list."""
    data = {
        "id": str(journal.id),
        "title": journal.title,
        "description": journal.description,
        "cover_image_url": journal.cover_image_url,
        "destination": journal.destination,
        "page_count": len(pages) if pages is not None else (page_count or 0),
        "created_at": journal.created_at.isoformat() if journal.created_at else None,
        "updated_at": journal.updated_at.isoformat() if journal.updated_at else None,
    }
    if pages is not None:
        data["pages"] = [format_page(p) for p in sorted(pages, key=lambda p: p.page_number)]
    return data


# ==========================================
# API Routes
# ==========================================

@router.get("/")
def list_journals(current_user: User = Depends(get_current_user), db: Session = Depends(get_session)):
    """List the user's journals (summaries only; fetch one journal for its pages)."""
    page_counts = (
        select(Page.journal_id, func.count(Page.id).label("page_count"))
        .group_by(Page.journal_id)
        .subquery()
    )
    rows = db.exec(
        select(Journal, page_counts.c.page_count)
        .outerjoin(page_counts, page_counts.c.journal_id == Journal.id)
        .where(Journal.user_id == current_user.id)
        .order_by(Journal.updated_at.desc())
    ).all()
    return [format_journal(journal, page_count=count) for journal, count in rows]


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_journal(
    data: JournalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Create a journal with the given pages, or a single welcome page."""
    now = datetime.now(timezone.utc)
    title = data.title or UNTITLED
    journal = Journal(
        user_id=current_user.id,
        title=title,
        description=data.description,
        cover_image_url=data.cover_image_url,
        destination=data.destination,
        created_at=now,
        updated_at=now,
    )
    db.add(journal)
    db.flush()  # assigns journal.id without a separate commit

    pages_in = data.pages or [welcome_page(title)]
    pages = [p.to_record(journal.id, idx + 1) for idx, p in enumerate(pages_in)]
    db.add_all(pages)
    db.commit()
    db.refresh(journal)
    return format_journal(journal, pages=journal.pages)


@router.get("/{journal_id}")
def get_journal(
    journal_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Fetch one journal with all of its pages and canvas elements."""
    journal = get_owned_journal(journal_id, current_user, db)
    return format_journal(journal, pages=journal.pages)


@router.put("/{journal_id}")
def update_journal_metadata(
    journal_id: uuid.UUID,
    data: JournalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Update title, destination, description, or cover image."""
    journal = get_owned_journal(journal_id, current_user, db)
    changes = data.model_dump(exclude_unset=True)
    if "title" in changes:
        changes["title"] = changes["title"] or UNTITLED  # the title column is required
    for field, value in changes.items():
        setattr(journal, field, value)
    journal.updated_at = datetime.now(timezone.utc)
    db.add(journal)
    db.commit()
    db.refresh(journal)
    return format_journal(journal, pages=journal.pages)


@router.put("/{journal_id}/pages")
def sync_journal_pages(
    journal_id: uuid.UUID,
    data: PagesSyncRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Autosave: replace all pages of a journal with the editor's current state."""
    journal = get_owned_journal(journal_id, current_user, db)
    if data.title:
        journal.title = data.title
    journal.updated_at = datetime.now(timezone.utc)
    db.add(journal)

    # Replace pages wholesale: one DELETE plus one batched INSERT. Page ids are
    # always generated here; client-side ids are only React keys.
    db.exec(delete(Page).where(Page.journal_id == journal.id))
    new_pages = [p.to_record(journal.id, idx + 1) for idx, p in enumerate(data.pages)]
    db.add_all(new_pages)

    # Read response values before commit; afterwards the journal is expired and
    # accessing it would trigger extra queries to reload it and its pages
    response = {
        "status": "saved",
        "journal_id": str(journal.id),
        "updated_at": journal.updated_at.isoformat(),
        "pages_count": len(new_pages),
    }
    db.commit()
    return response


@router.delete("/{journal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_journal(
    journal_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Delete a journal, its pages, and the media uploaded to it."""
    journal = get_owned_journal(journal_id, current_user, db)
    media = db.exec(select(MediaAsset).where(MediaAsset.journal_id == journal.id)).all()
    storage_paths = [path for m in media for path in (m.storage_path, m.thumbnail_path)]

    for asset in media:
        db.delete(asset)
    db.delete(journal)
    db.commit()

    storage.delete_objects(storage_paths)
    return None
