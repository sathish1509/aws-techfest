"""SQLite-backed authentication service with salted PBKDF2 password hashing and bearer tokens."""

from datetime import datetime, timezone
import hashlib
import hmac
import os
from pathlib import Path
import sqlite3
import threading
import uuid

from app.config import get_settings
from app.models import UserSession

DB_PATH = Path(__file__).resolve().parents[2] / "mission_control.db"
_db_lock = threading.Lock()


def _get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.row_factory = sqlite3.Row
    return conn


def init_auth_db() -> None:
    """Create users and sessions tables if they do not exist, and seed demo SRE user."""
    with _db_lock, _get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                avatar TEXT NOT NULL,
                role TEXT NOT NULL,
                company TEXT NOT NULL,
                aws_account TEXT NOT NULL,
                aws_region TEXT NOT NULL,
                auth_provider TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )

        # Ensure default demo user exists for quick evaluation
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            ("alex.rivers@cloudscale.io",),
        ).fetchone()
        if existing is None:
            settings = get_settings()
            conn.execute(
                """
                INSERT INTO users (
                    id, name, email, password_hash, avatar, role, company,
                    aws_account, aws_region, auth_provider, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "usr_8f2930a",
                    "Alex Rivers",
                    "alex.rivers@cloudscale.io",
                    hash_password("DemoPass123!"),
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
                    "Lead Platform SRE",
                    "CloudScale Technologies",
                    "8492-3810-4491",
                    settings.aws_region,
                    "demo",
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
        conn.commit()


def hash_password(password: str, salt: bytes | None = None) -> str:
    """Hash password with PBKDF2-HMAC-SHA256 and a random 16-byte salt."""
    actual_salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), actual_salt, 120_000)
    return f"{actual_salt.hex()}:{digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify plaintext password against stored salt:digest hash."""
    try:
        salt_hex, digest_hex = stored_hash.split(":", 1)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
    except ValueError:
        return False
    actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return hmac.compare_digest(actual, expected)


def _row_to_session(row: sqlite3.Row, token: str, login_time: str) -> UserSession:
    return UserSession(
        id=row["id"],
        name=row["name"],
        email=row["email"],
        avatar=row["avatar"],
        role=row["role"],
        company=row["company"],
        awsAccount=row["aws_account"],
        awsRegion=row["aws_region"],
        authProvider=row["auth_provider"],
        sessionToken=token,
        loginTime=login_time,
    )


def _create_session(conn: sqlite3.Connection, user_id: str) -> tuple[str, str]:
    token = f"mc_sess_{uuid.uuid4().hex}"
    now = datetime.now(timezone.utc).isoformat()
    conn.execute(
        "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
        (token, user_id, now),
    )
    return token, now


def signup_user(name: str, email: str, password: str, company: str) -> UserSession:
    init_auth_db()
    normalized_email = email.strip().lower()
    clean_name = name.strip()
    if not clean_name:
        raise ValueError("Please provide your full name.")
    if not normalized_email or "@" not in normalized_email:
        raise ValueError("Please enter a valid work email.")
    if not password or len(password) < 8:
        raise ValueError("Password must be at least 8 characters for enterprise security.")

    settings = get_settings()
    user_id = f"usr_{uuid.uuid4().hex[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    avatar = f"https://api.dicebear.com/7.x/initials/svg?seed={clean_name}&backgroundColor=0F766E,2DD4BF"

    with _get_conn() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()
        if existing is not None:
            raise FileExistsError("An account with this email already exists. Please sign in.")

        conn.execute(
            """
            INSERT INTO users (
                id, name, email, password_hash, avatar, role, company,
                aws_account, aws_region, auth_provider, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                clean_name,
                normalized_email,
                hash_password(password),
                avatar,
                "Principal Cloud Architect",
                company.strip() or "Cloud DevOps",
                "9920-4102-1823",
                settings.aws_region,
                "email",
                now,
            ),
        )
        token, login_time = _create_session(conn, user_id)
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return _row_to_session(row, token, login_time)


def login_user(email: str, password: str) -> UserSession:
    init_auth_db()
    normalized_email = email.strip().lower()
    if not normalized_email or "@" not in normalized_email:
        raise ValueError("Please enter a valid email address.")
    if not password:
        raise ValueError("Please enter your password.")

    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()
        if row is None or not verify_password(password, row["password_hash"]):
            raise PermissionError("Invalid email or password.")

        token, login_time = _create_session(conn, row["id"])
        conn.commit()
        return _row_to_session(row, token, login_time)


def login_demo_user() -> UserSession:
    init_auth_db()
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            ("alex.rivers@cloudscale.io",),
        ).fetchone()
        token, login_time = _create_session(conn, row["id"])
        conn.commit()
        return _row_to_session(row, token, login_time)


_OAUTH_PROFILES: dict[str, dict[str, str]] = {
    "google": {
        "id": "usr_g_4910283",
        "name": "Sarah Chen",
        "email": "sarah.chen@googleworkspace.dev",
        "avatar": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80",
        "role": "VP of Cloud Infrastructure",
        "company": "Apex Cloud Systems",
        "aws_account": "4819-2091-8832",
        "aws_region": "us-east-1",
    },
    "github": {
        "id": "usr_gh_991823",
        "name": "Marcus Vance",
        "email": "m.vance@github-enterprise.org",
        "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
        "role": "Senior DevOps Architect",
        "company": "Vance Data Dynamics",
        "aws_account": "3182-9901-4421",
        "aws_region": "us-west-2",
    },
}


def login_oauth_user(provider: str) -> UserSession:
    """Authenticate an OAuth demo persona and issue a real SQLite-backed session token."""
    profile = _OAUTH_PROFILES.get(provider)
    if profile is None:
        raise ValueError(f"Unsupported OAuth provider: {provider}")

    init_auth_db()
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (profile["email"],),
        ).fetchone()
        if row is None:
            conn.execute(
                """
                INSERT INTO users (
                    id, name, email, password_hash, avatar, role, company,
                    aws_account, aws_region, auth_provider, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    profile["id"],
                    profile["name"],
                    profile["email"],
                    hash_password(f"oauth-{uuid.uuid4().hex}"),
                    profile["avatar"],
                    profile["role"],
                    profile["company"],
                    profile["aws_account"],
                    profile["aws_region"],
                    provider,
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            row = conn.execute(
                "SELECT * FROM users WHERE email = ?",
                (profile["email"],),
            ).fetchone()

        token, login_time = _create_session(conn, row["id"])
        conn.commit()
        return _row_to_session(row, token, login_time)


def get_session_user(token: str) -> UserSession | None:
    init_auth_db()
    if not token:
        return None
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT u.*, s.created_at AS session_created_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ?
            """,
            (token,),
        ).fetchone()
        if row is None:
            return None
        return _row_to_session(row, token, row["session_created_at"])


def revoke_session(token: str) -> None:
    init_auth_db()
    with _get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()


def update_user_region(token: str, region: str) -> UserSession | None:
    init_auth_db()
    with _get_conn() as conn:
        sess = conn.execute(
            "SELECT user_id, created_at FROM sessions WHERE token = ?",
            (token,),
        ).fetchone()
        if sess is None:
            return None
        conn.execute(
            "UPDATE users SET aws_region = ? WHERE id = ?",
            (region, sess["user_id"]),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (sess["user_id"],)).fetchone()
        return _row_to_session(row, token, sess["created_at"])
