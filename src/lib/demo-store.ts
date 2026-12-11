import { INITIAL_APP_STATE } from '@/data/speech-demo-data';
import type { KothaBoliAppState } from '@/types/kotha-boli';

const STORAGE_KEY = 'kotha-boli-app-state-v6';

export function loadAppState(): KothaBoliAppState {
  if (typeof window === 'undefined') return INITIAL_APP_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as KothaBoliAppState;
    if (
      parsed.version !== INITIAL_APP_STATE.version ||
      !Array.isArray(parsed.patients) ||
      !Array.isArray(parsed.words)
    ) {
      return INITIAL_APP_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: KothaBoliAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
  return INITIAL_APP_STATE;
}
