"""SQLModel ORM database engine, schema, and seed helpers (PostgreSQL primary)."""

from datetime import datetime, timezone
import os
from typing import Generator
import uuid

from sqlmodel import Field, Session, SQLModel, create_engine, select

from app.auth import hash_password

DIAGNOSIS_FEE_BDT = 50
SUBSCRIPTION_FEE_BDT = 299
SUBSCRIPTION_SESSIONS_LIMIT = 60
SUBSCRIPTION_PLAN_ID = "pack_60_monthly"

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./kothaboli_local.db")


def _build_engine():
    connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
    return create_engine(DATABASE_URL, echo=False, pool_pre_ping=True, connect_args=connect_args)


engine = _build_engine()


def utc_now() -> datetime:
    """Return timezone-naive UTC timestamp safe across PostgreSQL and SQLite."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(SQLModel, table=True):
    """Registered patient or therapist account."""

    id: str = Field(default_factory=lambda: f"usr-{uuid.uuid4().hex[:10]}", primary_key=True)
    username: str = Field(index=True, unique=True, max_length=64)
    password_hash: str
    role: str = Field(default="patient", max_length=16)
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


def init_db() -> None:
    """Create ORM tables and seed initial accounts and clinical reviews if missing."""
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        seed_users = [
            {
                "id": "usr-karim",
                "username": "karim",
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
                "password": "therapist123",
                "role": "therapist",
                "patient_id": "pat-karim",
                "name": "Dr. Nusrat Jahan",
                "name_bn": "ডা. নুসরাত জাহান",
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
                    password_hash=hash_password(entry["password"]),
                    role=entry["role"],
                    patient_id=entry["patient_id"],
                    name=entry["name"],
                    name_bn=entry["name_bn"],
                )
                session.add(user)
                session.flush()
                now = utc_now()
                from datetime import timedelta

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
