import {
  clearAuthenticatedSession,
  loadAppState,
  saveAppState,
} from '@/lib/demo-store';
import type {
  AdminOverviewData,
  AdminUserRecord,
  ApprovalStatus,
  DiagnosisEntitlement,
  MispronouncedWordItem,
  MobileBankingMethod,
  PasswordResetItem,
  PasswordResetStatus,
  PatientProfile,
  PaymentPackageType,
  PaymentRequestItem,
  RegisterPendingResult,
  ReviewItem,
  ReviewRole,
  SpeechRecordingSummary,
  SubscriptionState,
  TherapistAdjustmentRule,
  UserAccount,
  UserRole,
} from '@/types/kotha-boli';

export const ASR_API_BASE = (
  import.meta.env.PUBLIC_ASR_API_URL || 'https://api-kothaboli.navojatralabs.com'
).replace(/\/$/, '');

export const MOBILE_BANKING_NUMBER = '01320356909';

export interface AuthApiResponse {
  token: string;
  user: UserAccount;
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
}

export interface PaymentSubmissionResult {
  payment: PaymentRequestItem;
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
}

interface RawUserPayload {
  id: string;
  username: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  requested_role?: 'patient' | 'therapist';
  approval_status?: ApprovalStatus;
  approval_note?: string | null;
  patient_id: string;
  name: string;
  name_bn: string;
  created_at?: string;
  reviewed_at?: string | null;
}

interface RawPaymentPayload {
  id: string;
  user_id: string;
  username: string;
  user_name: string;
  phone?: string | null;
  email?: string | null;
  package_type: PaymentPackageType;
  amount_bdt: number;
  payment_method: MobileBankingMethod;
  merchant_number: string;
  sender_number?: string | null;
  tx_id: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

interface RawDiagnosisPayload {
  paid: boolean;
  fee_bdt: number;
  paid_at?: string | null;
  tx_ref?: string | null;
  latest_payment?: RawPaymentPayload | null;
}

interface RawSubscriptionPayload {
  status: 'inactive' | 'active' | 'expired';
  plan_id: 'pack_60_monthly';
  price_bdt: number;
  sessions_limit: number;
  sessions_used: number;
  sessions_remaining: number;
  started_at?: string | null;
  expires_at?: string | null;
  tx_ref?: string | null;
  latest_payment?: RawPaymentPayload | null;
}

interface RawAuthPayload {
  token: string;
  user: RawUserPayload;
  diagnosis: RawDiagnosisPayload;
  subscription: RawSubscriptionPayload;
}

interface RawRegisterPayload {
  status: 'pending';
  message: string;
  user: RawUserPayload;
}

interface RawReviewPayload {
  id: string;
  author: string;
  author_bn: string;
  role: ReviewRole;
  rating: number;
  comment_en: string;
  comment_bn: string;
  created_at: string;
}

interface RawPasswordResetPayload {
  id: string;
  user_id: string;
  username: string;
  user_name: string;
  role: UserRole;
  phone?: string | null;
  email?: string | null;
  identifier_submitted: string;
  user_note?: string | null;
  status: PasswordResetStatus;
  admin_note?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

interface RawAdminOverviewPayload {
  summary: {
    total_users: number;
    pending_count: number;
    approved_count: number;
    rejected_count: number;
    pending_payments_count?: number;
    pending_resets_count?: number;
    diagnosis_paid_count: number;
    diagnosis_revenue_bdt: number;
    active_subscriptions_count: number;
    subscription_revenue_bdt: number;
    total_sessions_used: number;
    total_reviews: number;
  };
  users: Array<{
    user: RawUserPayload;
    diagnosis: RawDiagnosisPayload;
    subscription: RawSubscriptionPayload;
  }>;
  payment_requests?: RawPaymentPayload[];
  password_resets?: RawPasswordResetPayload[];
  session_logs: Array<{
    id: string;
    user_id: string;
    username: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    word_text: string;
    session_key: string;
    created_at: string;
  }>;
  reviews: RawReviewPayload[];
}

function mapUser(raw: RawUserPayload): UserAccount {
  return {
    id: raw.id,
    username: raw.username,
    email: raw.email ?? null,
    phone: raw.phone ?? null,
    role: raw.role,
    requestedRole: raw.requested_role ?? 'patient',
    approvalStatus: raw.approval_status ?? 'approved',
    approvalNote: raw.approval_note ?? null,
    patientId: raw.patient_id,
    name: raw.name,
    nameBn: raw.name_bn,
    createdAt: raw.created_at,
    reviewedAt: raw.reviewed_at ?? null,
  };
}

function mapPayment(raw: RawPaymentPayload): PaymentRequestItem {
  return {
    id: raw.id,
    userId: raw.user_id,
    username: raw.username,
    userName: raw.user_name,
    phone: raw.phone ?? null,
    email: raw.email ?? null,
    packageType: raw.package_type,
    amountBdt: raw.amount_bdt,
    paymentMethod: raw.payment_method,
    merchantNumber: raw.merchant_number,
    senderNumber: raw.sender_number ?? null,
    txId: raw.tx_id,
    status: raw.status,
    adminNote: raw.admin_note ?? null,
    createdAt: raw.created_at,
    reviewedAt: raw.reviewed_at ?? null,
  };
}

function mapDiagnosis(raw: RawDiagnosisPayload): DiagnosisEntitlement {
  return {
    paid: raw.paid,
    feeBdt: raw.fee_bdt,
    paidAt: raw.paid_at ?? null,
    txRef: raw.tx_ref ?? null,
    latestPayment: raw.latest_payment ? mapPayment(raw.latest_payment) : null,
  };
}

function mapSubscription(raw: RawSubscriptionPayload): SubscriptionState {
  return {
    status: raw.status,
    planId: raw.plan_id,
    priceBdt: raw.price_bdt,
    sessionsLimit: raw.sessions_limit,
    sessionsUsed: raw.sessions_used,
    sessionsRemaining: raw.sessions_remaining,
    startedAt: raw.started_at ?? null,
    expiresAt: raw.expires_at ?? null,
    txRef: raw.tx_ref ?? null,
    latestPayment: raw.latest_payment ? mapPayment(raw.latest_payment) : null,
  };
}

function mapAuth(raw: RawAuthPayload): AuthApiResponse {
  return {
    token: raw.token,
    user: mapUser(raw.user),
    diagnosis: mapDiagnosis(raw.diagnosis),
    subscription: mapSubscription(raw.subscription),
  };
}

function mapPasswordReset(raw: RawPasswordResetPayload): PasswordResetItem {
  return {
    id: raw.id,
    userId: raw.user_id,
    username: raw.username,
    userName: raw.user_name,
    role: raw.role,
    phone: raw.phone ?? null,
    email: raw.email ?? null,
    identifierSubmitted: raw.identifier_submitted,
    userNote: raw.user_note ?? null,
    status: raw.status,
    adminNote: raw.admin_note ?? null,
    createdAt: raw.created_at,
    resolvedAt: raw.resolved_at ?? null,
  };
}

function mapReview(raw: RawReviewPayload): ReviewItem {
  return {
    id: raw.id,
    author: raw.author,
    authorBn: raw.author_bn,
    role: raw.role,
    rating: raw.rating,
    commentEn: raw.comment_en,
    commentBn: raw.comment_bn,
    createdAt: raw.created_at,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 8000,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch {
    throw new Error(
      'Unable to connect to the Kotha Boli server. Please check your connection and try again.',
    );
  } finally {
    clearTimeout(id);
  }
}

export function extractApiErrorDetail(
  payload: unknown,
  fallbackError: string,
): string {
  if (!payload || typeof payload !== 'object') return fallbackError;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const msg = (item as { msg?: unknown }).msg;
          const loc = (item as { loc?: unknown }).loc;
          const field =
            Array.isArray(loc) && loc.length > 0
              ? String(loc[loc.length - 1])
              : '';
          if (typeof msg === 'string' && msg.trim()) {
            return field && field !== 'body' ? `${field}: ${msg}` : msg;
          }
        }
        return '';
      })
      .filter(Boolean);
    if (messages.length > 0) return messages.join(' · ');
  }
  return fallbackError;
}

async function parseApiResponse<T>(
  res: Response,
  fallbackError: string,
): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(extractApiErrorDetail(err, fallbackError));
  }
  return (await res.json()) as T;
}

export async function loginWithPassword(
  identifier: string,
  password: string,
): Promise<AuthApiResponse> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  return mapAuth(
    await parseApiResponse<RawAuthPayload>(res, 'Invalid credentials'),
  );
}

export async function registerWithPassword(payload: {
  name: string;
  username: string;
  phone: string;
  email: string;
  password: string;
  requestedRole?: 'patient' | 'therapist';
}): Promise<RegisterPendingResult> {
  const requestedRole = payload.requestedRole ?? 'patient';
  const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: payload.name,
      username: payload.username,
      phone: payload.phone,
      email: payload.email,
      password: payload.password,
      requested_role: requestedRole,
    }),
  });
  const data = await parseApiResponse<RawRegisterPayload>(
    res,
    'Could not submit registration',
  );
  return {
    status: data.status,
    message: data.message,
    user: mapUser(data.user),
  };
}

export async function fetchCurrentSession(
  token: string,
): Promise<AuthApiResponse | null> {
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401 || res.status === 403) {
      saveAppState(clearAuthenticatedSession(loadAppState()));
      return null;
    }
    if (!res.ok) return null;
    return mapAuth((await res.json()) as RawAuthPayload);
  } catch {
    return null;
  }
}

interface PaymentCheckoutPayload {
  txRef: string;
  paymentMethod: MobileBankingMethod;
  senderNumber?: string;
}

async function submitPaymentRequestApi(
  token: string,
  packageType: PaymentPackageType,
  payload: PaymentCheckoutPayload,
): Promise<PaymentSubmissionResult> {
  const cleanTxId = payload.txRef.trim();
  if (cleanTxId.length < 4) {
    throw new Error(
      'Please enter your mobile banking Transaction ID (at least 4 characters).',
    );
  }

  const endpoint =
    packageType === 'diagnosis' ? '/billing/diagnosis' : '/billing/subscribe';

  const res = await fetchWithTimeout(`${ASR_API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      tx_ref: cleanTxId,
      payment_method: payload.paymentMethod,
      sender_number: payload.senderNumber?.trim() || null,
    }),
  });
  const raw = await parseApiResponse<{
    payment?: RawPaymentPayload;
    diagnosis?: RawDiagnosisPayload;
    subscription?: RawSubscriptionPayload;
  }>(res, 'Payment submission failed');
  if (!raw.payment || !raw.diagnosis || !raw.subscription) {
    throw new Error(
      'Unexpected server response. Please refresh and try again.',
    );
  }
  return {
    payment: mapPayment(raw.payment),
    diagnosis: mapDiagnosis(raw.diagnosis),
    subscription: mapSubscription(raw.subscription),
  };
}

export async function unlockDiagnosisApi(
  token: string,
  payload: PaymentCheckoutPayload,
): Promise<PaymentSubmissionResult> {
  return submitPaymentRequestApi(token, 'diagnosis', payload);
}

export async function subscribePracticeApi(
  token: string,
  payload: PaymentCheckoutPayload,
): Promise<PaymentSubmissionResult> {
  return submitPaymentRequestApi(token, 'subscription', payload);
}

export async function consumeTherapySessionApi(
  token: string,
  _currentSub: SubscriptionState,
  consumedKeys: string[],
  sessionKey: string,
  wordText: string,
): Promise<{ subscription: SubscriptionState; alreadyConsumed: boolean }> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/therapy/session/consume`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        session_key: sessionKey,
        word_text: wordText,
      }),
    },
  );
  const nextSub = mapSubscription(
    await parseApiResponse<RawSubscriptionPayload>(
      res,
      'Unable to start therapy session',
    ),
  );
  return {
    subscription: nextSub,
    alreadyConsumed: consumedKeys.includes(sessionKey),
  };
}

export async function fetchReviewsApi(): Promise<ReviewItem[] | null> {
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/reviews`, { method: 'GET' }, 4000);
    if (!res.ok) return null;
    const rows = (await res.json()) as RawReviewPayload[];
    return rows.map(mapReview);
  } catch {
    return null;
  }
}

export async function submitReviewApi(
  token: string,
  _author: { name: string; nameBn: string },
  payload: { rating: number; commentEn: string; commentBn?: string; role: ReviewRole },
): Promise<ReviewItem> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      rating: payload.rating,
      comment_en: payload.commentEn,
      comment_bn: payload.commentBn ?? payload.commentEn,
      role: payload.role,
    }),
  });
  return mapReview(
    await parseApiResponse<RawReviewPayload>(res, 'Could not submit review'),
  );
}

export async function fetchAdminOverviewApi(
  token: string,
): Promise<AdminOverviewData> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/admin/overview`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await parseApiResponse<RawAdminOverviewPayload>(
    res,
    'Could not load admin overview',
  );
  return {
    summary: {
      totalUsers: raw.summary.total_users,
      pendingCount: raw.summary.pending_count,
      approvedCount: raw.summary.approved_count,
      rejectedCount: raw.summary.rejected_count,
      pendingPaymentsCount: raw.summary.pending_payments_count ?? 0,
      pendingResetsCount: raw.summary.pending_resets_count ?? 0,
      diagnosisPaidCount: raw.summary.diagnosis_paid_count,
      diagnosisRevenueBdt: raw.summary.diagnosis_revenue_bdt,
      activeSubscriptionsCount: raw.summary.active_subscriptions_count,
      subscriptionRevenueBdt: raw.summary.subscription_revenue_bdt,
      totalSessionsUsed: raw.summary.total_sessions_used,
      totalReviews: raw.summary.total_reviews,
    },
    users: raw.users.map((u) => ({
      user: mapUser(u.user),
      diagnosis: mapDiagnosis(u.diagnosis),
      subscription: mapSubscription(u.subscription),
    })),
    paymentRequests: (raw.payment_requests ?? []).map(mapPayment),
    passwordResets: (raw.password_resets ?? []).map(mapPasswordReset),
    sessionLogs: raw.session_logs.map((l) => ({
      id: l.id,
      userId: l.user_id,
      username: l.username,
      name: l.name,
      phone: l.phone ?? null,
      email: l.email ?? null,
      wordText: l.word_text,
      sessionKey: l.session_key,
      createdAt: l.created_at,
    })),
    reviews: raw.reviews.map(mapReview),
  };
}

async function decideUserApi(
  token: string,
  userId: string,
  decision: 'approve' | 'reject',
  note?: string,
): Promise<AdminUserRecord> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/admin/users/${encodeURIComponent(userId)}/${decision}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ note: note || null }),
    },
  );
  const raw = await parseApiResponse<{
    user: RawUserPayload;
    diagnosis: RawDiagnosisPayload;
    subscription: RawSubscriptionPayload;
  }>(res, `Could not ${decision} user`);
  return {
    user: mapUser(raw.user),
    diagnosis: mapDiagnosis(raw.diagnosis),
    subscription: mapSubscription(raw.subscription),
  };
}

export async function approveUserApi(
  token: string,
  userId: string,
  note?: string,
): Promise<AdminUserRecord> {
  return decideUserApi(token, userId, 'approve', note);
}

export async function rejectUserApi(
  token: string,
  userId: string,
  note?: string,
): Promise<AdminUserRecord> {
  return decideUserApi(token, userId, 'reject', note);
}

export async function deleteReviewApi(
  token: string,
  reviewId: string,
): Promise<void> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/admin/reviews/${encodeURIComponent(reviewId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  await parseApiResponse<{ status: string }>(res, 'Could not delete review');
}

async function decidePaymentApi(
  token: string,
  paymentId: string,
  decision: 'approve' | 'reject',
  note?: string,
): Promise<PaymentRequestItem> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/admin/payments/${encodeURIComponent(paymentId)}/${decision}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ note: note || null }),
    },
  );
  return mapPayment(
    await parseApiResponse<RawPaymentPayload>(
      res,
      `Could not ${decision} payment`,
    ),
  );
}

export async function approvePaymentApi(
  token: string,
  paymentId: string,
  note?: string,
): Promise<PaymentRequestItem> {
  return decidePaymentApi(token, paymentId, 'approve', note);
}

export async function rejectPaymentApi(
  token: string,
  paymentId: string,
  note?: string,
): Promise<PaymentRequestItem> {
  return decidePaymentApi(token, paymentId, 'reject', note);
}

export async function requestPasswordResetApi(payload: {
  identifier: string;
  note?: string;
}): Promise<{ status: string; message: string }> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: payload.identifier.trim(),
      note: payload.note?.trim() || null,
    }),
  });
  return parseApiResponse<{ status: string; message: string }>(
    res,
    'Could not send password reset notification',
  );
}

export async function resolvePasswordResetApi(
  token: string,
  resetId: string,
  payload: { newPassword: string; note?: string },
): Promise<PasswordResetItem> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/admin/password-resets/${encodeURIComponent(resetId)}/resolve`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        new_password: payload.newPassword.trim(),
        note: payload.note?.trim() || null,
      }),
    },
  );
  return mapPasswordReset(
    await parseApiResponse<RawPasswordResetPayload>(
      res,
      'Could not set new password',
    ),
  );
}

export async function dismissPasswordResetApi(
  token: string,
  resetId: string,
  note?: string,
): Promise<PasswordResetItem> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/admin/password-resets/${encodeURIComponent(resetId)}/dismiss`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ note: note?.trim() || null }),
    },
  );
  return mapPasswordReset(
    await parseApiResponse<RawPasswordResetPayload>(
      res,
      'Could not dismiss password reset request',
    ),
  );
}

export async function adminSetUserPasswordApi(
  token: string,
  userId: string,
  payload: { newPassword: string; note?: string },
): Promise<AdminUserRecord> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/admin/users/${encodeURIComponent(userId)}/set-password`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        new_password: payload.newPassword.trim(),
        note: payload.note?.trim() || null,
      }),
    },
  );
  const raw = await parseApiResponse<{
    user: RawUserPayload;
    diagnosis: RawDiagnosisPayload;
    subscription: RawSubscriptionPayload;
  }>(res, 'Could not update user password');
  return {
    user: mapUser(raw.user),
    diagnosis: mapDiagnosis(raw.diagnosis),
    subscription: mapSubscription(raw.subscription),
  };
}

export interface PracticeWorkspaceSyncData {
  recordings: SpeechRecordingSummary[];
  words: MispronouncedWordItem[];
  learnedRules: TherapistAdjustmentRule[];
}

export interface TherapistOverviewData {
  patients: PatientProfile[];
  recordings: SpeechRecordingSummary[];
  words: MispronouncedWordItem[];
  learnedRules: TherapistAdjustmentRule[];
}

export async function fetchPracticeWorkspaceApi(
  token: string,
): Promise<PracticeWorkspaceSyncData> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/practice/state`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await parseApiResponse<{
    recordings: SpeechRecordingSummary[];
    words: MispronouncedWordItem[];
    learned_rules: TherapistAdjustmentRule[];
  }>(res, 'Could not load patient practice workspace');
  return {
    recordings: Array.isArray(raw.recordings) ? raw.recordings : [],
    words: Array.isArray(raw.words) ? raw.words : [],
    learnedRules: Array.isArray(raw.learned_rules) ? raw.learned_rules : [],
  };
}

export async function savePracticeScanApi(
  token: string,
  recording: SpeechRecordingSummary,
  newWords: MispronouncedWordItem[],
): Promise<void> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/practice/scans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      recording,
      new_words: newWords,
    }),
  });
  await parseApiResponse<{ status: string }>(
    res,
    'Could not save speech scan',
  );
}

export async function updateWordProgressApi(
  token: string,
  word: MispronouncedWordItem,
): Promise<void> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/practice/words/${encodeURIComponent(word.id)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ word }),
    },
  );
  await parseApiResponse<{ status: string }>(
    res,
    'Could not save word session progress',
  );
}

export async function fetchTherapistOverviewApi(
  token: string,
): Promise<TherapistOverviewData> {
  const res = await fetchWithTimeout(`${ASR_API_BASE}/therapist/overview`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await parseApiResponse<{
    patients: Array<{
      id: string;
      name: string;
      name_bn: string;
      total_sessions: number;
      total_attempts: number;
    }>;
    recordings: SpeechRecordingSummary[];
    words: MispronouncedWordItem[];
    learned_rules: TherapistAdjustmentRule[];
  }>(res, 'Could not load therapist workspace');

  return {
    patients: (raw.patients ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      nameBn: p.name_bn,
      totalSessions: p.total_sessions,
      totalAttempts: p.total_attempts,
    })),
    recordings: Array.isArray(raw.recordings) ? raw.recordings : [],
    words: Array.isArray(raw.words) ? raw.words : [],
    learnedRules: Array.isArray(raw.learned_rules) ? raw.learned_rules : [],
  };
}

export async function saveTherapistAdjustmentApi(
  token: string,
  wordId: string,
  word: MispronouncedWordItem,
  rule: TherapistAdjustmentRule,
): Promise<{
  word: MispronouncedWordItem;
  rule: TherapistAdjustmentRule;
}> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/therapist/words/${encodeURIComponent(wordId)}/adjust`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ word, rule }),
    },
  );
  return parseApiResponse<{
    word: MispronouncedWordItem;
    rule: TherapistAdjustmentRule;
  }>(res, 'Could not save therapist adjustment');
}

export async function deleteTherapistRuleApi(
  token: string,
  ruleId: string,
): Promise<void> {
  const res = await fetchWithTimeout(
    `${ASR_API_BASE}/therapist/rules/${encodeURIComponent(ruleId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  await parseApiResponse<{ status: string }>(
    res,
    'Could not delete learned rule',
  );
}
