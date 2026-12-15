"""SQLModel ORM database engine, schema, migrations, and seed helpers."""

from datetime import datetime, timedelta, timezone
import os
import re
from typing import Generator
import uuid

from sqlalchemy import text
from sqlmodel import Field, Session, SQLModel, create_engine, select

from app.auth import hash_password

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
    """Create ORM tables, run additive migrations, and seed initial accounts and reviews."""
    SQLModel.metadata.create_all(engine)
    _run_safe_migrations()

    with Session(engine) as session:
        seed_users = [
            {
                "id": "usr-karim",
                "username": "karim",
                "email": "karim@kothaboli.example",
                "phone": "+8801711000001",
                "password": "user123",
                "role": "patient",
                "patient_id": "pat-karim",
                "name": "Md. Karim Uddin",
                "name_bn": "মো. করিম উদ্দিন",
                "diagnosis_paid": False,
                "subscription_status": "inactive",
            },
            {
                "id": "usr-halima",
                "username": "halima",
                "email": "halima@kothaboli.example",
                "phone": "+8801711000002",
                "password": "user123",
                "role": "patient",
                "patient_id": "pat-halima",
                "name": "Halima Begum",
                "name_bn": "হালিমা বেগম",
                "diagnosis_paid": True,
                "subscription_status": "active",
            },
            {
                "id": "usr-therapist",
                "username": "therapist",
                "email": "therapist@kothaboli.example",
                "phone": "+8801711000003",
                "password": "therapist123",
                "role": "therapist",
                "patient_id": "pat-karim",
                "name": "Dr. Nusrat Jahan",
                "name_bn": "ডা. নুসরাত জাহান",
                "diagnosis_paid": True,
                "subscription_status": "active",
            },
            {
                "id": "usr-admin",
                "username": "admin",
                "email": "admin@navojatralabs.com",
                "phone": "+8801700000000",
                "password": "admin123",
                "role": "admin",
                "patient_id": "pat-admin",
                "name": "System Admin",
                "name_bn": "সিস্টেম অ্যাডমিন",
                "diagnosis_paid": True,
                "subscription_status": "active",
            },
        ]
        for entry in seed_users:
            existing = session.exec(
                select(User).where(User.username == entry["username"])
            ).first()
            if existing is None:
                user = User(
                    id=entry["id"],
                    username=entry["username"],
                    email=entry["email"],
                    phone=entry["phone"],
                    password_hash=hash_password(entry["password"]),
                    role=entry["role"],
                    requested_role=entry["role"],
                    approval_status="approved",
                    patient_id=entry["patient_id"],
                    name=entry["name"],
                    name_bn=entry["name_bn"],
                    reviewed_at=utc_now(),
                )
                session.add(user)
                session.flush()
                now = utc_now()
                is_active = entry["subscription_status"] == "active"
                entitlement = Entitlement(
                    user_id=user.id,
                    diagnosis_paid=entry["diagnosis_paid"],
                    diagnosis_paid_at=now if entry["diagnosis_paid"] else None,
                    diagnosis_tx_ref="SEED-DIAG" if entry["diagnosis_paid"] else None,
                    subscription_status="active" if is_active else "inactive",
                    subscription_started_at=now if is_active else None,
                    subscription_expires_at=(now + timedelta(days=30)) if is_active else None,
                    sessions_used=4 if is_active else 0,
                )
                session.add(entitlement)
            else:
                changed = False
                if not existing.email:
                    existing.email = entry["email"]
                    changed = True
                if not existing.phone:
                    existing.phone = entry["phone"]
                    changed = True
                if existing.approval_status != "approved":
                    existing.approval_status = "approved"
                    changed = True
                if changed:
                    session.add(existing)

        has_reviews = session.exec(select(Review)).first()
        if has_reviews is None:
            seed_reviews = [
                Review(
                    id="rev-01",
                    author_name="Farhana Yasmin",
                    author_name_bn="ফারহানা ইয়াসমিন",
                    role="caregiver",
                    rating=5,
                    comment_en="My father could not say 'ভাত' clearly after his stroke. Breaking it down step by step from easy sounds helped him speak confidently in two weeks.",
                    comment_bn="স্ট্রোকের পর আমার বাবা 'ভাত' শব্দটি স্পষ্ট বলতে পারতেন না। সহজ ধ্বনি থেকে ধাপে ধাপে অনুশীলন করে দুই সপ্তাহে আত্মবিশ্বাসের সাথে কথা বলছেন।",
                ),
                Review(
                    id="rev-02",
                    author_name="Md. Tariqul Islam",
                    author_name_bn="মো. তারিকুল ইসলাম",
                    role="patient",
                    rating=5,
                    comment_en="The 50 taka diagnosis showed my exact consonant mistakes immediately, and 60 sessions per month is more than enough for daily practice at home.",
                    comment_bn="মাত্র ৫০ টাকার ডায়াগনোসিসে আমার ভুল উচ্চারণ সাথে সাথে ধরা পড়েছে, আর মাসে ৬০টি সেশন দিয়ে বাসায় নিয়মিত অনুশীলন করতে পারছি।",
                ),
                Review(
                    id="rev-03",
                    author_name="Dr. Mahmudul Hasan",
                    author_name_bn="ডা. মাহমুদুল হাসান",
                    role="therapist",
                    rating=5,
                    comment_en="Slow 0.6x mouth placement guidance combined with Bangla Conformer word checks bridges the clinical gap between weekly therapy visits.",
                    comment_bn="০.৬× ধীরগতির মুখের অবস্থান গাইড এবং বাংলা স্পিচ যাচাই রোগীদের সাপ্তাহিক থেরাপি ভিজিটের মাঝের শূন্যতা পূরণ করে।",
                ),
            ]
            for rev in seed_reviews:
                session.add(rev)

        session.commit()
