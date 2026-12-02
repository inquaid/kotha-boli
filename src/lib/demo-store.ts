import { INITIAL_DEMO_STATE } from '@/data/mock-patients';
import type { ClassCohort, DemoState } from '@/types/kotha-boli';

const STORAGE_KEY = 'kotha-boli-demo-state-v1';

export function loadDemoState(): DemoState {
  if (typeof window === 'undefined') return INITIAL_DEMO_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_STATE;
    const parsed = JSON.parse(raw) as DemoState;
    if (parsed.version !== INITIAL_DEMO_STATE.version || !Array.isArray(parsed.cohorts)) {
      return INITIAL_DEMO_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

export function saveDemoState(state: DemoState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted preview sessions
  }
}

export function resetDemoState(): DemoState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access restrictions
    }
  }
  return INITIAL_DEMO_STATE;
}

export function generateUniqueCohortCode(existing: ClassCohort[]): string {
  const taken = new Set(existing.map((c) => c.code));
  for (let i = 0; i < 25; i++) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    if (!taken.has(candidate)) return candidate;
  }
  return '904215';
}
