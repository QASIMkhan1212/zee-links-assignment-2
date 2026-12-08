"""
Layer 2 — Backend API Layer (Flask)

App factory: wires together the database, structured error handlers, and
the auth and assets modules (each a Flask blueprint with its own routes
and business logic — see auth/ and assets/).

Run with:
    python app.py

This binds to 0.0.0.0 so other devices on the same local network
(e.g. a phone on the warehouse Wi-Fi) can reach it via this machine's LAN IP.
"""

import os

from flask import Flask
from flask_cors import CORS

from database import init_db
from errors import register_error_handlers
from auth.routes import auth_bp
from assets.routes import assets_bp, uploads_bp


def create_app():
    app = Flask(__name__)
    CORS(app)  # allow the frontend (different device/port) to call this API
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB request cap

    register_error_handlers(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(assets_bp)
    app.register_blueprint(uploads_bp)

    upload_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
    os.makedirs(upload_dir, exist_ok=True)
    init_db()

    return app


app = create_app()

if __name__ == "__main__":
    # debug=False: this server is bound to 0.0.0.0 and reachable from other
    # devices on the network. Flask's debug mode exposes an interactive
    # code-execution console on unhandled errors — unsafe outside local dev.
    app.run(host="0.0.0.0", port=8000, debug=False)
