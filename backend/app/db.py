"""SQLModel ORM database engine, schema, and additive migrations (no seed data)."""

from datetime import datetime, timezone
import os
import re
from typing import Generator
import uuid

from sqlalchemy import text
from sqlmodel import Field, Session, SQLModel, create_engine

DIAGNOSIS_FEE_BDT = 50
SUBSCRIPTION_FEE_BDT = 299
SUBSCRIPTION_SESSIONS_LIMIT = 60
SUBSCRIPTION_PLAN_ID = "pack_60_monthly"
MOBILE_BANKING_NUMBER = "01320356909"

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./kothaboli_local.db")


def _build_engine():
    connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
    return create_engine(DATABASE_URL, echo=False, pool_pre_ping=True, connect_args=connect_args)


engine = _build_engine()


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp required by SQLModel/PostgreSQL."""
    return datetime.now(timezone.utc)


def normalize_phone(raw: str) -> str:
    """Normalize phone numbers by removing spaces, hyphens, and parentheses."""
    return re.sub(r"[\s\-()]+", "", raw.strip())


class User(SQLModel, table=True):
    """Registered patient, therapist, or admin account with approval workflow."""

    id: str = Field(default_factory=lambda: f"usr-{uuid.uuid4().hex[:10]}", primary_key=True)
    username: str = Field(index=True, unique=True, max_length=64)
    email: str | None = Field(default=None, index=True, unique=True, max_length=160)
    phone: str | None = Field(default=None, index=True, unique=True, max_length=32)
    password_hash: str
    role: str = Field(default="patient", max_length=16)
    requested_role: str = Field(default="patient", max_length=16)
    approval_status: str = Field(default="approved", max_length=16)
    approval_note: str | None = Field(default=None, max_length=250)
    reviewed_at: datetime | None = Field(default=None)
    patient_id: str = Field(max_length=64)
    name: str = Field(max_length=120)
    name_bn: str = Field(max_length=120)
    created_at: datetime = Field(default_factory=utc_now)


class Entitlement(SQLModel, table=True):
    """Per-user diagnosis unlock (50 BDT one-time) and session package (299 BDT / 60 sessions)."""

    user_id: str = Field(primary_key=True, foreign_key="user.id")
    diagnosis_paid: bool = Field(default=False)
    diagnosis_fee_bdt: int = Field(default=DIAGNOSIS_FEE_BDT)
    diagnosis_paid_at: datetime | None = Field(default=None)
    diagnosis_tx_ref: str | None = Field(default=None, max_length=80)

    subscription_status: str = Field(default="inactive", max_length=24)
    subscription_plan: str = Field(default=SUBSCRIPTION_PLAN_ID, max_length=48)
    subscription_fee_bdt: int = Field(default=SUBSCRIPTION_FEE_BDT)
    sessions_limit: int = Field(default=SUBSCRIPTION_SESSIONS_LIMIT)
    sessions_used: int = Field(default=0)
    subscription_started_at: datetime | None = Field(default=None)
    subscription_expires_at: datetime | None = Field(default=None)
    subscription_tx_ref: str | None = Field(default=None, max_length=80)


class PaymentRequest(SQLModel, table=True):
    """Manual mobile banking (bKash/Nagad/Rocket) payment forwarded for admin verification."""

    id: str = Field(default_factory=lambda: f"pay-{uuid.uuid4().hex[:10]}", primary_key=True)
    user_id: str = Field(index=True, foreign_key="user.id")
    package_type: str = Field(max_length=24)  # diagnosis | subscription
    amount_bdt: int
    payment_method: str = Field(max_length=16)  # bkash | nagad | rocket
    merchant_number: str = Field(default=MOBILE_BANKING_NUMBER, max_length=32)
    sender_number: str | None = Field(default=None, max_length=32)
    tx_id: str = Field(max_length=80)
    status: str = Field(default="pending", max_length=16)  # pending | approved | rejected
    admin_note: str | None = Field(default=None, max_length=250)
    created_at: datetime = Field(default_factory=utc_now)
    reviewed_at: datetime | None = Field(default=None)


class PasswordResetRequest(SQLModel, table=True):
    """User-initiated forgot-password notification handled manually by admin."""

    id: str = Field(default_factory=lambda: f"rst-{uuid.uuid4().hex[:10]}", primary_key=True)
    user_id: str = Field(index=True, foreign_key="user.id")
    identifier_submitted: str = Field(max_length=160)
    user_note: str | None = Field(default=None, max_length=250)
    status: str = Field(default="pending", max_length=16)  # pending | resolved | dismissed
    admin_note: str | None = Field(default=None, max_length=250)
    created_at: datetime = Field(default_factory=utc_now)
    resolved_at: datetime | None = Field(default=None)


class SessionConsumption(SQLModel, table=True):
    """Idempotency ledger ensuring each word therapy session uses at most 1 of 60 sessions."""

    id: str = Field(default_factory=lambda: f"cons-{uuid.uuid4().hex[:10]}", primary_key=True)
    user_id: str = Field(index=True, foreign_key="user.id")
    session_key: str = Field(index=True, max_length=120)
    word_text: str = Field(max_length=80)
    created_at: datetime = Field(default_factory=utc_now)


class Review(SQLModel, table=True):
    """Patient, caregiver, and therapist reviews shown on the homepage."""

    id: str = Field(default_factory=lambda: f"rev-{uuid.uuid4().hex[:10]}", primary_key=True)
    user_id: str | None = Field(default=None, max_length=64)
    author_name: str = Field(max_length=120)
    author_name_bn: str = Field(max_length=120)
    role: str = Field(default="patient", max_length=24)
    rating: int = Field(default=5, ge=1, le=5)
    comment_en: str = Field(max_length=600)
    comment_bn: str = Field(max_length=600)
    created_at: datetime = Field(default_factory=utc_now)


class PatientSpeechScan(SQLModel, table=True):
    """Persisted patient speech scan summary shared across devices and Therapist Admin."""

    id: str = Field(primary_key=True, max_length=80)
    patient_user_id: str = Field(index=True, foreign_key="user.id")
    patient_id: str = Field(index=True, max_length=64)
    summary_json: str
    created_at: datetime = Field(default_factory=utc_now)


class PatientWordPlan(SQLModel, table=True):
    """Persisted mispronounced word + adaptive therapy ladder editable by patient & therapist."""

    id: str = Field(primary_key=True, max_length=80)
    patient_user_id: str = Field(index=True, foreign_key="user.id")
    patient_id: str = Field(index=True, max_length=64)
    recording_id: str = Field(index=True, max_length=80)
    spoken_word: str = Field(max_length=120)
    expected_word: str = Field(max_length=120)
    mastered: bool = Field(default=False)
    therapist_adjusted: bool = Field(default=False)
    plan_json: str
    updated_at: datetime = Field(default_factory=utc_now)


class TherapistRule(SQLModel, table=True):
    """Saved therapist calibration rule that guides future AI word plans."""

    id: str = Field(default_factory=lambda: f"rule-{uuid.uuid4().hex[:10]}", primary_key=True)
    patient_id: str = Field(index=True, max_length=64)
    therapist_user_id: str | None = Field(default=None, max_length=64)
    error_pattern: str = Field(max_length=120)
    spoken_override: str | None = Field(default=None, max_length=120)
    expected_override: str = Field(max_length=120)
    preferred_syllables_json: str
    preferred_reps: int = Field(default=6, ge=5, le=10)
    note: str = Field(default="", max_length=300)
    created_at: datetime = Field(default_factory=utc_now)


def get_session() -> Generator[Session, None, None]:
    """Yield a scoped SQLModel session per FastAPI request."""
    with Session(engine) as session:
        yield session


def _run_safe_migrations() -> None:
    """Apply additive column migrations cleanly on existing PostgreSQL/SQLite tables."""
    with engine.begin() as conn:
        if engine.dialect.name == "postgresql":
            statements = [
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS email VARCHAR(160)',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS phone VARCHAR(32)',
                "ALTER TABLE \"user\" ADD COLUMN IF NOT EXISTS requested_role VARCHAR(16) NOT NULL DEFAULT 'patient'",
                "ALTER TABLE \"user\" ADD COLUMN IF NOT EXISTS approval_status VARCHAR(16) NOT NULL DEFAULT 'approved'",
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS approval_note VARCHAR(250)',
                'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE',
                'CREATE UNIQUE INDEX IF NOT EXISTS ix_user_email ON "user" (email) WHERE email IS NOT NULL',
                'CREATE UNIQUE INDEX IF NOT EXISTS ix_user_phone ON "user" (phone) WHERE phone IS NOT NULL',
            ]
            for stmt in statements:
                conn.execute(text(stmt))
        elif engine.dialect.name == "sqlite":
            cols = {
                row[1]
                for row in conn.execute(text('PRAGMA table_info("user")')).fetchall()
            }
            sqlite_adds = {
                "email": 'ALTER TABLE "user" ADD COLUMN email VARCHAR(160)',
                "phone": 'ALTER TABLE "user" ADD COLUMN phone VARCHAR(32)',
                "requested_role": 'ALTER TABLE "user" ADD COLUMN requested_role VARCHAR(16) NOT NULL DEFAULT "patient"',
                "approval_status": 'ALTER TABLE "user" ADD COLUMN approval_status VARCHAR(16) NOT NULL DEFAULT "approved"',
                "approval_note": 'ALTER TABLE "user" ADD COLUMN approval_note VARCHAR(250)',
                "reviewed_at": 'ALTER TABLE "user" ADD COLUMN reviewed_at DATETIME',
            }
            for col_name, stmt in sqlite_adds.items():
                if col_name not in cols:
                    conn.execute(text(stmt))


def init_db() -> None:
    """Create ORM tables and run additive migrations.

    Production policy: this function NEVER seeds users, entitlements, or reviews.
    The admin account is created manually with backend/sql/create_admin.sql.
    """
    SQLModel.metadata.create_all(engine)
    _run_safe_migrations()
