import { SEED_REVIEWS } from '@/data/speech-demo-data';
import { loadAppState, saveAppState } from '@/lib/demo-store';
import type {
  AdminOverviewData,
  AdminSessionLog,
  AdminUserRecord,
  ApprovalStatus,
  DiagnosisEntitlement,
  MobileBankingMethod,
  PaymentPackageType,
  PaymentRequestItem,
  RegisterPendingResult,
  ReviewItem,
  ReviewRole,
  SubscriptionState,
  UserAccount,
  UserRole,
} from '@/types/kotha-boli';

export const ASR_API_BASE = (
  import.meta.env.PUBLIC_ASR_API_URL || 'http://localhost:8000'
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

interface RawAdminOverviewPayload {
  summary: {
    total_users: number;
    pending_count: number;
    approved_count: number;
    rejected_count: number;
    pending_payments_count?: number;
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

function normalizePhone(raw: string): string {
  return raw.trim().replace(/[\s\-()]+/g, '');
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

const OFFLINE_SENTINEL = '__OFFLINE_FALLBACK__';
const OFFLINE_ACCOUNTS_KEY = 'kotha-boli-offline-accounts-v2';
const OFFLINE_PAYMENTS_KEY = 'kotha-boli-offline-payments-v1';

interface OfflineAccountEntry {
  password: string;
  user: UserAccount;
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
  sessionLogs: AdminSessionLog[];
}

function makeOfflineSubscription(active: boolean): SubscriptionState {
  if (!active) {
    return {
      status: 'inactive',
      planId: 'pack_60_monthly',
      priceBdt: 299,
      sessionsLimit: 60,
      sessionsUsed: 0,
      sessionsRemaining: 0,
      startedAt: null,
      expiresAt: null,
      txRef: null,
    };
  }
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    status: 'active',
    planId: 'pack_60_monthly',
    priceBdt: 299,
    sessionsLimit: 60,
    sessionsUsed: 4,
    sessionsRemaining: 56,
    startedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    txRef: 'LOCAL-SEED',
  };
}

function getSeedOfflineAccounts(): OfflineAccountEntry[] {
  const now = new Date().toISOString();
  return [
    {
      password: 'user123',
      user: {
        id: 'usr-karim',
        username: 'karim',
        email: 'karim@kothaboli.example',
        phone: '+8801711000001',
        role: 'patient',
        requestedRole: 'patient',
        approvalStatus: 'approved',
        patientId: 'pat-karim',
        name: 'Md. Karim Uddin',
        nameBn: 'মো. করিম উদ্দিন',
        createdAt: now,
        reviewedAt: now,
      },
      diagnosis: { paid: false, feeBdt: 50, paidAt: null, txRef: null },
      subscription: makeOfflineSubscription(false),
      sessionLogs: [],
    },
    {
      password: 'user123',
      user: {
        id: 'usr-halima',
        username: 'halima',
        email: 'halima@kothaboli.example',
        phone: '+8801711000002',
        role: 'patient',
        requestedRole: 'patient',
        approvalStatus: 'approved',
        patientId: 'pat-halima',
        name: 'Halima Begum',
        nameBn: 'হালিমা বেগম',
        createdAt: now,
        reviewedAt: now,
      },
      diagnosis: {
        paid: true,
        feeBdt: 50,
        paidAt: now,
        txRef: 'LOCAL-DIAG',
      },
      subscription: makeOfflineSubscription(true),
      sessionLogs: [],
    },
    {
      password: 'therapist123',
      user: {
        id: 'usr-therapist',
        username: 'therapist',
        email: 'therapist@kothaboli.example',
        phone: '+8801711000003',
        role: 'therapist',
        requestedRole: 'therapist',
        approvalStatus: 'approved',
        patientId: 'pat-karim',
        name: 'Dr. Nusrat Jahan',
        nameBn: 'ডা. নুসরাত জাহান',
        createdAt: now,
        reviewedAt: now,
      },
      diagnosis: { paid: true, feeBdt: 50, paidAt: now, txRef: 'LOCAL-DIAG' },
      subscription: makeOfflineSubscription(true),
      sessionLogs: [],
    },
    {
      password: 'admin123',
      user: {
        id: 'usr-admin',
        username: 'admin',
        email: 'admin@navojatralabs.com',
        phone: '+8801700000000',
        role: 'admin',
        requestedRole: 'patient',
        approvalStatus: 'approved',
        patientId: 'pat-admin',
        name: 'System Admin',
        nameBn: 'সিস্টেম অ্যাডমিন',
        createdAt: now,
        reviewedAt: now,
      },
      diagnosis: { paid: true, feeBdt: 50, paidAt: now, txRef: 'ADMIN' },
      subscription: makeOfflineSubscription(true),
      sessionLogs: [],
    },
  ];
}

function loadOfflineAccounts(): OfflineAccountEntry[] {
  if (typeof window === 'undefined') return getSeedOfflineAccounts();
  try {
    const raw = window.localStorage.getItem(OFFLINE_ACCOUNTS_KEY);
    if (!raw) {
      const seed = getSeedOfflineAccounts();
      window.localStorage.setItem(OFFLINE_ACCOUNTS_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as OfflineAccountEntry[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : getSeedOfflineAccounts();
  } catch {
    return getSeedOfflineAccounts();
  }
}

function saveOfflineAccounts(accounts: OfflineAccountEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota errors
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 5000,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function parseApiResponse<T>(
  res: Response,
  fallbackError: string,
): Promise<T> {
  if (res.status === 404) {
    throw new Error(OFFLINE_SENTINEL);
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail || fallbackError);
  }
  return (await res.json()) as T;
}

function isNetworkOrMissingRoute(err: unknown): boolean {
  return (
    err instanceof Error &&
    new RegExp(`${OFFLINE_SENTINEL}|Failed to fetch|abort|NetworkError`, 'i').test(
      err.message,
    )
  );
}

function loadOfflinePayments(): PaymentRequestItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_PAYMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PaymentRequestItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflinePayments(payments: PaymentRequestItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_PAYMENTS_KEY, JSON.stringify(payments));
  } catch {
    // Ignore quota errors
  }
}

function enrichEntitlements(
  entry: OfflineAccountEntry,
  payments: PaymentRequestItem[],
): { diagnosis: DiagnosisEntitlement; subscription: SubscriptionState } {
  const latestDiag =
    payments.find(
      (p) => p.userId === entry.user.id && p.packageType === 'diagnosis',
    ) ?? null;
  const latestSub =
    payments.find(
      (p) => p.userId === entry.user.id && p.packageType === 'subscription',
    ) ?? null;
  return {
    diagnosis: { ...entry.diagnosis, latestPayment: latestDiag },
    subscription: { ...entry.subscription, latestPayment: latestSub },
  };
}

function getOfflineAuthByToken(token: string): AuthApiResponse | null {
  const uname = token.replace(/^offline-/, '');
  const accounts = loadOfflineAccounts();
  const matched = accounts.find((a) => a.user.username === uname);
  if (!matched || matched.user.approvalStatus !== 'approved') return null;
  const payments = loadOfflinePayments();
  const { diagnosis, subscription } = enrichEntitlements(matched, payments);
  return {
    token: `offline-${matched.user.username}`,
    user: matched.user,
    diagnosis,
    subscription,
  };
}

export async function loginWithPassword(
  identifier: string,
  password: string,
): Promise<AuthApiResponse> {
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    return mapAuth(
      await parseApiResponse<RawAuthPayload>(res, 'Invalid credentials'),
    );
  } catch (err) {
    if (!isNetworkOrMissingRoute(err)) throw err;
    const cleanLower = identifier.trim().toLowerCase();
    const cleanPhone = normalizePhone(identifier);
    const accounts = loadOfflineAccounts();
    const matched = accounts.find(
      (a) =>
        a.user.username === cleanLower ||
        (a.user.email ?? '').toLowerCase() === cleanLower ||
        normalizePhone(a.user.phone ?? '') === cleanPhone,
    );
    if (!matched || matched.password !== password) {
      throw new Error('Invalid credentials');
    }
    if (matched.user.approvalStatus === 'pending') {
      throw new Error('Your account is pending admin approval.');
    }
    if (matched.user.approvalStatus === 'rejected') {
      const suffix = matched.user.approvalNote
        ? `: ${matched.user.approvalNote}`
        : '.';
      throw new Error(`Your registration was rejected${suffix}`);
    }
    const { diagnosis, subscription } = enrichEntitlements(
      matched,
      loadOfflinePayments(),
    );
    return {
      token: `offline-${matched.user.username}`,
      user: matched.user,
      diagnosis,
      subscription,
    };
  }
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
  try {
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
  } catch (err) {
    if (!isNetworkOrMissingRoute(err)) throw err;
    if (requestedRole !== 'patient' && requestedRole !== 'therapist') {
      throw new Error("Account type must be either 'patient' or 'therapist'.");
    }
    const cleanUser = payload.username.trim().toLowerCase();
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(payload.phone);
    if (!cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address');
    }
    if (cleanPhone.length < 7) {
      throw new Error('Please enter a valid phone number');
    }
    const accounts = loadOfflineAccounts();
    if (accounts.some((a) => a.user.username === cleanUser)) {
      throw new Error('Username is already taken');
    }
    if (
      accounts.some((a) => (a.user.email ?? '').toLowerCase() === cleanEmail)
    ) {
      throw new Error('Email is already registered');
    }
    if (
      accounts.some(
        (a) => normalizePhone(a.user.phone ?? '') === cleanPhone,
      )
    ) {
      throw new Error('Phone number is already registered');
    }
    const now = new Date().toISOString();
    const newUser: UserAccount = {
      id: `usr-${Date.now().toString(36)}`,
      username: cleanUser,
      email: cleanEmail,
      phone: cleanPhone,
      role: requestedRole,
      requestedRole,
      approvalStatus: 'pending',
      patientId: requestedRole === 'patient' ? `pat-${cleanUser}` : 'pat-karim',
      name: payload.name.trim(),
      nameBn: payload.name.trim(),
      createdAt: now,
      reviewedAt: null,
    };
    const nextAccounts: OfflineAccountEntry[] = [
      {
        password: payload.password,
        user: newUser,
        diagnosis: { paid: false, feeBdt: 50, paidAt: null, txRef: null },
        subscription: makeOfflineSubscription(false),
        sessionLogs: [],
      },
      ...accounts,
    ];
    saveOfflineAccounts(nextAccounts);
    return {
      status: 'pending',
      message: 'Registration submitted. Waiting for admin approval.',
      user: newUser,
    };
  }
}

export async function fetchCurrentSession(
  token: string,
): Promise<AuthApiResponse | null> {
  if (token.startsWith('offline-')) {
    return getOfflineAuthByToken(token);
  }
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    return mapAuth((await res.json()) as RawAuthPayload);
  } catch {
    return null;
  }
}

function updateOfflineAccount(
  usernameOrToken: string,
  updater: (entry: OfflineAccountEntry) => OfflineAccountEntry,
): void {
  const uname = usernameOrToken.replace(/^offline-/, '');
  const accounts = loadOfflineAccounts();
  const updated = accounts.map((a) =>
    a.user.username === uname ? updater(a) : a,
  );
  saveOfflineAccounts(updated);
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

  if (!token.startsWith('offline-')) {
    try {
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
          'Backend billing verification endpoint is outdated. Please rebuild and restart the backend container.',
        );
      }
      return {
        payment: mapPayment(raw.payment),
        diagnosis: mapDiagnosis(raw.diagnosis),
        subscription: mapSubscription(raw.subscription),
      };
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }

  const uname = token.replace(/^offline-/, '');
  const accounts = loadOfflineAccounts();
  const entry = accounts.find((a) => a.user.username === uname);
  if (!entry) throw new Error('Account not found');

  const existingPayments = loadOfflinePayments();
  const pendingExisting = existingPayments.find(
    (p) =>
      p.userId === entry.user.id &&
      p.packageType === packageType &&
      p.status === 'pending',
  );
  if (pendingExisting) {
    throw new Error(
      `Payment TrxID ${pendingExisting.txId} is already waiting for admin verification.`,
    );
  }

  const newPayment: PaymentRequestItem = {
    id: `pay-${Date.now().toString(36)}`,
    userId: entry.user.id,
    username: entry.user.username,
    userName: entry.user.name,
    phone: entry.user.phone ?? null,
    email: entry.user.email ?? null,
    packageType,
    amountBdt: packageType === 'diagnosis' ? 50 : 299,
    paymentMethod: payload.paymentMethod,
    merchantNumber: MOBILE_BANKING_NUMBER,
    senderNumber:
      normalizePhone(payload.senderNumber ?? '') || entry.user.phone || null,
    txId: cleanTxId,
    status: 'pending',
    adminNote: null,
    createdAt: new Date().toISOString(),
    reviewedAt: null,
  };
  const nextPayments = [newPayment, ...existingPayments];
  saveOfflinePayments(nextPayments);
  const { diagnosis, subscription } = enrichEntitlements(entry, nextPayments);
  return { payment: newPayment, diagnosis, subscription };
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
  currentSub: SubscriptionState,
  consumedKeys: string[],
  sessionKey: string,
  wordText: string,
): Promise<{ subscription: SubscriptionState; alreadyConsumed: boolean }> {
  if (!token.startsWith('offline-')) {
    try {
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
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }

  if (consumedKeys.includes(sessionKey)) {
    return { subscription: currentSub, alreadyConsumed: true };
  }
  const nextUsed = Math.min(currentSub.sessionsLimit, currentSub.sessionsUsed + 1);
  const nextSub: SubscriptionState = {
    ...currentSub,
    sessionsUsed: nextUsed,
    sessionsRemaining: Math.max(0, currentSub.sessionsLimit - nextUsed),
  };
  updateOfflineAccount(token, (a) => ({
    ...a,
    subscription: nextSub,
    sessionLogs: [
      {
        id: `cons-${Date.now().toString(36)}`,
        userId: a.user.id,
        username: a.user.username,
        name: a.user.name,
        phone: a.user.phone,
        email: a.user.email,
        wordText,
        sessionKey,
        createdAt: new Date().toISOString(),
      },
      ...a.sessionLogs,
    ],
  }));
  return { subscription: nextSub, alreadyConsumed: false };
}

export async function fetchReviewsApi(): Promise<ReviewItem[] | null> {
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/reviews`, { method: 'GET' }, 3500);
    if (!res.ok) return null;
    const rows = (await res.json()) as RawReviewPayload[];
    return rows.map(mapReview);
  } catch {
    return null;
  }
}

export async function submitReviewApi(
  token: string,
  author: { name: string; nameBn: string },
  payload: { rating: number; commentEn: string; commentBn?: string; role: ReviewRole },
): Promise<ReviewItem> {
  if (!token.startsWith('offline-')) {
    try {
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
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  return {
    id: `rev-${Date.now().toString(36)}`,
    author: author.name,
    authorBn: author.nameBn,
    role: payload.role,
    rating: payload.rating,
    commentEn: payload.commentEn.trim(),
    commentBn: (payload.commentBn || payload.commentEn).trim(),
    createdAt: new Date().toISOString(),
  };
}

function buildOfflineAdminOverview(): AdminOverviewData {
  const accounts = loadOfflineAccounts();
  const payments = loadOfflinePayments();
  const appState = loadAppState();
  const reviews = appState.reviews.length > 0 ? appState.reviews : SEED_REVIEWS;

  const users: AdminUserRecord[] = accounts.map((a) => {
    const { diagnosis, subscription } = enrichEntitlements(a, payments);
    return {
      user: a.user,
      diagnosis,
      subscription,
    };
  });

  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  let diagnosisPaidCount = 0;
  let activeSubscriptionsCount = 0;
  let totalSessionsUsed = 0;

  for (const rec of users) {
    if (rec.user.approvalStatus === 'pending') pendingCount += 1;
    else if (rec.user.approvalStatus === 'rejected') rejectedCount += 1;
    else approvedCount += 1;

    if (rec.user.role === 'patient') {
      if (rec.diagnosis.paid) diagnosisPaidCount += 1;
      if (rec.subscription.status === 'active') activeSubscriptionsCount += 1;
      totalSessionsUsed += rec.subscription.sessionsUsed;
    }
  }

  const pendingPaymentsCount = payments.filter(
    (p) => p.status === 'pending',
  ).length;
  const sessionLogs = accounts.flatMap((a) => a.sessionLogs);

  return {
    summary: {
      totalUsers: users.length,
      pendingCount,
      approvedCount,
      rejectedCount,
      pendingPaymentsCount,
      diagnosisPaidCount,
      diagnosisRevenueBdt: diagnosisPaidCount * 50,
      activeSubscriptionsCount,
      subscriptionRevenueBdt: activeSubscriptionsCount * 299,
      totalSessionsUsed,
      totalReviews: reviews.length,
    },
    users,
    paymentRequests: payments,
    sessionLogs,
    reviews,
  };
}

export async function fetchAdminOverviewApi(
  token: string,
): Promise<AdminOverviewData> {
  if (!token.startsWith('offline-')) {
    try {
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
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  return buildOfflineAdminOverview();
}

export async function approveUserApi(
  token: string,
  userId: string,
  note?: string,
): Promise<AdminUserRecord> {
  if (!token.startsWith('offline-')) {
    try {
      const res = await fetchWithTimeout(
        `${ASR_API_BASE}/admin/users/${encodeURIComponent(userId)}/approve`,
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
      }>(res, 'Could not approve user');
      return {
        user: mapUser(raw.user),
        diagnosis: mapDiagnosis(raw.diagnosis),
        subscription: mapSubscription(raw.subscription),
      };
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  const now = new Date().toISOString();
  const accounts = loadOfflineAccounts();
  let targetRecord: AdminUserRecord | null = null;
  const updated = accounts.map((a) => {
    if (a.user.id !== userId) return a;
    const nextUser: UserAccount = {
      ...a.user,
      approvalStatus: 'approved',
      role: a.user.role === 'admin' ? 'admin' : a.user.requestedRole ?? 'patient',
      approvalNote: note?.trim() || null,
      reviewedAt: now,
    };
    targetRecord = {
      user: nextUser,
      diagnosis: a.diagnosis,
      subscription: a.subscription,
    };
    return { ...a, user: nextUser };
  });
  saveOfflineAccounts(updated);
  if (!targetRecord) throw new Error('Account not found');
  return targetRecord;
}

export async function rejectUserApi(
  token: string,
  userId: string,
  note?: string,
): Promise<AdminUserRecord> {
  if (!token.startsWith('offline-')) {
    try {
      const res = await fetchWithTimeout(
        `${ASR_API_BASE}/admin/users/${encodeURIComponent(userId)}/reject`,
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
      }>(res, 'Could not reject user');
      return {
        user: mapUser(raw.user),
        diagnosis: mapDiagnosis(raw.diagnosis),
        subscription: mapSubscription(raw.subscription),
      };
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  const now = new Date().toISOString();
  const accounts = loadOfflineAccounts();
  let targetRecord: AdminUserRecord | null = null;
  const updated = accounts.map((a) => {
    if (a.user.id !== userId) return a;
    const nextUser: UserAccount = {
      ...a.user,
      approvalStatus: 'rejected',
      approvalNote: note?.trim() || null,
      reviewedAt: now,
    };
    targetRecord = {
      user: nextUser,
      diagnosis: a.diagnosis,
      subscription: a.subscription,
    };
    return { ...a, user: nextUser };
  });
  saveOfflineAccounts(updated);
  if (!targetRecord) throw new Error('Account not found');
  return targetRecord;
}

export async function deleteReviewApi(
  token: string,
  reviewId: string,
): Promise<void> {
  if (!token.startsWith('offline-')) {
    try {
      const res = await fetchWithTimeout(
        `${ASR_API_BASE}/admin/reviews/${encodeURIComponent(reviewId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      await parseApiResponse<{ status: string }>(res, 'Could not delete review');
      return;
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  const current = loadAppState();
  saveAppState({
    ...current,
    reviews: current.reviews.filter((r) => r.id !== reviewId),
  });
}

async function decidePaymentApi(
  token: string,
  paymentId: string,
  decision: 'approve' | 'reject',
  note?: string,
): Promise<PaymentRequestItem> {
  if (!token.startsWith('offline-')) {
    try {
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
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }

  const now = new Date().toISOString();
  const payments = loadOfflinePayments();
  let updatedPayment: PaymentRequestItem | null = null;
  const nextPayments = payments.map((p) => {
    if (p.id !== paymentId) return p;
    updatedPayment = {
      ...p,
      status: decision === 'approve' ? 'approved' : 'rejected',
      adminNote:
        note?.trim() ||
        (decision === 'reject'
          ? 'Transaction ID did not match mobile banking statement.'
          : null),
      reviewedAt: now,
    };
    return updatedPayment;
  });
  if (!updatedPayment) throw new Error('Payment request not found');
  saveOfflinePayments(nextPayments);

  const finalized: PaymentRequestItem = updatedPayment;
  if (decision === 'approve') {
    const accounts = loadOfflineAccounts();
    const expires = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const nextAccounts = accounts.map((a) => {
      if (a.user.id !== finalized.userId) return a;
      if (finalized.packageType === 'diagnosis') {
        return {
          ...a,
          diagnosis: {
            paid: true,
            feeBdt: 50,
            paidAt: now,
            txRef: `${finalized.paymentMethod.toUpperCase()}:${finalized.txId}`,
          },
        };
      }
      return {
        ...a,
        subscription: {
          status: 'active' as const,
          planId: 'pack_60_monthly' as const,
          priceBdt: 299,
          sessionsLimit: 60,
          sessionsUsed: 0,
          sessionsRemaining: 60,
          startedAt: now,
          expiresAt: expires,
          txRef: `${finalized.paymentMethod.toUpperCase()}:${finalized.txId}`,
        },
      };
    });
    saveOfflineAccounts(nextAccounts);
  }
  return finalized;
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
