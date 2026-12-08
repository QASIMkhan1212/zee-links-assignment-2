"""
Layer 1 — Database Layer (Supabase / PostgreSQL)

Connects to a Supabase-hosted PostgreSQL database via a standard Postgres
connection string. Supabase provisions a real, managed Postgres instance —
reachable from anywhere, not tied to one machine's local disk.

Requires one environment variable (see backend/.env.example):
    DATABASE_URL   the "Connection string" (URI) from your Supabase
                   project's Settings -> Database page, e.g.
                   postgresql://postgres:[password]@db.xxxxxxxx.supabase.co:5432/postgres
"""

import os

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL")


def get_connection():
    """Return a new connection to the Supabase Postgres database.

    cursor_factory=RealDictCursor makes every row behave like a dict
    (row["asset_id"]), the same convenience sqlite3.Row gave us locally.
    """
    if not DATABASE_URL:
        raise RuntimeError(
            "DATABASE_URL must be set. Copy backend/.env.example to "
            "backend/.env and paste in your Supabase connection string."
        )
    return psycopg2.connect(DATABASE_URL, cursor_factory=psycopg2.extras.RealDictCursor)


def init_db():
    """Create the assets and users tables in Supabase if they don't exist yet."""
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS assets (
            id SERIAL PRIMARY KEY,
            asset_id TEXT UNIQUE NOT NULL,
            category TEXT NOT NULL,
            photo_path TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.commit()
    conn.close()
