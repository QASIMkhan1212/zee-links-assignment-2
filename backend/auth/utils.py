"""
Auth utilities: password hashing, JWT creation/verification, and the
@require_auth decorator that protects routes.
"""

import os
import datetime
from functools import wraps

import jwt
from flask import request
from werkzeug.security import generate_password_hash, check_password_hash

from errors import UnauthorizedError

SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me-in-production")
TOKEN_EXPIRY_HOURS = 24


def hash_password(password):
    return generate_password_hash(password)


def verify_password(password, password_hash):
    return check_password_hash(password_hash, password)


def create_token(user_id, username):
    payload = {
        "user_id": user_id,
        "username": username,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=TOKEN_EXPIRY_HOURS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def decode_token(token):
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise UnauthorizedError("Token has expired, please log in again")
    except jwt.InvalidTokenError:
        raise UnauthorizedError("Invalid authentication token")


def require_auth(f):
    """Decorator for routes that require a valid Bearer token.
    Attaches request.user_id and request.username on success."""
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            raise UnauthorizedError("Missing or malformed Authorization header")
        token = auth_header.split(" ", 1)[1].strip()
        if not token:
            raise UnauthorizedError("Missing or malformed Authorization header")
        payload = decode_token(token)
        request.user_id = payload["user_id"]
        request.username = payload["username"]
        return f(*args, **kwargs)
    return wrapper
