import type {
  DiagnosisEntitlement,
  ReviewItem,
  ReviewRole,
  SubscriptionState,
  UserAccount,
} from '@/types/kotha-boli';

export const ASR_API_BASE = (
  import.meta.env.PUBLIC_ASR_API_URL || 'http://localhost:8000'
).replace(/\/$/, '');

export interface AuthApiResponse {
  token: string;
  user: UserAccount;
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
}

interface RawUserPayload {
  id: string;
  username: string;
  role: 'patient' | 'therapist';
  patient_id: string;
  name: string;
  name_bn: string;
}

interface RawDiagnosisPayload {
  paid: boolean;
  fee_bdt: number;
  paid_at?: string | null;
  tx_ref?: string | null;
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
}

interface RawAuthPayload {
  token: string;
  user: RawUserPayload;
  diagnosis: RawDiagnosisPayload;
  subscription: RawSubscriptionPayload;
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

function mapDiagnosis(raw: RawDiagnosisPayload): DiagnosisEntitlement {
  return {
    paid: raw.paid,
    feeBdt: raw.fee_bdt,
    paidAt: raw.paid_at ?? null,
    txRef: raw.tx_ref ?? null,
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
  };
}

function mapAuth(raw: RawAuthPayload): AuthApiResponse {
  return {
    token: raw.token,
    user: {
      id: raw.user.id,
      username: raw.user.username,
      role: raw.user.role,
      patientId: raw.user.patient_id,
      name: raw.user.name,
      nameBn: raw.user.name_bn,
    },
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

const OFFLINE_DEMO_ACCOUNTS: Record<
  string,
  {
    password: string;
    user: UserAccount;
    diagnosisPaid: boolean;
    subActive: boolean;
  }
> = {
  karim: {
    password: 'user123',
    user: {
      id: 'usr-karim',
      username: 'karim',
      role: 'patient',
      patientId: 'pat-karim',
      name: 'Md. Karim Uddin',
      nameBn: 'মো. করিম উদ্দিন',
    },
    diagnosisPaid: false,
    subActive: false,
  },
  halima: {
    password: 'user123',
    user: {
      id: 'usr-halima',
      username: 'halima',
      role: 'patient',
      patientId: 'pat-halima',
      name: 'Halima Begum',
      nameBn: 'হালিমা বেগম',
    },
    diagnosisPaid: true,
    subActive: true,
  },
  therapist: {
    password: 'therapist123',
    user: {
      id: 'usr-therapist',
      username: 'therapist',
      role: 'therapist',
      patientId: 'pat-karim',
      name: 'Dr. Nusrat Jahan',
      nameBn: 'ডা. নুসরাত জাহান',
    },
    diagnosisPaid: true,
    subActive: true,
  },
};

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

export async function loginWithPassword(
  username: string,
  password: string,
): Promise<AuthApiResponse> {
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    return mapAuth(
      await parseApiResponse<RawAuthPayload>(res, 'Invalid username or password'),
    );
  } catch (err) {
    if (!isNetworkOrMissingRoute(err)) throw err;
    const clean = username.trim().toLowerCase();
    const matched = OFFLINE_DEMO_ACCOUNTS[clean];
    if (!matched || matched.password !== password) {
      throw new Error('Invalid username or password');
    }
    return {
      token: `offline-${matched.user.username}`,
      user: matched.user,
      diagnosis: {
        paid: matched.diagnosisPaid,
        feeBdt: 50,
        paidAt: matched.diagnosisPaid ? new Date().toISOString() : null,
        txRef: matched.diagnosisPaid ? 'LOCAL-DIAG' : null,
      },
      subscription: makeOfflineSubscription(matched.subActive),
    };
  }
}

export async function registerWithPassword(payload: {
  name: string;
  username: string;
  password: string;
}): Promise<AuthApiResponse> {
  try {
    const res = await fetchWithTimeout(`${ASR_API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return mapAuth(
      await parseApiResponse<RawAuthPayload>(res, 'Could not create account'),
    );
  } catch (err) {
    if (!isNetworkOrMissingRoute(err)) throw err;
    const clean = payload.username.trim().toLowerCase();
    if (OFFLINE_DEMO_ACCOUNTS[clean]) {
      throw new Error('Username is already taken');
    }
    return {
      token: `offline-${clean}`,
      user: {
        id: `usr-${clean}`,
        username: clean,
        role: 'patient',
        patientId: `pat-${clean}`,
        name: payload.name.trim(),
        nameBn: payload.name.trim(),
      },
      diagnosis: { paid: false, feeBdt: 50, paidAt: null, txRef: null },
      subscription: makeOfflineSubscription(false),
    };
  }
}

export async function fetchCurrentSession(
  token: string,
): Promise<AuthApiResponse | null> {
  if (token.startsWith('offline-')) return null;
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

export async function unlockDiagnosisApi(
  token: string,
  payload: { txRef?: string; paymentMethod: string },
): Promise<DiagnosisEntitlement> {
  if (!token.startsWith('offline-')) {
    try {
      const res = await fetchWithTimeout(`${ASR_API_BASE}/billing/diagnosis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tx_ref: payload.txRef,
          payment_method: payload.paymentMethod,
        }),
      });
      return mapDiagnosis(
        await parseApiResponse<RawDiagnosisPayload>(res, 'Diagnosis checkout failed'),
      );
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  const ref = payload.txRef?.trim() || `DIAG-${Date.now().toString(36).toUpperCase()}`;
  return {
    paid: true,
    feeBdt: 50,
    paidAt: new Date().toISOString(),
    txRef: `${payload.paymentMethod.toUpperCase()}:${ref}`,
  };
}

export async function subscribePracticeApi(
  token: string,
  payload: { txRef?: string; paymentMethod: string },
): Promise<SubscriptionState> {
  if (!token.startsWith('offline-')) {
    try {
      const res = await fetchWithTimeout(`${ASR_API_BASE}/billing/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tx_ref: payload.txRef,
          payment_method: payload.paymentMethod,
        }),
      });
      return mapSubscription(
        await parseApiResponse<RawSubscriptionPayload>(
          res,
          'Subscription activation failed',
        ),
      );
    } catch (err) {
      if (!isNetworkOrMissingRoute(err)) throw err;
    }
  }
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const ref = payload.txRef?.trim() || `SUB-${Date.now().toString(36).toUpperCase()}`;
  return {
    status: 'active',
    planId: 'pack_60_monthly',
    priceBdt: 299,
    sessionsLimit: 60,
    sessionsUsed: 0,
    sessionsRemaining: 60,
    startedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    txRef: `${payload.paymentMethod.toUpperCase()}:${ref}`,
  };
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
      const res = await fetchWithTimeout(`${ASR_API_BASE}/therapy/session/consume`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          session_key: sessionKey,
          word_text: wordText,
        }),
      });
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
  return {
    subscription: {
      ...currentSub,
      sessionsUsed: nextUsed,
      sessionsRemaining: Math.max(0, currentSub.sessionsLimit - nextUsed),
    },
    alreadyConsumed: false,
  };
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
