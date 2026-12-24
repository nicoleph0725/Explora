"""
Export one journal as the read-only demo shown on the login page.

Usage (from backend/):
    python export_demo.py <journal_id>

Writes frontend/src/demo/demoJournal.json in the same shape as GET /journals/{id}.
Re-run it after editing the journal, then rebuild the frontend.
Media URLs point at Supabase Storage, so the files must stay there for the demo to work.
"""
import json
import sys
import uuid
from pathlib import Path

from sqlmodel import Session

from database import engine
from journals import format_journal
from models import Journal

OUTPUT = Path(__file__).resolve().parent.parent / "frontend" / "src" / "demo" / "demoJournal.json"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Usage: python export_demo.py <journal_id>")
    with Session(engine) as db:
        journal = db.get(Journal, uuid.UUID(sys.argv[1]))
        if journal is None:
            sys.exit("Journal not found")
        data = format_journal(journal, pages=journal.pages)

    # A non-UUID id makes the frontend treat it as local data and never call the API.
    data["id"] = "demo"
    for page in data["pages"]:
        page["id"] = f"demo-page-{page['pageNumber']}"

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT} ({len(data['pages'])} pages)")


if __name__ == "__main__":
    main()
