"""FastAPI entrypoint for Bangla ASR, DP comparison, auth, admin, billing, reviews, and TTS."""

import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
from typing import Annotated
import uuid

import anyio
from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import func, or_
from sqlmodel import Session, select

from app.asr import BanglaWav2Vec2ASR, ConformerBanglaASR, build_asr_engine
from app.audio import cleaned_wav_file
from app.auth import (
    create_access_token,
    get_required_token_payload,
    hash_password,
    verify_password,
)
from app.compare import align_bangla_sentences
from app.ratelimit import (
    SlidingWindowLimiter,
    client_ip,
    too_many_requests,
)
from app.db import (
    DIAGNOSIS_FEE_BDT,
    MOBILE_BANKING_NUMBER,
    SUBSCRIPTION_FEE_BDT,
    SUBSCRIPTION_PLAN_ID,
    SUBSCRIPTION_SESSIONS_LIMIT,
    Entitlement,
    PasswordResetRequest,
    PatientSpeechScan,
    PatientWordPlan,
    PaymentRequest,
    Review,
    SessionConsumption,
    TherapistRule,
    User,
    get_session,
    init_db,
    normalize_phone,
    utc_now,
)
from app.lexicon import (
    PREDEFINED_SENTENCES,
    build_word_therapy_plan,
    unique_lexicon_words,
)
from app.tts import DEFAULT_VOICE, synthesize_bangla_mp3

# Production origins only. Add dev origins explicitly via ASR_ALLOWED_ORIGINS if ever needed.
DEFAULT_ORIGINS = [
    "https://kothaboli.navojatralabs.com",
    "https://www.kothaboli.navojatralabs.com",
]

MAX_AUDIO_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB per recording

# 8 failed sign-ins per identifier+IP / 10 min; 10 registrations per IP / hour; 6 password resets per IP / hour.
login_failures = SlidingWindowLimiter(max_events=8, window_seconds=600)
register_attempts = SlidingWindowLimiter(max_events=10, window_seconds=3600)
forgot_attempts = SlidingWindowLimiter(max_events=6, window_seconds=3600)


def _allowed_origins() -> list[str]:
    extra = os.getenv("ASR_ALLOWED_ORIGINS", "")
    parsed = [item.strip() for item in extra.split(",") if item.strip()]
    return list(dict.fromkeys([*DEFAULT_ORIGINS, *parsed]))


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize PostgreSQL/SQLModel tables and preload ASR model into GPU VRAM."""
    init_db()
    max_concurrency = max(1, int(os.getenv("ASR_MAX_CONCURRENCY", "2")))
    app.state.asr_semaphore = asyncio.Semaphore(max_concurrency)
    app.state.asr = build_asr_engine()
    yield


app = FastAPI(
    title="Kotha Boli Bangla Speech Therapy API",
    version="0.6.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


class HealthResponse(BaseModel):
    status: str
    model_id: str
    device: str


class SentenceItemResponse(BaseModel):
    id: str
    text: str


class SentencesResponse(BaseModel):
    sentence_count: int
    unique_word_count: int
    sentences: list[SentenceItemResponse]


class TranscribeResponse(BaseModel):
    spoken_text: str
    model_id: str
    device: str
    audio_ms: int
    latency_ms: int


class CompareRequest(BaseModel):
    desired_sentence: str = Field(..., min_length=1)
    spoken_text: str = Field(default="")


class CompareTokenResponse(BaseModel):
    index: int
    spoken: str
    expected: str
    status: str
    is_wrong: bool
    error_pattern: str | None = None


class ClinicalStepResponse(BaseModel):
    id: str
    stage_type: str
    syllable: str
    contrast_text: str | None = None
    speech_rate: str
    cue_bn: str
    cue_en: str


class WordTherapyPlanResponse(BaseModel):
    expected_word: str
    spoken_word: str
    mismatch_type: str
    articulation_rig: str
    phonation: str
    articulation_label_bn: str
    articulation_label_en: str
    placement_cue_bn: str
    placement_cue_en: str
    carrier_phrase: str
    steps: list[ClinicalStepResponse]


class CompareResponse(BaseModel):
    desired_sentence: str
    spoken_transcript: str
    total_words: int
    matched_count: int
    wrong_count: int
    accuracy_pct: int
    easy_sounds: list[str]
    tokens: list[CompareTokenResponse]
    therapy_plans: list[WordTherapyPlanResponse]


class UserProfileResponse(BaseModel):
    id: str
    username: str
    email: str | None = None
    phone: str | None = None
    role: str
    requested_role: str
    approval_status: str
    approval_note: str | None = None
    patient_id: str
    name: str
    name_bn: str
    created_at: str
    reviewed_at: str | None = None


class PaymentRequestResponse(BaseModel):
    id: str
    user_id: str
    username: str
    user_name: str
    phone: str | None = None
    email: str | None = None
    package_type: str
    amount_bdt: int
    payment_method: str
    merchant_number: str
    sender_number: str | None = None
    tx_id: str
    status: str
    admin_note: str | None = None
    created_at: str
    reviewed_at: str | None = None


class DiagnosisEntitlementResponse(BaseModel):
    paid: bool
    fee_bdt: int
    paid_at: str | None = None
    tx_ref: str | None = None
    latest_payment: PaymentRequestResponse | None = None


class SubscriptionStateResponse(BaseModel):
    status: str
    plan_id: str
    price_bdt: int
    sessions_limit: int
    sessions_used: int
    sessions_remaining: int
    started_at: str | None = None
    expires_at: str | None = None
    tx_ref: str | None = None
    latest_payment: PaymentRequestResponse | None = None


class PaymentSubmissionResponse(BaseModel):
    payment: PaymentRequestResponse
    diagnosis: DiagnosisEntitlementResponse
    subscription: SubscriptionStateResponse


class AuthSessionResponse(BaseModel):
    token: str
    user: UserProfileResponse
    diagnosis: DiagnosisEntitlementResponse
    subscription: SubscriptionStateResponse


class RegisterPendingResponse(BaseModel):
    status: str
    message: str
    user: UserProfileResponse


class LoginRequest(BaseModel):
    identifier: str | None = Field(default=None, max_length=160)
    username: str | None = Field(default=None, max_length=160)
    password: str = Field(..., min_length=3, max_length=128)


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=64)
    email: str = Field(..., min_length=5, max_length=160)
    phone: str = Field(..., min_length=6, max_length=32)
    password: str = Field(..., min_length=8, max_length=128)
    name: str = Field(..., min_length=2, max_length=120)
    name_bn: str | None = Field(default=None, max_length=120)
    requested_role: str = Field(default="patient", max_length=16)


class CheckoutRequest(BaseModel):
    tx_ref: str = Field(..., min_length=4, max_length=80)
    payment_method: str = Field(default="bkash", max_length=32)
    sender_number: str | None = Field(default=None, max_length=32)


class ConsumeSessionRequest(BaseModel):
    session_key: str = Field(..., min_length=2, max_length=120)
    word_text: str = Field(..., min_length=1, max_length=80)


class ReviewItemResponse(BaseModel):
    id: str
    author: str
    author_bn: str
    role: str
    rating: int
    comment_en: str
    comment_bn: str
    created_at: str


class CreateReviewRequest(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment_en: str = Field(..., min_length=4, max_length=600)
    comment_bn: str | None = Field(default=None, max_length=600)
    role: str = Field(default="patient", max_length=24)


class AdminDecisionRequest(BaseModel):
    note: str | None = Field(default=None, max_length=250)


class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=160)
    note: str | None = Field(default=None, max_length=250)


class ForgotPasswordResponse(BaseModel):
    status: str
    message: str


class AdminSetPasswordRequest(BaseModel):
    new_password: str = Field(..., min_length=8, max_length=128)
    note: str | None = Field(default=None, max_length=250)


class PasswordResetResponse(BaseModel):
    id: str
    user_id: str
    username: str
    user_name: str
    role: str
    phone: str | None = None
    email: str | None = None
    identifier_submitted: str
    user_note: str | None = None
    status: str
    admin_note: str | None = None
    created_at: str
    resolved_at: str | None = None


class AdminUserRecordResponse(BaseModel):
    user: UserProfileResponse
    diagnosis: DiagnosisEntitlementResponse
    subscription: SubscriptionStateResponse


class AdminSessionLogResponse(BaseModel):
    id: str
    user_id: str
    username: str
    name: str
    phone: str | None = None
    email: str | None = None
    word_text: str
    session_key: str
    created_at: str


class AdminSummaryResponse(BaseModel):
    total_users: int
    pending_count: int
    approved_count: int
    rejected_count: int
    pending_payments_count: int = 0
    pending_resets_count: int = 0
    diagnosis_paid_count: int
    diagnosis_revenue_bdt: int
    active_subscriptions_count: int
    subscription_revenue_bdt: int
    total_sessions_used: int
    total_reviews: int


class AdminOverviewResponse(BaseModel):
    summary: AdminSummaryResponse
    users: list[AdminUserRecordResponse]
    payment_requests: list[PaymentRequestResponse] = []
    password_resets: list[PasswordResetResponse] = []
    session_logs: list[AdminSessionLogResponse]
    reviews: list[ReviewItemResponse]


def _find_user_by_identifier(raw_identifier: str, session: Session) -> User | None:
    clean_lower = raw_identifier.strip().lower()
    clean_phone = normalize_phone(raw_identifier)
    return session.exec(
        select(User).where(
            or_(
                User.username == clean_lower,
                func.lower(User.email) == clean_lower,
                User.phone == clean_phone,
            )
        )
    ).first()


def _format_password_reset(
    req: PasswordResetRequest, user: User | None
) -> PasswordResetResponse:
    return PasswordResetResponse(
        id=req.id,
        user_id=req.user_id,
        username=user.username if user else req.user_id,
        user_name=user.name if user else req.user_id,
        role=user.role if user else "patient",
        phone=user.phone if user else None,
        email=user.email if user else None,
        identifier_submitted=req.identifier_submitted,
        user_note=req.user_note,
        status=req.status,
        admin_note=req.admin_note,
        created_at=_as_utc(req.created_at).isoformat(),
        resolved_at=_as_utc(req.resolved_at).isoformat() if req.resolved_at else None,
    )


def _as_utc(dt: datetime) -> datetime:
    """Normalize DB timestamps (aware in PostgreSQL, naive in SQLite) to UTC."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _format_user(user: User) -> UserProfileResponse:
    return UserProfileResponse(
        id=user.id,
        username=user.username,
        email=user.email,
        phone=user.phone,
        role=user.role,
        requested_role=user.requested_role,
        approval_status=user.approval_status,
        approval_note=user.approval_note,
        patient_id=user.patient_id,
        name=user.name,
        name_bn=user.name_bn,
        created_at=_as_utc(user.created_at).isoformat(),
        reviewed_at=_as_utc(user.reviewed_at).isoformat() if user.reviewed_at else None,
    )


def _format_payment(payment: PaymentRequest, user: User | None) -> PaymentRequestResponse:
    return PaymentRequestResponse(
        id=payment.id,
        user_id=payment.user_id,
        username=user.username if user else payment.user_id,
        user_name=user.name if user else payment.user_id,
        phone=user.phone if user else None,
        email=user.email if user else None,
        package_type=payment.package_type,
        amount_bdt=payment.amount_bdt,
        payment_method=payment.payment_method,
        merchant_number=payment.merchant_number,
        sender_number=payment.sender_number,
        tx_id=payment.tx_id,
        status=payment.status,
        admin_note=payment.admin_note,
        created_at=_as_utc(payment.created_at).isoformat(),
        reviewed_at=_as_utc(payment.reviewed_at).isoformat() if payment.reviewed_at else None,
    )


def _format_entitlements(
    ent: Entitlement, session: Session
) -> tuple[DiagnosisEntitlementResponse, SubscriptionStateResponse]:
    now = utc_now()
    status = ent.subscription_status
    if (
        status == "active"
        and ent.subscription_expires_at
        and _as_utc(ent.subscription_expires_at) <= now
    ):
        ent.subscription_status = "expired"
        session.add(ent)
        session.commit()
        session.refresh(ent)
        status = "expired"

    owner = session.get(User, ent.user_id)
    latest_diag_pay = session.exec(
        select(PaymentRequest)
        .where(
            PaymentRequest.user_id == ent.user_id,
            PaymentRequest.package_type == "diagnosis",
        )
        .order_by(PaymentRequest.created_at.desc())
    ).first()
    latest_sub_pay = session.exec(
        select(PaymentRequest)
        .where(
            PaymentRequest.user_id == ent.user_id,
            PaymentRequest.package_type == "subscription",
        )
        .order_by(PaymentRequest.created_at.desc())
    ).first()

    remaining = max(0, ent.sessions_limit - ent.sessions_used) if status == "active" else 0
    return (
        DiagnosisEntitlementResponse(
            paid=ent.diagnosis_paid,
            fee_bdt=ent.diagnosis_fee_bdt,
            paid_at=ent.diagnosis_paid_at.isoformat() if ent.diagnosis_paid_at else None,
            tx_ref=ent.diagnosis_tx_ref,
            latest_payment=_format_payment(latest_diag_pay, owner) if latest_diag_pay else None,
        ),
        SubscriptionStateResponse(
            status=status,
            plan_id=ent.subscription_plan,
            price_bdt=ent.subscription_fee_bdt,
            sessions_limit=ent.sessions_limit,
            sessions_used=ent.sessions_used,
            sessions_remaining=remaining,
            started_at=ent.subscription_started_at.isoformat()
            if ent.subscription_started_at
            else None,
            expires_at=ent.subscription_expires_at.isoformat()
            if ent.subscription_expires_at
            else None,
            tx_ref=ent.subscription_tx_ref,
            latest_payment=_format_payment(latest_sub_pay, owner) if latest_sub_pay else None,
        ),
    )


def _build_auth_response(user: User, ent: Entitlement, session: Session, token: str) -> AuthSessionResponse:
    diag, sub = _format_entitlements(ent, session)
    return AuthSessionResponse(
        token=token,
        user=_format_user(user),
        diagnosis=diag,
        subscription=sub,
    )


def _get_user_and_entitlement(user_id: str, session: Session) -> tuple[User, Entitlement]:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Account not found")
    ent = session.get(Entitlement, user.id)
    if ent is None:
        ent = Entitlement(user_id=user.id)
        session.add(ent)
        session.commit()
        session.refresh(ent)
    return user, ent


def _get_active_user_and_entitlement(
    user_id: str, session: Session
) -> tuple[User, Entitlement]:
    """Like _get_user_and_entitlement but rejects users that are not currently approved."""
    user, ent = _get_user_and_entitlement(user_id, session)
    if user.approval_status != "approved":
        raise HTTPException(status_code=403, detail="Account is not approved")
    return user, ent


def require_admin_claims(
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> dict:
    """Ensure the bearer token belongs to a currently approved admin (verified in the database)."""
    user = session.get(User, str(claims.get("sub", "")))
    if user is None or user.role != "admin" or user.approval_status != "approved":
        raise HTTPException(status_code=403, detail="Admin access required")
    return claims


def require_therapist_or_admin_claims(
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> User:
    """Ensure the bearer token belongs to an approved therapist or admin."""
    user = session.get(User, str(claims.get("sub", "")))
    if (
        user is None
        or user.role not in ("therapist", "admin")
        or user.approval_status != "approved"
    ):
        raise HTTPException(status_code=403, detail="Therapist access required")
    return user


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Confirm API liveness and loaded ASR engine."""
    asr: ConformerBanglaASR | BanglaWav2Vec2ASR = app.state.asr
    return HealthResponse(
        status="ok",
        model_id=asr.model_id,
        device=asr.device,
    )


@app.post("/auth/login", response_model=AuthSessionResponse)
def login(
    body: LoginRequest,
    request: Request,
    session: Session = Depends(get_session),
) -> AuthSessionResponse:
    """Authenticate by username, phone, or email + password, enforcing admin approval."""
    raw_identifier = (body.identifier or body.username or "").strip()
    if len(raw_identifier) < 2:
        raise HTTPException(status_code=422, detail="Username, phone, or email is required")

    clean_lower = raw_identifier.lower()
    limiter_key = f"{client_ip(request)}|{clean_lower}"
    if login_failures.is_blocked(limiter_key):
        raise too_many_requests("Too many failed sign-in attempts. Please wait 10 minutes and try again.")
    user = _find_user_by_identifier(raw_identifier, session)

    if user is None or not verify_password(body.password, user.password_hash):
        login_failures.record(limiter_key)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    login_failures.reset(limiter_key)

    if user.approval_status == "pending":
        raise HTTPException(
            status_code=403,
            detail="Your account is pending admin approval.",
        )
    if user.approval_status == "rejected":
        note_suffix = f": {user.approval_note}" if user.approval_note else "."
        raise HTTPException(
            status_code=403,
            detail=f"Your registration was rejected{note_suffix}",
        )

    _, ent = _get_user_and_entitlement(user.id, session)
    token = create_access_token(user.id, user.role)
    return _build_auth_response(user, ent, session, token)


@app.post("/auth/register", response_model=RegisterPendingResponse)
def register(
    body: RegisterRequest,
    request: Request,
    session: Session = Depends(get_session),
) -> RegisterPendingResponse:
    """Submit a new patient or therapist registration with phone & email for admin approval."""
    ip_key = client_ip(request)
    if register_attempts.is_blocked(ip_key):
        raise too_many_requests("Too many registration attempts from this network. Please try again later.")
    register_attempts.record(ip_key)

    clean_role = body.requested_role.strip().lower()
    if clean_role not in {"patient", "therapist"}:
        raise HTTPException(
            status_code=400,
            detail="Account type must be either 'patient' or 'therapist'.",
        )

    clean_username = body.username.strip().lower()
    clean_email = body.email.strip().lower()
    clean_phone = normalize_phone(body.phone)

    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise HTTPException(status_code=422, detail="Please enter a valid email address")
    if len(clean_phone) < 7:
        raise HTTPException(status_code=422, detail="Please enter a valid phone number")

    if session.exec(select(User).where(User.username == clean_username)).first():
        raise HTTPException(status_code=409, detail="Username is already taken")
    if session.exec(select(User).where(func.lower(User.email) == clean_email)).first():
        raise HTTPException(status_code=409, detail="Email is already registered")
    if session.exec(select(User).where(User.phone == clean_phone)).first():
        raise HTTPException(status_code=409, detail="Phone number is already registered")

    user_id = f"usr-{uuid.uuid4().hex[:10]}"
    patient_id = f"pat-{clean_username}" if clean_role == "patient" else f"ther-{clean_username}"
    user = User(
        id=user_id,
        username=clean_username,
        email=clean_email,
        phone=clean_phone,
        password_hash=hash_password(body.password),
        role=clean_role,
        requested_role=clean_role,
        approval_status="pending",
        patient_id=patient_id,
        name=body.name.strip(),
        name_bn=(body.name_bn or body.name).strip(),
    )
    session.add(user)
    session.flush()

    ent = Entitlement(
        user_id=user.id,
        diagnosis_paid=False,
        diagnosis_fee_bdt=DIAGNOSIS_FEE_BDT,
        subscription_status="inactive",
        subscription_plan=SUBSCRIPTION_PLAN_ID,
        subscription_fee_bdt=SUBSCRIPTION_FEE_BDT,
        sessions_limit=SUBSCRIPTION_SESSIONS_LIMIT,
        sessions_used=0,
    )
    session.add(ent)
    session.commit()
    session.refresh(user)

    return RegisterPendingResponse(
        status="pending",
        message="Registration submitted. Waiting for admin approval.",
        user=_format_user(user),
    )


@app.post("/auth/forgot-password", response_model=ForgotPasswordResponse)
def forgot_password(
    body: ForgotPasswordRequest,
    request: Request,
    session: Session = Depends(get_session),
) -> ForgotPasswordResponse:
    """Create a pending password reset notification for admin without leaking account existence."""
    ip_key = client_ip(request)
    if forgot_attempts.is_blocked(ip_key):
        raise too_many_requests("Too many reset requests from this network. Please try again later.")
    forgot_attempts.record(ip_key)

    identifier = body.identifier.strip()
    user = _find_user_by_identifier(identifier, session)
    if user is not None and user.role != "admin" and user.approval_status != "rejected":
        existing_pending = session.exec(
            select(PasswordResetRequest).where(
                PasswordResetRequest.user_id == user.id,
                PasswordResetRequest.status == "pending",
            )
        ).first()
        if existing_pending is None:
            session.add(
                PasswordResetRequest(
                    user_id=user.id,
                    identifier_submitted=identifier,
                    user_note=(body.note.strip() if body.note and body.note.strip() else None),
                    status="pending",
                )
            )
            session.commit()

    return ForgotPasswordResponse(
        status="submitted",
        message="If a matching account exists, an admin notification has been sent. The admin will set a new password and contact you.",
    )


@app.get("/auth/me", response_model=AuthSessionResponse)
def auth_me(
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> AuthSessionResponse:
    """Return authenticated user profile and fresh diagnosis/subscription state."""
    user, ent = _get_user_and_entitlement(str(claims["sub"]), session)
    if user.approval_status != "approved":
        raise HTTPException(status_code=403, detail="Account is not approved")
    token = create_access_token(user.id, user.role)
    return _build_auth_response(user, ent, session, token)


@app.get("/admin/overview", response_model=AdminOverviewResponse)
def admin_overview(
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> AdminOverviewResponse:
    """Return all users, pending approvals, billing records, session logs, and reviews."""
    users = session.exec(select(User).order_by(User.created_at.desc())).all()
    entitlements = {
        ent.user_id: ent for ent in session.exec(select(Entitlement)).all()
    }
    user_by_id = {u.id: u for u in users}

    user_records: list[AdminUserRecordResponse] = []
    pending_count = 0
    approved_count = 0
    rejected_count = 0
    diagnosis_paid_count = 0
    active_subscriptions_count = 0
    total_sessions_used = 0

    for u in users:
        ent = entitlements.get(u.id)
        if ent is None:
            ent = Entitlement(user_id=u.id)
            session.add(ent)
            session.commit()
            session.refresh(ent)

        diag, sub = _format_entitlements(ent, session)
        if u.approval_status == "pending":
            pending_count += 1
        elif u.approval_status == "rejected":
            rejected_count += 1
        else:
            approved_count += 1

        if diag.paid and u.role == "patient":
            diagnosis_paid_count += 1
        if sub.status == "active" and u.role == "patient":
            active_subscriptions_count += 1
        if u.role == "patient":
            total_sessions_used += sub.sessions_used

        user_records.append(
            AdminUserRecordResponse(
                user=_format_user(u),
                diagnosis=diag,
                subscription=sub,
            )
        )

    consumptions = session.exec(
        select(SessionConsumption).order_by(SessionConsumption.created_at.desc()).limit(100)
    ).all()
    session_logs = [
        AdminSessionLogResponse(
            id=c.id,
            user_id=c.user_id,
            username=user_by_id[c.user_id].username if c.user_id in user_by_id else c.user_id,
            name=user_by_id[c.user_id].name if c.user_id in user_by_id else c.user_id,
            phone=user_by_id[c.user_id].phone if c.user_id in user_by_id else None,
            email=user_by_id[c.user_id].email if c.user_id in user_by_id else None,
            word_text=c.word_text,
            session_key=c.session_key,
            created_at=_as_utc(c.created_at).isoformat(),
        )
        for c in consumptions
    ]

    all_payments = session.exec(
        select(PaymentRequest).order_by(PaymentRequest.created_at.desc())
    ).all()
    payment_items = [
        _format_payment(p, user_by_id.get(p.user_id)) for p in all_payments
    ]
    pending_payments_count = sum(1 for p in all_payments if p.status == "pending")

    all_resets = session.exec(
        select(PasswordResetRequest).order_by(PasswordResetRequest.created_at.desc())
    ).all()
    reset_items = [
        _format_password_reset(r, user_by_id.get(r.user_id)) for r in all_resets
    ]
    pending_resets_count = sum(1 for r in all_resets if r.status == "pending")

    reviews = session.exec(select(Review).order_by(Review.created_at.desc())).all()
    review_items = [
        ReviewItemResponse(
            id=r.id,
            author=r.author_name,
            author_bn=r.author_name_bn,
            role=r.role,
            rating=r.rating,
            comment_en=r.comment_en,
            comment_bn=r.comment_bn,
            created_at=_as_utc(r.created_at).isoformat(),
        )
        for r in reviews
    ]

    return AdminOverviewResponse(
        summary=AdminSummaryResponse(
            total_users=len(users),
            pending_count=pending_count,
            approved_count=approved_count,
            rejected_count=rejected_count,
            pending_payments_count=pending_payments_count,
            pending_resets_count=pending_resets_count,
            diagnosis_paid_count=diagnosis_paid_count,
            diagnosis_revenue_bdt=diagnosis_paid_count * DIAGNOSIS_FEE_BDT,
            active_subscriptions_count=active_subscriptions_count,
            subscription_revenue_bdt=active_subscriptions_count * SUBSCRIPTION_FEE_BDT,
            total_sessions_used=total_sessions_used,
            total_reviews=len(review_items),
        ),
        users=user_records,
        payment_requests=payment_items,
        password_resets=reset_items,
        session_logs=session_logs,
        reviews=review_items,
    )


@app.post("/admin/users/{user_id}/approve", response_model=AdminUserRecordResponse)
def admin_approve_user(
    user_id: str,
    body: AdminDecisionRequest | None = None,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> AdminUserRecordResponse:
    """Approve a pending user account so they can sign in."""
    user, ent = _get_user_and_entitlement(user_id, session)
    user.approval_status = "approved"
    if user.role != "admin":
        user.role = user.requested_role or "patient"
    user.approval_note = (body.note.strip() if body and body.note else None)
    user.reviewed_at = utc_now()
    session.add(user)
    session.commit()
    session.refresh(user)
    diag, sub = _format_entitlements(ent, session)
    return AdminUserRecordResponse(user=_format_user(user), diagnosis=diag, subscription=sub)


@app.post("/admin/users/{user_id}/reject", response_model=AdminUserRecordResponse)
def admin_reject_user(
    user_id: str,
    body: AdminDecisionRequest | None = None,
    admin_claims: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> AdminUserRecordResponse:
    """Reject a registration request and prevent sign-in."""
    if str(admin_claims["sub"]) == user_id:
        raise HTTPException(status_code=400, detail="Cannot reject your own admin account")
    user, ent = _get_user_and_entitlement(user_id, session)
    user.approval_status = "rejected"
    user.approval_note = (body.note.strip() if body and body.note else None)
    user.reviewed_at = utc_now()
    session.add(user)
    session.commit()
    session.refresh(user)
    diag, sub = _format_entitlements(ent, session)
    return AdminUserRecordResponse(user=_format_user(user), diagnosis=diag, subscription=sub)


@app.delete("/admin/reviews/{review_id}")
def admin_delete_review(
    review_id: str,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> dict[str, str]:
    """Delete a review from the public reviews feed."""
    review = session.get(Review, review_id)
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found")
    session.delete(review)
    session.commit()
    return {"status": "deleted", "id": review_id}


@app.post("/admin/password-resets/{reset_id}/resolve", response_model=PasswordResetResponse)
def admin_resolve_password_reset(
    reset_id: str,
    body: AdminSetPasswordRequest,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> PasswordResetResponse:
    """Admin sets a new password for a user's reset request and marks it resolved."""
    req = session.get(PasswordResetRequest, reset_id)
    if req is None:
        raise HTTPException(status_code=404, detail="Password reset request not found")

    user, _ = _get_user_and_entitlement(req.user_id, session)
    if user.role == "admin":
        raise HTTPException(status_code=400, detail="Use SQL script to rotate admin password")

    new_pass = body.new_password.strip()
    if len(new_pass) < 8:
        raise HTTPException(status_code=422, detail="New password must be at least 8 characters")

    user.password_hash = hash_password(new_pass)
    req.status = "resolved"
    req.admin_note = body.note.strip() if body.note and body.note.strip() else None
    req.resolved_at = utc_now()
    session.add(user)
    session.add(req)
    session.commit()
    session.refresh(req)
    return _format_password_reset(req, user)


@app.post("/admin/password-resets/{reset_id}/dismiss", response_model=PasswordResetResponse)
def admin_dismiss_password_reset(
    reset_id: str,
    body: AdminDecisionRequest | None = None,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> PasswordResetResponse:
    """Dismiss a password reset notification without changing the user's password."""
    req = session.get(PasswordResetRequest, reset_id)
    if req is None:
        raise HTTPException(status_code=404, detail="Password reset request not found")

    user = session.get(User, req.user_id)
    req.status = "dismissed"
    req.admin_note = body.note.strip() if body and body.note and body.note.strip() else "Dismissed by admin."
    req.resolved_at = utc_now()
    session.add(req)
    session.commit()
    session.refresh(req)
    return _format_password_reset(req, user)


@app.post("/admin/users/{user_id}/set-password", response_model=AdminUserRecordResponse)
def admin_set_user_password(
    user_id: str,
    body: AdminSetPasswordRequest,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> AdminUserRecordResponse:
    """Allow admin to directly set any non-admin user's password and auto-resolve open reset requests."""
    user, ent = _get_user_and_entitlement(user_id, session)
    if user.role == "admin":
        raise HTTPException(status_code=400, detail="Use SQL script to rotate admin password")

    new_pass = body.new_password.strip()
    if len(new_pass) < 8:
        raise HTTPException(status_code=422, detail="New password must be at least 8 characters")

    now = utc_now()
    user.password_hash = hash_password(new_pass)
    session.add(user)

    open_resets = session.exec(
        select(PasswordResetRequest).where(
            PasswordResetRequest.user_id == user.id,
            PasswordResetRequest.status == "pending",
        )
    ).all()
    for req in open_resets:
        req.status = "resolved"
        req.admin_note = body.note.strip() if body.note and body.note.strip() else "Password updated by admin."
        req.resolved_at = now
        session.add(req)

    session.commit()
    session.refresh(user)
    diag, sub = _format_entitlements(ent, session)
    return AdminUserRecordResponse(user=_format_user(user), diagnosis=diag, subscription=sub)


def _submit_payment_request(
    package_type: str,
    amount_bdt: int,
    body: CheckoutRequest,
    user: User,
    ent: Entitlement,
    session: Session,
) -> PaymentSubmissionResponse:
    """Create a pending manual mobile banking verification request for admin review."""
    method = body.payment_method.strip().lower()
    if method not in {"bkash", "nagad", "rocket"}:
        raise HTTPException(
            status_code=422,
            detail="Payment method must be bkash, nagad, or rocket.",
        )
    tx_id = body.tx_ref.strip()
    if len(tx_id) < 4:
        raise HTTPException(
            status_code=422,
            detail="Please enter your mobile banking Transaction ID (at least 4 characters).",
        )

    reused = session.exec(
        select(PaymentRequest).where(
            func.lower(PaymentRequest.tx_id) == tx_id.lower(),
            PaymentRequest.status.in_(["pending", "approved"]),
        )
    ).first()
    if reused is not None:
        raise HTTPException(
            status_code=409,
            detail="This Transaction ID has already been submitted. Each TrxID can be used only once.",
        )

    existing_pending = session.exec(
        select(PaymentRequest).where(
            PaymentRequest.user_id == user.id,
            PaymentRequest.package_type == package_type,
            PaymentRequest.status == "pending",
        )
    ).first()
    if existing_pending is not None:
        raise HTTPException(
            status_code=409,
            detail=f"Payment TrxID {existing_pending.tx_id} is already waiting for admin verification.",
        )

    sender = normalize_phone(body.sender_number or user.phone or "") or None
    payment = PaymentRequest(
        user_id=user.id,
        package_type=package_type,
        amount_bdt=amount_bdt,
        payment_method=method,
        merchant_number=MOBILE_BANKING_NUMBER,
        sender_number=sender,
        tx_id=tx_id,
        status="pending",
    )
    session.add(payment)
    session.commit()
    session.refresh(payment)
    diag, sub = _format_entitlements(ent, session)
    return PaymentSubmissionResponse(
        payment=_format_payment(payment, user),
        diagnosis=diag,
        subscription=sub,
    )


@app.post("/admin/payments/{payment_id}/approve", response_model=PaymentRequestResponse)
def admin_approve_payment(
    payment_id: str,
    body: AdminDecisionRequest | None = None,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> PaymentRequestResponse:
    """Verify a user's mobile banking Transaction ID and unlock diagnosis or subscription."""
    payment = session.get(PaymentRequest, payment_id)
    if payment is None:
        raise HTTPException(status_code=404, detail="Payment request not found")

    user, ent = _get_user_and_entitlement(payment.user_id, session)
    now = utc_now()
    payment.status = "approved"
    payment.admin_note = body.note.strip() if body and body.note else None
    payment.reviewed_at = now

    if payment.package_type == "diagnosis":
        ent.diagnosis_paid = True
        ent.diagnosis_fee_bdt = DIAGNOSIS_FEE_BDT
        ent.diagnosis_paid_at = now
        ent.diagnosis_tx_ref = f"{payment.payment_method.upper()}:{payment.tx_id}"
    else:
        ent.subscription_status = "active"
        ent.subscription_plan = SUBSCRIPTION_PLAN_ID
        ent.subscription_fee_bdt = SUBSCRIPTION_FEE_BDT
        ent.sessions_limit = SUBSCRIPTION_SESSIONS_LIMIT
        ent.sessions_used = 0
        ent.subscription_started_at = now
        ent.subscription_expires_at = now + timedelta(days=30)
        ent.subscription_tx_ref = f"{payment.payment_method.upper()}:{payment.tx_id}"

    session.add(payment)
    session.add(ent)
    session.commit()
    session.refresh(payment)
    return _format_payment(payment, user)


@app.post("/admin/payments/{payment_id}/reject", response_model=PaymentRequestResponse)
def admin_reject_payment(
    payment_id: str,
    body: AdminDecisionRequest | None = None,
    _admin: dict = Depends(require_admin_claims),
    session: Session = Depends(get_session),
) -> PaymentRequestResponse:
    """Reject a payment request if Transaction ID cannot be matched; keeps access locked."""
    payment = session.get(PaymentRequest, payment_id)
    if payment is None:
        raise HTTPException(status_code=404, detail="Payment request not found")

    user, _ = _get_user_and_entitlement(payment.user_id, session)
    payment.status = "rejected"
    payment.admin_note = (
        body.note.strip()
        if body and body.note
        else "Transaction ID did not match mobile banking statement."
    )
    payment.reviewed_at = utc_now()
    session.add(payment)
    session.commit()
    session.refresh(payment)
    return _format_payment(payment, user)


@app.post("/billing/diagnosis", response_model=PaymentSubmissionResponse)
def unlock_diagnosis(
    body: CheckoutRequest,
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> PaymentSubmissionResponse:
    """Submit a 50 BDT mobile banking payment request for admin verification."""
    user, ent = _get_active_user_and_entitlement(str(claims["sub"]), session)
    return _submit_payment_request("diagnosis", DIAGNOSIS_FEE_BDT, body, user, ent, session)


@app.post("/billing/subscribe", response_model=PaymentSubmissionResponse)
def activate_subscription(
    body: CheckoutRequest,
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> PaymentSubmissionResponse:
    """Submit a 299 BDT / 60-session mobile banking payment request for admin verification."""
    user, ent = _get_active_user_and_entitlement(str(claims["sub"]), session)
    return _submit_payment_request("subscription", SUBSCRIPTION_FEE_BDT, body, user, ent, session)


@app.post("/therapy/session/consume", response_model=SubscriptionStateResponse)
def consume_therapy_session(
    body: ConsumeSessionRequest,
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> SubscriptionStateResponse:
    """Idempotently consume 1 session from the user's 60-session monthly package."""
    user, ent = _get_active_user_and_entitlement(str(claims["sub"]), session)
    _, sub = _format_entitlements(ent, session)
    if sub.status != "active":
        raise HTTPException(
            status_code=402,
            detail="Active 299 BDT (60 sessions/month) subscription required",
        )

    existing = session.exec(
        select(SessionConsumption).where(
            SessionConsumption.user_id == user.id,
            SessionConsumption.session_key == body.session_key,
        )
    ).first()
    if existing is not None:
        return sub

    if ent.sessions_used >= ent.sessions_limit:
        raise HTTPException(
            status_code=402,
            detail="Monthly 60-session limit reached. Renew package to continue.",
        )

    session.add(
        SessionConsumption(
            user_id=user.id,
            session_key=body.session_key,
            word_text=body.word_text,
        )
    )
    ent.sessions_used += 1
    session.add(ent)
    session.commit()
    session.refresh(ent)
    _, updated_sub = _format_entitlements(ent, session)
    return updated_sub


@app.get("/reviews", response_model=list[ReviewItemResponse])
def list_reviews(session: Session = Depends(get_session)) -> list[ReviewItemResponse]:
    """Return latest patient, caregiver, and therapist reviews."""
    rows = session.exec(select(Review).order_by(Review.created_at.desc()).limit(12)).all()
    return [
        ReviewItemResponse(
            id=r.id,
            author=r.author_name,
            author_bn=r.author_name_bn,
            role=r.role,
            rating=r.rating,
            comment_en=r.comment_en,
            comment_bn=r.comment_bn,
            created_at=_as_utc(r.created_at).isoformat(),
        )
        for r in rows
    ]


@app.post("/reviews", response_model=ReviewItemResponse)
def create_review(
    body: CreateReviewRequest,
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> ReviewItemResponse:
    """Save an authenticated user or therapist review."""
    user, _ = _get_active_user_and_entitlement(str(claims["sub"]), session)
    allowed_role = body.role if body.role in ("patient", "caregiver", "therapist") else user.role
    review = Review(
        user_id=user.id,
        author_name=user.name,
        author_name_bn=user.name_bn,
        role=allowed_role,
        rating=body.rating,
        comment_en=body.comment_en.strip(),
        comment_bn=(body.comment_bn or body.comment_en).strip(),
    )
    session.add(review)
    session.commit()
    session.refresh(review)
    return ReviewItemResponse(
        id=review.id,
        author=review.author_name,
        author_bn=review.author_name_bn,
        role=review.role,
        rating=review.rating,
        comment_en=review.comment_en,
        comment_bn=review.comment_bn,
        created_at=_as_utc(review.created_at).isoformat(),
    )


@app.get("/api/sentences", response_model=SentencesResponse)
def list_sentences() -> SentencesResponse:
    """Return the 32 predefined short Bangla sentences and unique lexicon size."""
    return SentencesResponse(
        sentence_count=len(PREDEFINED_SENTENCES),
        unique_word_count=len(unique_lexicon_words()),
        sentences=[SentenceItemResponse(**item) for item in PREDEFINED_SENTENCES],
    )


@app.post("/api/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(
    file: Annotated[UploadFile, File(description="Recorded spoken Bangla audio clip")],
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> TranscribeResponse:
    """Clean uploaded audio with ffmpeg and transcribe via greedy CTC with GPU queue guard."""
    _get_active_user_and_entitlement(str(claims["sub"]), session)
    payload = await file.read(MAX_AUDIO_UPLOAD_BYTES + 1)
    if len(payload) > MAX_AUDIO_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Recording is too large. Please keep it under 10 MB.")
    suffix = Path(file.filename or "recording.webm").suffix or ".webm"

    try:
        with cleaned_wav_file(payload, suffix=suffix) as (wav_path, audio_ms):
            asr: ConformerBanglaASR | BanglaWav2Vec2ASR = app.state.asr
            semaphore: asyncio.Semaphore = app.state.asr_semaphore
            async with semaphore:
                result = await anyio.to_thread.run_sync(asr.transcribe_file, wav_path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return TranscribeResponse(
        spoken_text=result.spoken_text,
        model_id=result.model_id,
        device=result.device,
        audio_ms=audio_ms,
        latency_ms=result.latency_ms,
    )


@app.post("/api/compare", response_model=CompareResponse)
def compare_utterance(body: CompareRequest) -> CompareResponse:
    """Align spoken Bangla transcript and attach clinical 5-step therapy plans."""
    result = align_bangla_sentences(body.desired_sentence, body.spoken_text)

    plans: list[WordTherapyPlanResponse] = []
    for tok in result.tokens:
        if tok.status in ("substituted", "omitted"):
            plan = build_word_therapy_plan(
                expected_word=tok.expected,
                spoken_word=tok.spoken,
                mismatch_type=tok.status,
                sentence_text=result.desired_sentence,
            )
            plans.append(
                WordTherapyPlanResponse(
                    expected_word=plan.expected_word,
                    spoken_word=plan.spoken_word,
                    mismatch_type=plan.mismatch_type,
                    articulation_rig=plan.articulation_rig,
                    phonation=plan.phonation,
                    articulation_label_bn=plan.articulation_label_bn,
                    articulation_label_en=plan.articulation_label_en,
                    placement_cue_bn=plan.placement_cue_bn,
                    placement_cue_en=plan.placement_cue_en,
                    carrier_phrase=plan.carrier_phrase,
                    steps=[
                        ClinicalStepResponse(
                            id=s.id,
                            stage_type=s.stage_type,
                            syllable=s.syllable,
                            contrast_text=s.contrast_text,
                            speech_rate=s.speech_rate,
                            cue_bn=s.cue_bn,
                            cue_en=s.cue_en,
                        )
                        for s in plan.steps
                    ],
                )
            )

    return CompareResponse(
        desired_sentence=result.desired_sentence,
        spoken_transcript=result.spoken_transcript,
        total_words=result.total_words,
        matched_count=result.matched_count,
        wrong_count=result.wrong_count,
        accuracy_pct=result.accuracy_pct,
        easy_sounds=result.easy_sounds,
        tokens=[
            CompareTokenResponse(
                index=tok.index,
                spoken=tok.spoken,
                expected=tok.expected,
                status=tok.status,
                is_wrong=tok.is_wrong,
                error_pattern=tok.error_pattern,
            )
            for tok in result.tokens
        ],
        therapy_plans=plans,
    )


@app.get("/api/tts")
async def tts_audio(
    text: Annotated[str, Query(min_length=1, max_length=120)],
    rate: Annotated[str, Query()] = "-10%",
    voice: Annotated[str, Query()] = DEFAULT_VOICE,
) -> Response:
    """Return disk-cached Bangladeshi Bangla neural MP3 audio for therapy cues."""
    try:
        audio_bytes = await synthesize_bangla_mp3(text=text, rate=rate, voice=voice)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Bangla TTS unavailable: {exc}",
        ) from exc

    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )


class PracticeScanPersistRequest(BaseModel):
    recording: dict
    new_words: list[dict] = []


class WordPlanUpdateRequest(BaseModel):
    word: dict


class TherapistAdjustmentSaveRequest(BaseModel):
    word: dict
    rule: dict


class TherapistPatientPayload(BaseModel):
    id: str
    name: str
    name_bn: str
    total_sessions: int
    total_attempts: int


class PracticeWorkspaceResponse(BaseModel):
    recordings: list[dict]
    words: list[dict]
    learned_rules: list[dict]


class TherapistOverviewResponse(BaseModel):
    patients: list[TherapistPatientPayload]
    recordings: list[dict]
    words: list[dict]
    learned_rules: list[dict]


def _serialize_therapist_rule(rule: TherapistRule) -> dict:
    try:
        syllables = json.loads(rule.preferred_syllables_json)
        if not isinstance(syllables, list):
            syllables = []
    except ValueError:
        syllables = []
    return {
        "id": rule.id,
        "patientId": rule.patient_id,
        "errorPattern": rule.error_pattern,
        "spokenOverride": rule.spoken_override,
        "expectedOverride": rule.expected_override,
        "preferredSyllables": syllables,
        "preferredReps": rule.preferred_reps,
        "note": rule.note,
        "createdAt": _as_utc(rule.created_at).isoformat(),
    }


def _safe_json_dict(raw: str) -> dict | None:
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else None
    except ValueError:
        return None


@app.get("/practice/state", response_model=PracticeWorkspaceResponse)
def get_practice_state(
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> PracticeWorkspaceResponse:
    """Return the authenticated patient's saved speech scans, word plans, and learned AI rules."""
    user, _ = _get_active_user_and_entitlement(str(claims["sub"]), session)

    scans = session.exec(
        select(PatientSpeechScan)
        .where(PatientSpeechScan.patient_user_id == user.id)
        .order_by(PatientSpeechScan.created_at.desc())
        .limit(30)
    ).all()
    word_rows = session.exec(
        select(PatientWordPlan)
        .where(PatientWordPlan.patient_user_id == user.id)
        .order_by(PatientWordPlan.updated_at.desc())
    ).all()
    rules = session.exec(
        select(TherapistRule)
        .where(TherapistRule.patient_id == user.patient_id)
        .order_by(TherapistRule.created_at.desc())
    ).all()

    return PracticeWorkspaceResponse(
        recordings=[d for row in scans if (d := _safe_json_dict(row.summary_json)) is not None],
        words=[d for row in word_rows if (d := _safe_json_dict(row.plan_json)) is not None],
        learned_rules=[_serialize_therapist_rule(r) for r in rules],
    )


@app.post("/practice/scans", response_model=dict)
def save_practice_scan(
    body: PracticeScanPersistRequest,
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> dict:
    """Persist a speech scan and its generated mispronounced word plans to PostgreSQL."""
    user, _ = _get_active_user_and_entitlement(str(claims["sub"]), session)
    rec_id = str(body.recording.get("id") or f"rec-{uuid.uuid4().hex[:10]}")
    recording_payload = {**body.recording, "id": rec_id, "patientId": user.patient_id}

    existing_scan = session.get(PatientSpeechScan, rec_id)
    if existing_scan is None:
        session.add(
            PatientSpeechScan(
                id=rec_id,
                patient_user_id=user.id,
                patient_id=user.patient_id,
                summary_json=json.dumps(recording_payload, ensure_ascii=False),
            )
        )
    else:
        existing_scan.summary_json = json.dumps(recording_payload, ensure_ascii=False)
        session.add(existing_scan)

    # Replace previous unmastered queue items for this patient while preserving mastered words.
    old_unmastered = session.exec(
        select(PatientWordPlan).where(
            PatientWordPlan.patient_user_id == user.id,
            PatientWordPlan.mastered == False,  # noqa: E712
        )
    ).all()
    for row in old_unmastered:
        session.delete(row)

    for word in body.new_words:
        word_id = str(word.get("id") or f"w-{uuid.uuid4().hex[:10]}")
        word_payload = {
            **word,
            "id": word_id,
            "patientId": user.patient_id,
            "recordingId": str(word.get("recordingId") or rec_id),
        }
        plan_row = PatientWordPlan(
            id=word_id,
            patient_user_id=user.id,
            patient_id=user.patient_id,
            recording_id=str(word_payload["recordingId"]),
            spoken_word=str(word_payload.get("spokenWord") or "")[:120],
            expected_word=str(word_payload.get("expectedWord") or "")[:120],
            mastered=bool(word_payload.get("mastered", False)),
            therapist_adjusted=bool(word_payload.get("therapistAdjusted", False)),
            plan_json=json.dumps(word_payload, ensure_ascii=False),
        )
        session.add(plan_row)

    session.commit()
    return {"status": "saved", "recording_id": rec_id}


@app.put("/practice/words/{word_id}", response_model=dict)
def update_practice_word_progress(
    word_id: str,
    body: WordPlanUpdateRequest,
    claims: dict = Depends(get_required_token_payload),
    session: Session = Depends(get_session),
) -> dict:
    """Persist patient attempt/recalibration progress on a single word plan."""
    user, _ = _get_active_user_and_entitlement(str(claims["sub"]), session)
    word_payload = {**body.word, "id": word_id, "patientId": user.patient_id}
    row = session.get(PatientWordPlan, word_id)
    if row is not None and row.patient_user_id != user.id:
        raise HTTPException(status_code=403, detail="Cannot update another patient's word plan")
    if row is None:
        row = PatientWordPlan(
            id=word_id,
            patient_user_id=user.id,
            patient_id=user.patient_id,
            recording_id=str(word_payload.get("recordingId") or "rec-manual"),
            spoken_word=str(word_payload.get("spokenWord") or "")[:120],
            expected_word=str(word_payload.get("expectedWord") or "")[:120],
            mastered=bool(word_payload.get("mastered", False)),
            therapist_adjusted=bool(word_payload.get("therapistAdjusted", False)),
            plan_json=json.dumps(word_payload, ensure_ascii=False),
            updated_at=utc_now(),
        )
    else:
        row.mastered = bool(word_payload.get("mastered", False))
        row.therapist_adjusted = bool(word_payload.get("therapistAdjusted", row.therapist_adjusted))
        row.plan_json = json.dumps(word_payload, ensure_ascii=False)
        row.updated_at = utc_now()
    session.add(row)
    session.commit()
    return {"status": "updated", "word_id": word_id}


@app.get("/therapist/overview", response_model=TherapistOverviewResponse)
def get_therapist_overview(
    _actor: User = Depends(require_therapist_or_admin_claims),
    session: Session = Depends(get_session),
) -> TherapistOverviewResponse:
    """Return all approved patients, their speech scans, active/mastered word plans, and learned AI rules."""
    patient_users = session.exec(
        select(User)
        .where(User.role == "patient", User.approval_status == "approved")
        .order_by(User.created_at.desc())
    ).all()
    scans = session.exec(
        select(PatientSpeechScan).order_by(PatientSpeechScan.created_at.desc()).limit(100)
    ).all()
    word_rows = session.exec(
        select(PatientWordPlan).order_by(PatientWordPlan.updated_at.desc())
    ).all()
    rules = session.exec(
        select(TherapistRule).order_by(TherapistRule.created_at.desc())
    ).all()

    parsed_recordings = [
        d for row in scans if (d := _safe_json_dict(row.summary_json)) is not None
    ]
    parsed_words = [
        d for row in word_rows if (d := _safe_json_dict(row.plan_json)) is not None
    ]

    scan_counts: dict[str, int] = {}
    for row in scans:
        scan_counts[row.patient_id] = scan_counts.get(row.patient_id, 0) + 1

    attempt_counts: dict[str, int] = {}
    for w in parsed_words:
        pid = str(w.get("patientId") or "")
        reps = int(w.get("repsCompleted") or 0)
        if pid:
            attempt_counts[pid] = attempt_counts.get(pid, 0) + reps

    patients_payload = [
        TherapistPatientPayload(
            id=u.patient_id,
            name=u.name,
            name_bn=u.name_bn,
            total_sessions=scan_counts.get(u.patient_id, 0),
            total_attempts=attempt_counts.get(u.patient_id, 0),
        )
        for u in patient_users
    ]

    return TherapistOverviewResponse(
        patients=patients_payload,
        recordings=parsed_recordings,
        words=parsed_words,
        learned_rules=[_serialize_therapist_rule(r) for r in rules],
    )


@app.post("/therapist/words/{word_id}/adjust", response_model=dict)
def save_therapist_adjustment(
    word_id: str,
    body: TherapistAdjustmentSaveRequest,
    actor: User = Depends(require_therapist_or_admin_claims),
    session: Session = Depends(get_session),
) -> dict:
    """Update a patient word plan and persist the learned AI calibration rule."""
    row = session.get(PatientWordPlan, word_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Patient word plan not found")

    word_payload = {**body.word, "id": word_id, "patientId": row.patient_id}
    row.expected_word = str(word_payload.get("expectedWord") or row.expected_word)[:120]
    row.mastered = bool(word_payload.get("mastered", False))
    row.therapist_adjusted = True
    row.plan_json = json.dumps(word_payload, ensure_ascii=False)
    row.updated_at = utc_now()
    session.add(row)

    error_pattern = str(body.rule.get("errorPattern") or "").strip()[:120]
    expected_override = str(body.rule.get("expectedOverride") or row.expected_word).strip()[:120]
    spoken_override = body.rule.get("spokenOverride")
    preferred_syllables = body.rule.get("preferredSyllables")
    if not isinstance(preferred_syllables, list) or not preferred_syllables:
        preferred_syllables = [row.expected_word]
    preferred_reps = int(body.rule.get("preferredReps") or len(preferred_syllables))
    preferred_reps = max(5, min(10, preferred_reps))
    note = str(body.rule.get("note") or "Therapist syllable sequence adjustment").strip()[:300]

    existing_rules = session.exec(
        select(TherapistRule).where(
            TherapistRule.patient_id == row.patient_id,
            TherapistRule.error_pattern == error_pattern,
            TherapistRule.expected_override == expected_override,
        )
    ).all()
    for dup in existing_rules:
        session.delete(dup)

    rule_id = str(body.rule.get("id") or f"rule-{uuid.uuid4().hex[:10]}")
    new_rule = TherapistRule(
        id=rule_id,
        patient_id=row.patient_id,
        therapist_user_id=actor.id,
        error_pattern=error_pattern,
        spoken_override=str(spoken_override)[:120] if spoken_override else None,
        expected_override=expected_override,
        preferred_syllables_json=json.dumps(preferred_syllables, ensure_ascii=False),
        preferred_reps=preferred_reps,
        note=note,
    )
    session.add(new_rule)
    session.commit()
    session.refresh(new_rule)

    return {
        "word": word_payload,
        "rule": _serialize_therapist_rule(new_rule),
    }


@app.delete("/therapist/rules/{rule_id}", response_model=dict)
def delete_therapist_rule(
    rule_id: str,
    _actor: User = Depends(require_therapist_or_admin_claims),
    session: Session = Depends(get_session),
) -> dict:
    """Remove a saved therapist calibration rule."""
    rule = session.get(TherapistRule, rule_id)
    if rule is None:
        raise HTTPException(status_code=404, detail="Learned AI rule not found")
    session.delete(rule)
    session.commit()
    return {"status": "deleted", "rule_id": rule_id}
