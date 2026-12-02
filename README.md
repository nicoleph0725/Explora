# Explora

A digital travel journal: build scrapbook-style pages from photos, videos, stickers and text, then flip through them like a book.

> **Status:** work in progress, run locally. Not deployed, so not hardened for public traffic. See [Known limitations](#known-limitations).

## Features

- **Free-form canvas editor:** drag, resize, rotate and layer photos, videos, stickers and text on each page, with undo/redo and keyboard shortcuts.
- **Autosave that survives a refresh:** every edit is backed up to localStorage straight away and synced to the backend after a 700ms debounce, so a refresh, a closed tab or an expired login doesn't lose work.
- **Photo and video uploads:** files go straight from the browser to Supabase Storage through signed upload URLs. Videos get a poster image, either a captured frame or a custom upload.
- **Journal viewer:** read a finished journal as a two-page book spread, with a lightbox for media.
- **Accounts:** sign-up and login with JWT bearer tokens. Each user only sees their own journals and media.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, Axios |
| Backend | Python 3.12, FastAPI, SQLModel (SQLAlchemy), Alembic |
| Data | PostgreSQL (journals and pages), Supabase Storage (media files) |
| Auth | JWT (python-jose), bcrypt password hashing (passlib) |
| Tooling | Docker Compose, GitHub Actions, pytest, Vitest, ESLint |

## Architecture

```
React (Vite)  ──JSON + Bearer JWT──▶  FastAPI  ──SQLModel──▶  PostgreSQL
     │                                   │
     │  1. ask for signed upload URL ───▶│──▶ Supabase Storage (signs URL)
     │  2. PUT file directly ───────────────▶ Supabase Storage
     │  3. register upload ─────────────▶│──▶ checks object, saves MediaAsset row
```

### Data model

- **User:** has many journals and media assets.
- **Journal:** title, destination, description, cover image. Has many pages.
- **Page:** page number, background, and an `elements` JSON column holding the canvas state (position, size, rotation, z-index and content of every element). The editor always reads and writes a page as a whole, so one JSON column avoids a join per element.
- **MediaAsset:** storage path, public URL, type, size, dimensions, video duration and thumbnail. The file itself lives in object storage, not the database.

### Autosave

`frontend/src/scrapbook/hooks/useScrapbookAutosave.js`, `frontend/src/api/drafts.js`

1. **Every edit is stored locally straight away,** in two places:
   - an in-memory journal cache, so switching between the editor and the viewer is instant;
   - a localStorage draft (`explora_draft_<journalId>`), so unsaved edits survive a refresh, a closed tab or a crash.
2. **Backend writes are debounced by 700ms.** Dragging fires an update every animation frame (~16ms), so a burst of edits is sent as one request with the final state. In a scripted benchmark session (`npm run bench:autosave`), this cut backend writes from 368 to 10.
3. **A draft is deleted only once the backend confirms the latest state.** If newer edits arrived while a save was in flight, or the save failed, the draft stays.
4. **Leftover drafts are recovered** in two ways. The homepage pushes them to the backend when it loads, and opening a journal in the editor restores its draft and saves it straight away.
5. **New journals are created exactly once,** even if more edits arrive while the create request is in flight.
6. **Failed saves show an error state** instead of "saved". A 401 logs the user out but keeps their drafts, so edits are restored after logging back in. Choosing to log out clears all drafts from the browser.
7. **A full localStorage doesn't break editing:** the backup is skipped with a warning and the backend save still runs.

On the server, `PUT /journals/{id}/pages` replaces a journal's pages with one `DELETE` plus one batched `INSERT` in a single transaction.

### Media uploads

`backend/media.py`, `backend/storage.py`, `frontend/src/api/media.js`

1. The client sends `POST /media/upload-url` with the file's type and size. The backend checks both against an allow-list and size limits (images 15MB, videos 50MB). It then picks a path namespaced by user (`pictures/<user_id>/<uuid>.jpg`) and asks Supabase for a signed upload URL for that single object.
2. The browser `PUT`s the file straight to that URL, with upload progress. File bytes never pass through the API server, and the Supabase secret key never leaves the backend.
3. The client sends `POST /media` to register the upload. A signed URL can't enforce size or type, so the backend reads the stored object's real size and content type. If either is invalid, it deletes the file and rejects the request. It also checks that the path belongs to the current user.
4. Deleting a journal or media asset also deletes its files from storage, on a best-effort basis.

The canvas API rejects inline `data:` URLs for media fields, so large base64 blobs can't end up in the database.

## API

All routes except `/auth/signup`, `/auth/token` and `/health` need `Authorization: Bearer <token>`. Interactive docs are at `http://localhost:8000/docs` while the backend runs.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/signup` | Create an account, returns a token |
| POST | `/auth/token` | Log in (OAuth2 password form), returns a token |
| GET | `/auth/users/me/` | Current user |
| GET | `/journals/` | List journals (summaries with page counts) |
| POST | `/journals/` | Create a journal |
| GET | `/journals/{id}` | Journal with all pages |
| PUT | `/journals/{id}` | Update title, destination, description or cover |
| PUT | `/journals/{id}/pages` | Autosave: replace all pages |
| DELETE | `/journals/{id}` | Delete a journal, its pages and its media |
| POST | `/media/upload-url` | Get a signed upload URL |
| POST | `/media` | Register an uploaded file |
| GET | `/media` | List uploads (filter by journal or kind) |
| PUT | `/media/{id}/thumbnail` | Set a video's poster image |
| DELETE | `/media/{id}` | Delete an upload |

## Running locally

### Prerequisites

- Python 3.12, Node 22
- A PostgreSQL database
- A Supabase project with a storage bucket (optional: without it, media routes return 503 and everything else works)

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env           # then fill in DATABASE_URL, SECRET_KEY, SUPABASE_*
alembic upgrade head
python main.py                 # http://localhost:8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

### Docker

```bash
docker compose up --build      # needs backend/.env
```

## Testing

```bash
cd backend && pytest -v        # 30 tests: auth, journals, media, validation
cd frontend && npm test        # 19 Vitest tests: autosave hook, local drafts
npm run bench:autosave         # prints the debounce benchmark table
```

Backend tests run against in-memory SQLite, and Supabase is replaced with an in-memory fake, so no external services are needed. GitHub Actions runs the backend suite on every push and pull request that touches `backend/`.

## Known limitations

These are the next things I'd address before deploying:

- **Token storage:** the JWT lives in `localStorage` and lasts 7 days, with no refresh or revocation. An httpOnly cookie with shorter-lived access tokens and a refresh token would be safer.
- **No rate limiting** on login or signup, and signup reveals whether an email is already registered.
- **Media is publicly readable** by URL. Paths contain random UUIDs, so they're hard to guess, but private journals would need signed download URLs.
- **Canvas JSON isn't size-limited or schema-validated** beyond the media-field check, and journal fields such as `cover_image_url` accept any URL.
- **Last write wins:** autosave replaces all pages, so editing the same journal in two tabs or on two devices can overwrite changes. A local draft that was never saved also takes priority over the server copy when that journal is next opened in the same browser, even if it was edited elsewhere in the meantime. A version number checked on save would detect both conflicts.
- **Drafts aren't tied to a user:** if a session expires and someone else logs in on the same browser, the first user's leftover drafts are sent for the new user's account. The backend rejects them (404) because the journals belong to someone else, and the drafts are then discarded, so the first user loses those unsaved edits. Storing the user id with each draft would fix this.
- **Dev-only setup:** CORS allows only localhost, and the frontend Docker image runs the Vite dev server rather than a production build.
- **CI covers the backend only;** frontend tests and lint run locally.
