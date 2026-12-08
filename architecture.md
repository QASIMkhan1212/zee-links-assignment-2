# Architecture — Warehouse Asset Tracking Prototype

## 1. Project Goal

Build a small full-stack application connected to a server and database, where an operator can manually register warehouse assets (ID, category, photo) with an auto-recorded timestamp, view all records on a dashboard, search by Asset ID, and view individual records with their photos. The app must be responsive (usable from mobile) and designed so manual entry can later be replaced by automated data ingestion without changing the core architecture.

## 2. Tech Stack

- **Frontend:** React.js (Vite) + Tailwind CSS
- **Backend:** Python, Flask
- **Database:** Supabase (PostgreSQL) — a cloud-hosted, managed Postgres database
- **Auth:** JWT tokens, passwords hashed with Werkzeug's `generate_password_hash`
- **Image Storage:** Local filesystem (`uploads/` folder on backend), file path saved in DB
- **Communication:** REST API — JSON for data, `multipart/form-data` for the create-asset request (includes the image file)
- **Server environment:** Backend runs on a single on-premises machine (simulating a warehouse server), bound to `0.0.0.0` so other devices on the same local network (phones, other PCs) can reach it via the host machine's LAN IP.

## 3. Layered Architecture

The project is built in 4 layers, in this order:

### Layer 1 — Database Layer (Cloud)
- Cloud-hosted Supabase PostgreSQL database, not a local file
- Connected to over the network via a standard Postgres connection string (an environment variable)
- Single table: `assets`
- Schema (PostgreSQL dialect — `SERIAL` instead of SQLite's `AUTOINCREMENT`):
  ```sql
  CREATE TABLE assets (
      id SERIAL PRIMARY KEY,
      asset_id TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      photo_path TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  ```
- `created_at` is set by the database/server at insert time, never sent by the client.
- `asset_id` must be unique (prevents duplicate registration of the same asset).
- Because the database is cloud-hosted rather than a file on the server's disk, it
  isn't lost if the server machine fails, and more than one backend instance could
  share it.

### Layer 2 — Backend API Layer (Flask)
Responsible for: authentication, receiving requests, validating input, saving uploaded images to disk, writing/reading from the cloud database, serving images back, exposing search, and returning every error in one consistent structured shape.

The backend is split into modules rather than one flat file:
- `app.py` — app factory: wires the database, error handlers, and both blueprints together.
- `errors.py` — custom exception classes (`ValidationError`, `UnauthorizedError`, `NotFoundError`, `ConflictError`) and centralized handlers that turn any of them, plus Flask's own 404/405/413 and any unexpected exception, into the same JSON shape: `{ "error": { "code", "message" } }`.
- `auth/` — `routes.py` (register/login endpoints) and `utils.py` (password hashing, JWT create/verify, the `@require_auth` decorator).
- `assets/` — `routes.py` (thin HTTP routing only) and `service.py` (the actual asset business logic, raising structured errors instead of returning ad-hoc tuples).

**Required endpoints:**

| Method | Route | Auth | Purpose | Request | Response |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | — | Create an operator account | `{ username, password }` | `201` `{ token, user }` |
| POST | `/api/auth/login` | — | Log in | `{ username, password }` | `200` `{ token, user }` |
| POST | `/api/assets` | Bearer token | Create a new asset record | multipart/form-data: `asset_id`, `category`, `photo` (file) | `201` created asset record |
| GET | `/api/assets` | Bearer token | List all asset records | — | Array of asset records |
| GET | `/api/assets/{asset_id}` | Bearer token | Get one record by Asset ID | — | Single asset record |
| GET | `/api/assets/search?q=` | Bearer token | Search records by Asset ID (partial match) | query param `q` | Array of matching records |
| PUT | `/api/assets/{asset_id}` | Bearer token | Edit an asset (ID, category, photo) | multipart/form-data: `asset_id`, `category`, optional `photo`, optional `remove_photo=true` | `200` updated asset record |
| DELETE | `/api/assets/{asset_id}` | Bearer token | Delete an asset and its photo | — | `200` `{ deleted: true, asset_id }` |
| GET | `/uploads/{filename}` | — (public) | Serve a stored photo file | — | Image file |

**Backend responsibilities in detail:**
- On `POST /api/auth/register`: validate username/password, hash the password (never store it in plain text), insert the user, return a signed JWT.
- On `POST /api/auth/login`: verify the password hash, return a signed JWT (24-hour expiry) if correct.
- Every `/api/assets/*` route requires a valid `Authorization: Bearer <token>` header, checked by the `@require_auth` decorator before the route body runs.
- On `POST /api/assets`:
  1. Validate `asset_id` and `category` are not empty.
  2. Check `asset_id` doesn't already exist (raise a conflict error if duplicate).
  3. Save uploaded photo to `uploads/` with a unique filename (e.g. UUID + original extension) to avoid name collisions.
  4. Insert the record into the cloud database with server-generated `created_at`.
  5. Return the saved record including the photo path/URL.
- On `PUT /api/assets/{asset_id}`: validate the new `asset_id` and `category`, return not-found if the asset doesn't exist, and raise a conflict error if the new ID is already taken. A new photo replaces the old one, `remove_photo=true` clears it, otherwise the existing photo is kept. `created_at` is never modified. The old photo file is deleted from `uploads/` only after the database update succeeds, and a newly uploaded file is discarded if the update fails.
- On `DELETE /api/assets/{asset_id}`: delete the record (not-found if missing), then remove its photo file from `uploads/`.
- On `GET /api/assets`: return all records ordered by `created_at` descending (newest first).
- On `GET /api/assets/search?q=`: perform a `LIKE` match against `asset_id`.
- CORS must be enabled (e.g. via `flask-cors`) so the frontend (on a different device/port) can call the API across the local network.
- All image files must be served as static files (e.g. via Flask's `send_from_directory` or a static folder route) so the frontend can render them directly via URL.
- Every error path — validation, auth, not-found, conflict, oversized upload, unmatched route, or anything unexpected — goes through the same structured error response shape, never a raw stack trace or a bare string.

**Design rule for future automation:**
The core "create a record" logic must be written as one reusable function (e.g. `create_asset_record(asset_id, category, photo_filename)`), called internally by the manual-entry endpoint. This way, a future automated data source (e.g., a sensor or camera system) can call the same underlying function/logic through a new endpoint later, without changing the database layer or the existing manual endpoint.

### Layer 3 — Frontend Layer (React.js)
Responsible for: UI, form submission, displaying data, search, and responsiveness.

**Pages/Views required:**
0. **Login / Register** — a single page with a mode toggle. On success, stores the returned JWT (and username) in `localStorage`. Every other page is route-protected: no token redirects to this page. The stored token is attached automatically to every API request via an axios interceptor; a `401` response (expired/invalid token) clears the stored session and redirects back here.
1. **New Asset Entry Form**
   - Input field: Asset ID / Identification Number
   - Input field: Asset Category (text input or dropdown)
   - File input: Asset Photograph (image upload; should also support `capture="environment"` so mobile devices can use the camera directly)
   - Submit button → sends `multipart/form-data` POST to `/api/assets`
   - Timestamp is NOT entered by the user — it's handled entirely by the backend.
2. **Dashboard**
   - Displays all saved asset records (table or card list): Asset ID, Category, Date/Timestamp, thumbnail photo.
   - Search bar at the top: filters records by Asset ID by calling `/api/assets/search?q=`.
   - Each record is clickable → navigates to the detail view.
3. **Asset Detail View**
   - Shows the full record: Asset ID, Category, full timestamp, full-size photograph.
   - **Edit asset** opens the edit form; **Delete** asks for confirmation in a dialog before removing the asset.
4. **Edit Asset Form**
   - Pre-filled Asset ID and Category, plus a photo field to replace or remove the current photograph. Saving a renamed Asset ID navigates to the asset's new address; a duplicate ID shows an error and changes nothing.

**Responsiveness requirement:**
- Layout must adapt between desktop and mobile (e.g., table becomes stacked cards on small screens).
- Must be fully usable from a phone browser on the same network as the server.

### Layer 4 — Network/Deployment Layer
- Backend runs via Flask's built-in server (`app.run(host="0.0.0.0", port=8000)`) bound to `0.0.0.0` on a fixed port (e.g. 8000), making it reachable at `http://<server-LAN-IP>:8000` from any device on the same local network.
- Frontend is configured with the backend's LAN IP as its API base URL (not `localhost`), so it works when accessed from other devices (e.g. a phone on the warehouse Wi-Fi).
- Frontend can be served either via its dev server or as a built static bundle served from the same network.

## 4. Data Flow Summary

1. Operator opens the frontend (on PC or phone, connected to warehouse network).
2. Operator fills the form and uploads a photo → frontend sends `multipart/form-data` POST to backend.
3. Backend validates input, stores the photo in `uploads/`, writes the record (with server-generated timestamp) to the cloud database.
4. Backend returns the saved record to the frontend.
5. Dashboard calls `GET /api/assets` to list all records (photos rendered via their served URLs).
6. Operator can search by Asset ID (`GET /api/assets/search?q=`) or click a record to view full detail (`GET /api/assets/{asset_id}`).
7. From the detail view, the operator can edit (`PUT /api/assets/{asset_id}`) or delete (`DELETE /api/assets/{asset_id}`) the record.

## 5. Deliverables

- Full source code (frontend + backend), structured by layer as above.
- README with setup/run instructions for both backend and frontend, including how to find/set the server's LAN IP for cross-device access.
- Screenshots or short demo video of: entry form, dashboard list, search, and detail view (with photo).
