---
name: predeploy
description: Run Explora's pre-deployment checklist (tests, build, secrets, security, privacy, UX basics) and report what passes and what still needs doing. Use when the user says "predeploy", "ready to deploy", "launch checklist", or asks whether Explora is ready to go live.
---

# Explora pre-deployment checklist

Explora is a React (Vite) frontend hosted as static files and a FastAPI backend
hosted from `backend/Dockerfile`, with Postgres and file storage on Supabase.
The README's "Deploying" and "Known limitations" sections are the source of
truth for how it is deployed; read them first.

## How to run this checklist

- Go through every section in order. For each item, **check the code**. Don't
  assume it passes.
- **Small, safe fixes** (a missing alt attribute, a leftover `console.log`, a
  lint error): fix them and say what you changed.
- **Bigger changes** (new pages, rate limiting, new dependencies, anything
  touching auth or the database): don't make them. List them as "needs doing"
  with a short plan, and ask before starting.
- Never print the values of secrets. Say only whether they are set or missing.
- Finish with the summary table described at the end.

## 1. Tests, lint and build

Run each command and report failures with the relevant output:

```bash
cd backend && pytest -v
cd frontend && npm test
cd frontend && npm run lint
cd frontend && npm run build
```

After the build, check the size of the JS files in `frontend/dist/assets/`. Flag
any single file over about 500 KB.

## 2. Secrets stay on the backend

- Search `frontend/src` and the built `frontend/dist` for `SUPABASE_KEY`,
  `SECRET_KEY`, `service_role`, `DATABASE_URL`, and anything that looks like a
  JWT or API key. The only env var the frontend may use is `VITE_API_URL`.
- Confirm `git ls-files` lists no `.env` files (only `.env.example`), and that
  `.gitignore` covers `.env` and `.claude/settings.local.json`.
- Check `backend/.env.example` still uses placeholder values, not real ones.

## 3. Backend security

- **Rate limiting** on `/login` and `/signup` (README known limitation). Report
  whether it exists. If not, propose a plan (e.g. `slowapi`) without building it.
- **CORS:** `backend/config.py` should only allow localhost plus the origins in
  `CORS_ORIGINS`, with no `*` wildcard.
- **DEBUG** must default to off, and `/debug/latency` must be unavailable when it
  is off.
- **Upload limits:** check `MAX_VIDEO_BYTES` and the image size limit, and that
  the backend checks file type and size, not just the frontend.
- **RLS:** every table in `backend/models.py` must have RLS enabled in a migration
  (see `migrations/versions/0004_enable_row_level_security.py`). Flag any table
  added since then that isn't covered.
- **Passwords:** confirm bcrypt hashing and a minimum password length on signup.

## 4. Privacy and legal

Explora stores emails and personal travel photos, so:

- Is there a **privacy policy** page? It should say what is stored (email,
  photos/videos, journal content), where it is stored (Supabase), and how to
  get data deleted.
- Is there a short **terms** page (users own their content, no illegal
  uploads, the service is provided as-is)?
- Can a user **delete their account and media**? If not, list it as needs doing.
- Are the privacy and terms pages linked from the login/signup page?
- A cookie banner is **not** needed unless analytics or other tracking cookies
  have been added. Check for any, and flag it if they have.

## 5. Forms and validation

Check the login, signup and journal details forms (`LoginPage.jsx`,
`JournalDetailsModal.jsx`):

- Required fields are enforced and email format is checked.
- Error messages are clear (wrong password, email already used, network error).
- Text length limits match the backend's limits, and the backend enforces them too.

## 6. Images and performance

- Are large photos **resized or compressed in the browser before upload**
  (`frontend/src/media/`)? If not, propose a plan. Phone photos are often 3–8 MB.
- Check images in `frontend/src/assets/`. Flag any over about 300 KB.

## 7. Mobile and accessibility

- Login, homepage and journal viewer should be usable at 375px width.
- The editor may be desktop-only, but on small screens it should show a
  friendly "best on a larger screen" message rather than a broken layout.
- Every `<img>` in the app's own UI has meaningful `alt` text (or `alt=""` if
  decorative). User-uploaded media is exempt.
- Icon-only buttons have an `aria-label`.
- Flag any obviously low-contrast text (light grey on white, text over photos
  without a backdrop).

## 8. Basics in `frontend/index.html`

- `<title>`, a `<meta name="description">`, and a favicon are present.
- The static host must send every path to `index.html`. Check for a rewrite
  config (e.g. `vercel.json` or `public/_redirects`) and flag it if missing.

## 9. Code clean-up

- No leftover `console.log` or `print()` debugging (`console.warn`/`error` for
  real errors is fine).
- No `TODO`/`FIXME` comments that would block launch. List any you find.

## 10. Deploy config reminders

You can't see the hosting dashboards, so **list these for the user to confirm**
rather than marking them as passed:

- Backend: `DATABASE_URL` uses the Supabase **pooler** string, `SECRET_KEY` is a
  new value (not the local one), `DEBUG` is false, and `CORS_ORIGINS` is set to
  the live frontend URL.
- Frontend: `VITE_API_URL` points at the live backend, and the site is built with
  `npm run build` (output `dist`), not the dev-server Dockerfile.
- Whether production shares a database with local development (see README notes).
- Supabase backups are on.
- After deploying: `https://<backend>/health` returns ok, then sign up and
  create a journal with a photo on the live site.

## Final report

End with a table like this, then a short "Needs doing before launch" list
ordered by importance:

| # | Section | Status | Notes |
|---|---|---|---|
| 1 | Tests, lint, build | ✅ / ⚠️ / ❌ | ... |

✅ = passes, ⚠️ = works but should improve, ❌ = blocks launch.
Also list any fixes you made during the run.
