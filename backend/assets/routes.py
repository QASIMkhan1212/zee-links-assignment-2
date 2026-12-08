"""
Assets module routes. All asset endpoints require a valid auth token.
Routing/HTTP concerns only — the actual logic lives in assets/service.py.
"""

from flask import Blueprint, request, jsonify, send_from_directory

from assets.service import (
    save_uploaded_photo,
    create_asset_record,
    list_all_assets,
    search_assets_by_id,
    get_asset_by_id,
    update_asset_record,
    delete_asset_record,
    delete_photo_file,
    UPLOAD_DIR,
)
from auth.utils import require_auth

assets_bp = Blueprint("assets", __name__, url_prefix="/api/assets")
uploads_bp = Blueprint("uploads", __name__, url_prefix="/uploads")


@assets_bp.route("", methods=["POST"])
@require_auth
def create_asset():
    asset_id = request.form.get("asset_id")
    category = request.form.get("category")
    photo_file = request.files.get("photo")

    photo_filename = save_uploaded_photo(photo_file)
    record = create_asset_record(asset_id, category, photo_filename)
    return jsonify(record), 201


@assets_bp.route("", methods=["GET"])
@require_auth
def list_assets():
    return jsonify(list_all_assets())


@assets_bp.route("/search", methods=["GET"])
@require_auth
def search_assets():
    q = request.args.get("q", "").strip()
    return jsonify(search_assets_by_id(q))


@assets_bp.route("/<path:asset_id>", methods=["GET"])
@require_auth
def get_asset(asset_id):
    return jsonify(get_asset_by_id(asset_id))


@assets_bp.route("/<path:asset_id>", methods=["PUT"])
@require_auth
def update_asset(asset_id):
    new_asset_id = request.form.get("asset_id", asset_id)
    category = request.form.get("category")
    remove_photo = request.form.get("remove_photo") == "true"
    photo_file = request.files.get("photo")

    photo_filename = save_uploaded_photo(photo_file)
    try:
        record = update_asset_record(
            asset_id, new_asset_id, category, photo_filename, remove_photo
        )
    except Exception:
        # The update failed (validation, duplicate ID, ...): don't leave the
        # newly uploaded photo orphaned on disk.
        delete_photo_file(photo_filename)
        raise
    return jsonify(record)


@assets_bp.route("/<path:asset_id>", methods=["DELETE"])
@require_auth
def delete_asset(asset_id):
    delete_asset_record(asset_id)
    return jsonify({"deleted": True, "asset_id": asset_id})


@uploads_bp.route("/<filename>", methods=["GET"])
def serve_upload(filename):
    # Left public (no @require_auth): <img> tags can't attach custom
    # headers, so protecting this would require the frontend to fetch
    # images as blobs instead of plain <img src="...">. The photos
    # themselves are the least sensitive part of an asset record; the
    # structured data (which asset exists, its category, when it was
    # logged) is what's protected above.
    return send_from_directory(UPLOAD_DIR, filename)
