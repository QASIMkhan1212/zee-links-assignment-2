# Warehouse Asset Tracker

A full-stack app for registering warehouse assets (ID, category, photo) with
an auto-recorded timestamp, viewing them on a dashboard, searching by Asset ID,
viewing individual records with their photographs, and editing or deleting
them — with JWT authentication, structured error handling, a modular backend
architecture, and a responsive, mobile-first interface.

The database is a Supabase-hosted PostgreSQL database — reachable from
anywhere, not tied to one machine's local disk.

See `architecture.md` for the full design breakdown.

## Screenshots

**Login / Register**

![Login and register screen](docs/screenshots/login-register.png)

**Dashboard (empty state)**

![Empty dashboard](docs/screenshots/dashboard-empty.png)

**Add a new asset**

![New asset form](docs/screenshots/new-asset.png)

![New asset form filled with ID, category and photo](docs/screenshots/new-asset-filled.png)

**Dashboard with assets and search**

![Dashboard with an asset card](docs/screenshots/dashboard.png)

**Asset detail (edit / delete)**

![Asset detail page](docs/screenshots/asset-detail.png)

## Tech Stack

- Frontend: React.js (Vite) + Tailwind CSS (fonts bundled via Fontsource: Bricolage Grotesque, Geist, Geist Mono)
- Backend: Python, Flask (modular: separate `auth` and `assets` packages)
- Database: Supabase (PostgreSQL) — a cloud-hosted, managed Postgres database
- Auth: JWT (JSON Web Tokens), passwords hashed with Werkzeug's `generate_password_hash`
- Communication: REST API, with a consistent structured error format

## 1. Create a Supabase project (one-time setup)

1. Go to https://supabase.com, sign up (free tier), and click **New Project**.
2. Pick a name and set a database password — remember this password, you'll need it below.
3. Wait for the project to finish provisioning (~2 minutes).
4. Once it's ready, go to **Settings → Database**.
5. Under **Connection string**, select the **URI** tab and copy the connection string. It looks like:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxxxxxxxx.supabase.co:5432/postgres
   ```
   > **Tip:** the direct `db.xxxx.supabase.co` host is often IPv6-only and can fail on some
   > networks. If you can't connect, click **Connect** at the top of the project, choose
   > **Session pooler**, and use that URI instead. Its username is `postgres.<your-project-ref>`
   > (not plain `postgres`), for example:
   > `postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres`
6. Replace `[YOUR-PASSWORD]` in that string with the database password you set in step 2
   (no square brackets; URL-encode special characters, e.g. `@` becomes `%40`).

Keep this connection string handy for the next step.

## 2. Run the Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # on Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

On **Windows (Command Prompt)** use these instead:
```bat
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
notepad .env
```

Edit `backend/.env`:
```
DATABASE_URL=postgresql://postgres:your-actual-password@db.xxxxxxxxxxxx.supabase.co:5432/postgres
SECRET_KEY=generate-a-long-random-value-here
```
Generate a `SECRET_KEY` with:
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Then start the server:
```bash
python app.py
```

The backend starts on port `8000` and binds to `0.0.0.0`, so it's reachable
from other devices on the same network, not just `localhost`. On first run,
the `assets` and `users` tables are created automatically in your Supabase
database (visible under Supabase's **Table Editor**). Uploaded photos are
saved locally into `backend/uploads/`.

### Find the server's LAN IP

- **Windows:** `ipconfig` → look for "IPv4 Address"
- **macOS/Linux:** `ifconfig` or `ip addr` → look for your network interface's IP (e.g. `192.168.1.50`)

## 3. Run the Frontend

```bash
cd frontend
npm install
cp .env.example .env
```
(On Windows Command Prompt, use `copy .env.example .env`. The `.env` file is optional when the
backend runs on the same machine — the app defaults to `http://localhost:8000`.)

Edit `frontend/.env` and set `VITE_API_BASE_URL` to the backend server's LAN IP, e.g.:
```
VITE_API_BASE_URL=http://192.168.1.50:8000
```

Then start the dev server:
```bash
npm run dev
```

Vite will print a "Network" URL (e.g. `http://192.168.1.50:5173`) — open that
URL from any device (PC or phone) connected to the same network as the server.

## 4. Using the App

1. Open the app — you'll land on the **login page**.
2. Click **Register** to create an operator account (username + password, 6+ characters).
3. Log in — you're redirected to the dashboard, and your session (a JWT) is
   stored in the browser until you log out.
4. Click **+ New Asset** to open the entry form.
5. Enter the Asset ID, Category, and upload/take a photo, then save.
   The date/timestamp is recorded automatically by the backend.
6. Return to the dashboard to see summary counts, search by Asset ID, filter by
   category, or click a record for full detail + photo.
7. On an asset's detail page, click **Edit asset** to change its Asset ID,
   category or photo (replace or remove it), or **Delete** to permanently remove
   the asset and its photo after confirming.
8. Click **Log out** to end the session.

## Authentication

- `POST /api/auth/register` and `POST /api/auth/login` return a JWT valid for 24 hours.
- Every `/api/assets/*` endpoint requires that token in an `Authorization: Bearer <token>` header.
- The frontend attaches this automatically once logged in (see `frontend/src/api/client.js`); a
  missing, invalid, or expired token returns a `401` and the frontend redirects back to `/login`.
- `/uploads/<filename>` (serving the actual photo files) is intentionally left public, since an
  `<img>` tag can't attach a custom header — only the structured asset data is access-controlled.

## API Documentation

All error responses share one shape:
```json
{ "error": { "code": "validation_error", "message": "asset_id is required" } }
```
`code` is one of: `validation_error`, `unauthorized`, `not_found`, `conflict`, `payload_too_large`,
`method_not_allowed`, `internal_error`.

### Auth

| Method | Route | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/api/auth/register` | `{ "username", "password" }` | `201` `{ token, user }` | `400` validation, `409` username taken |
| POST | `/api/auth/login` | `{ "username", "password" }` | `200` `{ token, user }` | `400` validation, `401` invalid credentials |

### Assets — all require `Authorization: Bearer <token>`

| Method | Route | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/api/assets` | multipart form: `asset_id`, `category`, `photo` (file, optional) | `201` asset record | `400` validation, `401` unauthorized, `409` duplicate asset_id, `413` file too large |
| GET | `/api/assets` | — | `200` array of records | `401` unauthorized |
| GET | `/api/assets/search?q=` | — | `200` array of matching records | `401` unauthorized |
| GET | `/api/assets/<asset_id>` | — | `200` asset record | `401` unauthorized, `404` not found |
| PUT | `/api/assets/<asset_id>` | multipart form: `asset_id` (new ID, optional), `category`, `photo` (new file, optional), `remove_photo=true` (optional) | `200` updated asset record | `400` validation, `401` unauthorized, `404` not found, `409` duplicate asset_id, `413` file too large |
| DELETE | `/api/assets/<asset_id>` | — | `200` `{ deleted: true, asset_id }` | `401` unauthorized, `404` not found |
| GET | `/uploads/<filename>` | — (public) | `200` image file | `404` not found |

Editing never changes the recorded `created_at` timestamp. A replaced, removed or deleted
photo is also removed from `backend/uploads/` once the database change succeeds.

**Example — register, then create an asset:**
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"qasim","password":"secret123"}'
# -> {"token": "eyJ...", "user": {"id": 1, "username": "qasim"}}

curl -X POST http://localhost:8000/api/assets \
  -H "Authorization: Bearer eyJ..." \
  -F "asset_id=WH-001" -F "category=Forklift"
```

## Why a cloud database

The original prototype used a local SQLite file, which only existed on one
machine's disk. Supabase provides a fully managed, cloud-hosted PostgreSQL
database instead, so:

- The data isn't lost if the server machine's disk fails
- Multiple backend instances (e.g. a second server, or a serverless deployment)
  can share the same database
- You get a real dashboard (Table Editor, SQL Editor, logs) for inspecting data
  without writing any extra code
- Postgres' own `UNIQUE` constraint and transactional guarantees are what
  back the duplicate-asset-ID check

## Future Automation Path

In `backend/assets/service.py`, record creation is split into two independent pieces:

- `update_asset_record(...)` and `delete_asset_record(asset_id)` — edit and
  delete an existing record, including cleaning up the old photo file.
- `create_asset_record(asset_id, category, photo_filename)` — the core
  logic: validation, duplicate checking, and the database write. It takes
  a plain filename string (or `None`), never a file object, so it has no
  dependency on how a photo arrived.
- `save_uploaded_photo(photo_file)` — resolves a *browser* file upload
  into a saved file + filename. This is the only piece specific to manual
  entry.

The manual-entry route (`POST /api/assets`) calls `save_uploaded_photo()`
first, then passes the resulting filename into `create_asset_record()`.

A future automated source (e.g. a camera or sensor system) would plug in
with its own small resolver — saving its own captured image to `uploads/`
however it produces one — and then call `create_asset_record()` the exact
same way, through a new endpoint. No changes to the database schema, the
core logic, or the existing manual entry flow are needed.

## Project Structure

```
warehouse-asset-tracker/
├── backend/
│   ├── app.py               # App factory: wires DB, error handlers, blueprints (Layer 2)
│   ├── database.py          # Supabase/Postgres connection + schema (Layer 1)
│   ├── errors.py            # Custom exceptions + centralized structured error handlers
│   ├── auth/
│   │   ├── routes.py        # /api/auth/register, /api/auth/login
│   │   └── utils.py         # password hashing, JWT create/verify, @require_auth
│   ├── assets/
│   │   ├── routes.py        # /api/assets/* HTTP routes (thin — just wiring)
│   │   └── service.py       # asset business logic (create, update, delete, search)
│   ├── requirements.txt
│   ├── .env.example         # DATABASE_URL + SECRET_KEY template
│   └── uploads/              # stored asset photos
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx     # login + register
│   │   │   ├── Dashboard.jsx # summary, search, category filter, asset cards
│   │   │   ├── NewAsset.jsx
│   │   │   ├── AssetDetail.jsx # details + edit/delete actions
│   │   │   └── EditAsset.jsx
│   │   ├── components/       # AppShell, AssetTag, PhotoPicker, ConfirmDialog, Notice, icons, ...
│   │   ├── lib/format.js     # date formatting helpers
│   │   ├── api/client.js     # axios instance, auth token interceptor
│   │   ├── App.jsx           # routing + route protection
│   │   └── main.jsx
│   ├── tailwind.config.js    # design tokens (colors, fonts)
│   └── package.json
├── architecture.md
└── README.md
```
