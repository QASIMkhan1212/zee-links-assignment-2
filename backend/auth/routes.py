"""
Auth module routes: /api/auth/register and /api/auth/login.
"""

import psycopg2
from flask import Blueprint, request, jsonify

from database import get_connection
from errors import ValidationError, ConflictError, UnauthorizedError
from auth.utils import hash_password, verify_password, create_token

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if not username:
        raise ValidationError("username is required")
    if not password or len(password) < 6:
        raise ValidationError("password must be at least 6 characters")

    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO users (username, password_hash) VALUES (%s, %s) RETURNING id",
            (username, hash_password(password)),
        )
        user_id = cur.fetchone()["id"]
        conn.commit()
    except psycopg2.IntegrityError:
        conn.rollback()
        conn.close()
        raise ConflictError(f"Username '{username}' is already taken")
    conn.close()

    token = create_token(user_id, username)
    return jsonify({"token": token, "user": {"id": user_id, "username": username}}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if not username or not password:
        raise ValidationError("username and password are required")

    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE username = %s", (username,))
    user = cur.fetchone()
    conn.close()

    if not user or not verify_password(password, user["password_hash"]):
        raise UnauthorizedError("Invalid username or password")

    token = create_token(user["id"], user["username"])
    return jsonify({"token": token, "user": {"id": user["id"], "username": user["username"]}}), 200
