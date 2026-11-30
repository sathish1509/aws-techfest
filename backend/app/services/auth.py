"""SQLite-backed authentication service with salted PBKDF2 password hashing and bearer tokens."""

from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import hashlib
import hmac
import os
from pathlib import Path
import secrets
import smtplib
import sqlite3
import threading
import uuid

from app.config import get_settings
from app.models import UserSession

DB_PATH = Path(__file__).resolve().parents[2] / "mission_control.db"
_db_lock = threading.Lock()
_SESSION_AWS_CREDS: dict[str, tuple[str, str, str]] = {}


def set_session_aws_creds(token: str, access_key_id: str, secret_access_key: str, region: str) -> None:
    """Store validated AWS IAM credentials in-memory for the active session."""
    with _db_lock:
        _SESSION_AWS_CREDS[token] = (access_key_id, secret_access_key, region)


def get_session_aws_creds(token: str) -> tuple[str, str, str] | None:
    """Return in-memory AWS IAM credentials for the active session, if any."""
    with _db_lock:
        return _SESSION_AWS_CREDS.get(token)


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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS otp_codes (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL,
                purpose TEXT NOT NULL,
                code_hash TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                consumed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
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
    with _db_lock:
        _SESSION_AWS_CREDS.pop(token, None)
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


def update_user_aws_account(token: str, aws_account: str, aws_region: str) -> UserSession | None:
    init_auth_db()
    with _get_conn() as conn:
        sess = conn.execute(
            "SELECT user_id, created_at FROM sessions WHERE token = ?",
            (token,),
        ).fetchone()
        if sess is None:
            return None
        conn.execute(
            "UPDATE users SET aws_account = ?, aws_region = ? WHERE id = ?",
            (aws_account, aws_region, sess["user_id"]),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (sess["user_id"],)).fetchone()
        return _row_to_session(row, token, sess["created_at"])


def _hash_otp(email: str, code: str) -> str:
    return hashlib.sha256(f"{email.lower()}:{code}".encode("utf-8")).hexdigest()


def send_email_otp(email: str, purpose: str = "signin") -> dict:
    """Generate a 6-digit OTP, persist its hash in SQLite, and send via SMTP / AWS SES or dev_preview."""
    init_auth_db()
    clean_email = email.strip().lower()
    if "@" not in clean_email or "." not in clean_email:
        raise ValueError("Please enter a valid work email address.")

    with _db_lock, _get_conn() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (clean_email,),
        ).fetchone()
        if purpose == "signup" and existing is not None:
            raise FileExistsError("An account with this email already exists. Please sign in instead.")

        code = f"{secrets.randbelow(1_000_000):06d}"
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(minutes=10)

        # Invalidate previous unconsumed OTPs for this email
        conn.execute(
            "UPDATE otp_codes SET consumed = 1 WHERE email = ? AND consumed = 0",
            (clean_email,),
        )
        conn.execute(
            """
            INSERT INTO otp_codes (id, email, purpose, code_hash, expires_at, consumed, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?)
            """,
            (
                f"otp_{uuid.uuid4().hex[:12]}",
                clean_email,
                purpose,
                _hash_otp(clean_email, code),
                expires_at.isoformat(),
                now.isoformat(),
            ),
        )
        conn.commit()

    settings = get_settings()
    subject = f"{code} is your Mission Control verification code"
    body = (
        f"Your Mission Control 6-digit verification code is: {code}\n\n"
        "This code expires in 10 minutes. If you did not request this, you can safely ignore this email."
    )

    delivery_mode = "dev_preview"
    if settings.smtp_host and settings.smtp_user and settings.smtp_pass:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from or settings.smtp_user
        msg["To"] = clean_email
        msg.set_content(body)
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_pass)
            server.send_message(msg)
        delivery_mode = "smtp"
    elif settings.use_real_aws and settings.ses_from_email:
        import boto3
        ses = boto3.client(
            "ses",
            region_name=settings.aws_region,
            aws_access_key_id=settings.aws_access_key_id,
            aws_secret_access_key=settings.aws_secret_access_key,
        )
        ses.send_email(
            Source=settings.ses_from_email,
            Destination={"ToAddresses": [clean_email]},
            Message={
                "Subject": {"Data": subject},
                "Body": {"Text": {"Data": body}},
            },
        )
        delivery_mode = "aws_ses"
    else:
        print(f"[Mission Control OTP] {clean_email} ({purpose}) -> {code}")

    return {
        "success": True,
        "email": clean_email,
        "expires_in_seconds": 600,
        "delivery_mode": delivery_mode,
        "message": (
            f"Verification code sent to {clean_email}."
            if delivery_mode != "dev_preview"
            else f"OTP generated for {clean_email}. Configure SMTP or AWS SES in backend/.env for live email delivery."
        ),
        "dev_otp": code if delivery_mode == "dev_preview" else None,
    }


def verify_email_otp(
    email: str,
    code: str,
    purpose: str = "signin",
    name: str | None = None,
    password: str | None = None,
    company: str | None = None,
) -> UserSession:
    """Verify a 6-digit OTP and sign in or create the user's verified session."""
    init_auth_db()
    clean_email = email.strip().lower()
    clean_code = code.strip()
    if len(clean_code) != 6 or not clean_code.isdigit():
        raise ValueError("Please enter the 6-digit verification code.")

    now = datetime.now(timezone.utc)
    expected_hash = _hash_otp(clean_email, clean_code)

    with _db_lock, _get_conn() as conn:
        otp_row = conn.execute(
            """
            SELECT * FROM otp_codes
            WHERE email = ? AND consumed = 0
            ORDER BY created_at DESC LIMIT 1
            """,
            (clean_email,),
        ).fetchone()
        if otp_row is None:
            raise PermissionError("No active verification code found. Please request a new code.")

        expires_at = datetime.fromisoformat(otp_row["expires_at"])
        if now > expires_at:
            conn.execute("UPDATE otp_codes SET consumed = 1 WHERE id = ?", (otp_row["id"],))
            conn.commit()
            raise PermissionError("Verification code expired. Please request a new code.")

        if not hmac.compare_digest(otp_row["code_hash"], expected_hash):
            raise PermissionError("Invalid 6-digit verification code.")

        conn.execute("UPDATE otp_codes SET consumed = 1 WHERE id = ?", (otp_row["id"],))

        user_row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
        if user_row is None:
            if purpose == "signin":
                # Auto-provision passwordless verified user on OTP sign-in
                display_name = clean_email.split("@")[0].replace(".", " ").title()
            else:
                display_name = (name or "").strip() or clean_email.split("@")[0].title()
            settings = get_settings()
            user_id = f"usr_{uuid.uuid4().hex[:8]}"
            pw_hash = hash_password(password) if password and len(password) >= 6 else hash_password(secrets.token_urlsafe(16))
            conn.execute(
                """
                INSERT INTO users (
                    id, name, email, password_hash, avatar, role, company,
                    aws_account, aws_region, auth_provider, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    display_name,
                    clean_email,
                    pw_hash,
                    f"https://ui-avatars.com/api/?name={display_name.replace(' ', '+')}&background=10B981&color=04201B&bold=true",
                    "Cloud Engineer",
                    (company or "").strip() or "Independent Cloud",
                    "3342-9625-8288",
                    settings.aws_region,
                    "email",
                    now.isoformat(),
                ),
            )
            user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

        token, login_time = _create_session(conn, user_row["id"])
        conn.commit()
        return _row_to_session(user_row, token, login_time)


def login_with_aws_iam(
    aws_access_key_id: str,
    aws_secret_access_key: str,
    aws_region: str = "us-east-1",
) -> UserSession:
    """Authenticate directly with AWS IAM credentials via STS GetCallerIdentity."""
    import boto3

    init_auth_db()
    key_id = aws_access_key_id.strip()
    secret_key = aws_secret_access_key.strip()
    region = (aws_region or "us-east-1").strip()

    if not key_id or not secret_key:
        raise ValueError("AWS Access Key ID and Secret Access Key are required.")

    try:
        sts = boto3.Session(
            aws_access_key_id=key_id,
            aws_secret_access_key=secret_key,
            region_name=region,
        ).client("sts")
        identity = sts.get_caller_identity()
        account_id = identity.get("Account", "unknown")
        arn = identity.get("Arn", "")
    except Exception as exc:
        raise PermissionError(f"AWS STS Authentication failed: {exc}") from exc

    iam_name = arn.split("/")[-1] if "/" in arn else (arn.split(":")[-1] or f"aws-{account_id}")
    display_name = iam_name.replace("-", " ").replace("_", " ").title() or f"AWS Account {account_id}"
    email = f"{iam_name.lower()}@{account_id}.aws.iam"
    avatar = f"https://api.dicebear.com/7.x/initials/svg?seed={display_name}&backgroundColor=0F766E,2DD4BF"

    with _db_lock, _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if row is None:
            user_id = f"usr_{uuid.uuid4().hex[:8]}"
            conn.execute(
                """
                INSERT INTO users (
                    id, name, email, password_hash, avatar, role, company,
                    aws_account, aws_region, auth_provider, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    display_name,
                    email,
                    hash_password(secrets.token_urlsafe(24)),
                    avatar,
                    "AWS IAM Principal",
                    f"AWS Account {account_id}",
                    account_id,
                    region,
                    "aws_iam",
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        else:
            conn.execute(
                "UPDATE users SET aws_account = ?, aws_region = ?, auth_provider = ? WHERE id = ?",
                (account_id, region, "aws_iam", row["id"]),
            )
            row = conn.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone()

        token, login_time = _create_session(conn, row["id"])
        conn.commit()
        session_user = _row_to_session(row, token, login_time)

    set_session_aws_creds(token, key_id, secret_key, region)
    return session_user

