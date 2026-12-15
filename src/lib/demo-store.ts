import {
  DEFAULT_DIAGNOSIS_ENTITLEMENT,
  DEFAULT_SUBSCRIPTION_STATE,
  INITIAL_APP_STATE,
  SEED_REVIEWS,
} from '@/data/speech-demo-data';
import type {
  AuthSession,
  DiagnosisEntitlement,
  KothaBoliAppState,
  PatientProfile,
  SubscriptionState,
  UserAccount,
} from '@/types/kotha-boli';

const STORAGE_KEY = 'kotha-boli-app-state-v8';
export const APP_STATE_EVENT = 'kotha-boli:state-change';

function emitStateChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(APP_STATE_EVENT));
}

export function loadAppState(): KothaBoliAppState {
  if (typeof window === 'undefined') return INITIAL_APP_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<KothaBoliAppState>;
    if (
      parsed.version !== INITIAL_APP_STATE.version ||
      !Array.isArray(parsed.patients) ||
      !Array.isArray(parsed.words)
    ) {
      return INITIAL_APP_STATE;
    }
    return {
      ...INITIAL_APP_STATE,
      ...parsed,
      auth: parsed.auth ?? INITIAL_APP_STATE.auth,
      diagnosis: parsed.diagnosis ?? DEFAULT_DIAGNOSIS_ENTITLEMENT,
      subscription: parsed.subscription ?? DEFAULT_SUBSCRIPTION_STATE,
      consumedSessionKeys: Array.isArray(parsed.consumedSessionKeys)
        ? parsed.consumedSessionKeys
        : [],
      reviews:
        Array.isArray(parsed.reviews) && parsed.reviews.length > 0
          ? parsed.reviews
          : SEED_REVIEWS,
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: KothaBoliAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    emitStateChange();
  } catch {
    // Ignore storage quota restrictions in preview sessions
  }
}

export function resetAppState(): KothaBoliAppState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
  emitStateChange();
  return INITIAL_APP_STATE;
}

function ensurePatientProfile(
  patients: PatientProfile[],
  user: UserAccount,
): PatientProfile[] {
  if (patients.some((p) => p.id === user.patientId)) {
    return patients;
  }
  return [
    ...patients,
    {
      id: user.patientId,
      name: user.name,
      nameBn: user.nameBn,
      totalSessions: 0,
      totalAttempts: 0,
    },
  ];
}

export function applyAuthenticatedSession(
  state: KothaBoliAppState,
  payload: {
    token: string;
    user: UserAccount;
    diagnosis: DiagnosisEntitlement;
    subscription: SubscriptionState;
  },
): KothaBoliAppState {
  const patients = ensurePatientProfile(state.patients, payload.user);
  const auth: AuthSession = {
    token: payload.token,
    user: payload.user,
  };
  return {
    ...state,
    activePatientId:
      payload.user.role === 'patient'
        ? payload.user.patientId
        : state.activePatientId,
    patients,
    auth,
    diagnosis: payload.diagnosis,
    subscription: payload.subscription,
  };
}

export function clearAuthenticatedSession(
  state: KothaBoliAppState,
): KothaBoliAppState {
  return {
    ...state,
    auth: { token: null, user: null },
    diagnosis: DEFAULT_DIAGNOSIS_ENTITLEMENT,
    subscription: DEFAULT_SUBSCRIPTION_STATE,
    consumedSessionKeys: [],
  };
}
