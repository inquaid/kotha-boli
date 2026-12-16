"""FastAPI entrypoint for Bangla ASR, DP comparison, auth, admin, billing, reviews, and TTS."""

import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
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
    PaymentRequest,
    Review,
    SessionConsumption,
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
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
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
