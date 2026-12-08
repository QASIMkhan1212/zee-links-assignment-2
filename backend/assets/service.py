"""
Assets module — business logic (Layer 2's core, separated from routing).

create_asset_record() is kept as one reusable function so a future
automated data source (e.g. a sensor/camera system) can call it directly
later without duplicating validation or DB logic. It takes an
already-resolved photo_filename (a plain string, or None) — never a file
object — so it has no dependency on how that photo was produced or saved.
A manual entry resolves a FileStorage into a filename via
save_uploaded_photo() first (see routes.py); an automated source would do
its own resolution and then call this function the exact same way.
"""

import os
import uuid
from datetime import datetime

import psycopg2

from database import get_connection
from errors import ValidationError, ConflictError, NotFoundError

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def format_asset(record):
    """Add a usable photo URL to a raw asset record for the API response."""
    return {
        "id": record["id"],
        "asset_id": record["asset_id"],
        "category": record["category"],
        "photo_url": f"/uploads/{record['photo_path']}" if record["photo_path"] else None,
        "created_at": record["created_at"].isoformat() if record["created_at"] else None,
    }


def save_uploaded_photo(photo_file):
    """Save a Flask/Werkzeug FileStorage (manual browser upload) to disk.
    Returns the saved filename, or None if no photo was provided."""
    if not photo_file or not photo_file.filename:
        return None
    if not allowed_file(photo_file.filename):
        raise ValidationError("Unsupported image file type")
    ext = photo_file.filename.rsplit(".", 1)[1].lower()
    photo_filename = f"{uuid.uuid4().hex}.{ext}"
    photo_file.save(os.path.join(UPLOAD_DIR, photo_filename))
    return photo_filename


def delete_photo_file(photo_filename):
    """Remove a stored photo from disk. Safe to call with None or a file
    that is already gone. basename() keeps it from ever leaving UPLOAD_DIR."""
    if not photo_filename:
        return
    try:
        os.remove(os.path.join(UPLOAD_DIR, os.path.basename(photo_filename)))
    except FileNotFoundError:
        pass


def create_asset_record(asset_id, category, photo_filename=None):
    if not asset_id or not asset_id.strip():
        raise ValidationError("asset_id is required")
    if not category or not category.strip():
        raise ValidationError("category is required")

    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id FROM assets WHERE asset_id = %s", (asset_id.strip(),))
    if cur.fetchone():
        conn.close()
        raise ConflictError(f"Asset ID '{asset_id}' already exists")

    # The existence check above and the insert below are not atomic: under
    # concurrent requests, two requests for the same new asset_id can both
    # pass the check before either has inserted. The database's own UNIQUE
    # constraint is the real guarantee against duplicates; this try/except
    # just turns that guarantee's failure into the same structured conflict
    # error instead of an unhandled 500.
    try:
        cur.execute(
            "INSERT INTO assets (asset_id, category, photo_path, created_at) "
            "VALUES (%s, %s, %s, %s) RETURNING id",
            (asset_id.strip(), category.strip(), photo_filename, datetime.now()),
        )
        new_id = cur.fetchone()["id"]
        conn.commit()
    except psycopg2.IntegrityError:
        conn.rollback()
        conn.close()
        raise ConflictError(f"Asset ID '{asset_id}' already exists")

    cur.execute("SELECT * FROM assets WHERE id = %s", (new_id,))
    new_record = cur.fetchone()
    conn.close()
    return format_asset(new_record)


def list_all_assets():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM assets ORDER BY created_at DESC")
    records = cur.fetchall()
    conn.close()
    return [format_asset(r) for r in records]


def search_assets_by_id(q):
    # Escape SQL LIKE's own wildcard characters so a literal % or _ in a
    # real asset ID (e.g. "WH_001") is matched as itself, not as a wildcard.
    escaped_q = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM assets WHERE asset_id LIKE %s ESCAPE '\\' ORDER BY created_at DESC",
        (f"%{escaped_q}%",),
    )
    records = cur.fetchall()
    conn.close()
    return [format_asset(r) for r in records]


def get_asset_by_id(asset_id):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM assets WHERE asset_id = %s", (asset_id,))
    record = cur.fetchone()
    conn.close()
    if not record:
        raise NotFoundError("Asset not found")
    return format_asset(record)


def update_asset_record(current_asset_id, new_asset_id, category,
                        new_photo_filename=None, remove_photo=False):
    """Edit an existing asset. The recorded timestamp is never changed.

    Photo handling: a new photo replaces the old one; remove_photo clears it;
    otherwise the existing photo is kept. The old file is only deleted from
    disk after the database update has succeeded.
    """
    new_asset_id = (new_asset_id or "").strip()
    category = (category or "").strip()
    if not new_asset_id:
        raise ValidationError("asset_id is required")
    if not category:
        raise ValidationError("category is required")

    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM assets WHERE asset_id = %s", (current_asset_id,))
        existing = cur.fetchone()
        if not existing:
            raise NotFoundError("Asset not found")

        old_photo = existing["photo_path"]
        if new_photo_filename:
            photo_path = new_photo_filename
        elif remove_photo:
            photo_path = None
        else:
            photo_path = old_photo

        try:
            cur.execute(
                "UPDATE assets SET asset_id = %s, category = %s, photo_path = %s "
                "WHERE id = %s",
                (new_asset_id, category, photo_path, existing["id"]),
            )
            conn.commit()
        except psycopg2.IntegrityError:
            # UNIQUE constraint: renamed to an Asset ID that already exists
            conn.rollback()
            raise ConflictError(f"Asset ID '{new_asset_id}' already exists")

        cur.execute("SELECT * FROM assets WHERE id = %s", (existing["id"],))
        record = cur.fetchone()
    finally:
        conn.close()

    if photo_path != old_photo:
        delete_photo_file(old_photo)
    return format_asset(record)


def delete_asset_record(asset_id):
    """Delete an asset and its photo file."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "DELETE FROM assets WHERE asset_id = %s RETURNING photo_path", (asset_id,)
        )
        row = cur.fetchone()
        if not row:
            raise NotFoundError("Asset not found")
        conn.commit()
    finally:
        conn.close()
    delete_photo_file(row["photo_path"])
