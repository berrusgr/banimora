import type { TourPersistedState, TourStatus } from './types';

export const CURRENT_TOUR_VERSION = '1.0.0';

const DEMO_STORAGE_KEY = 'banimora:onboarding:tour:demo';
const userStorageKey = (userId: string) => `banimora:onboarding:tour:user:${userId}`;

function createDefaultState(): TourPersistedState {
  return {
    status: 'not_started',
    currentStep: 0,
    tourVersion: CURRENT_TOUR_VERSION,
    updatedAt: new Date().toISOString(),
  };
}

function readRawKey(key: string): TourPersistedState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TourPersistedState>;
    const validStatuses: TourStatus[] = [
      'not_started',
      'in_progress',
      'dismissed',
      'skipped',
      'completed',
    ];
    if (!parsed || !parsed.status || !validStatuses.includes(parsed.status)) {
      return null;
    }
    return {
      status: parsed.status,
      currentStep: typeof parsed.currentStep === 'number' && parsed.currentStep >= 0 ? parsed.currentStep : 0,
      tourVersion: typeof parsed.tourVersion === 'string' ? parsed.tourVersion : CURRENT_TOUR_VERSION,
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : undefined,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeRawKey(key: string, state: TourPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors safely
  }
}

export interface TourStorageScope {
  isDemoMode: boolean;
  userId?: string | null;
}

function resolveKey(scope: TourStorageScope): string {
  if (scope.isDemoMode || !scope.userId) {
    return DEMO_STORAGE_KEY;
  }
  return userStorageKey(scope.userId);
}

export function loadTourState(scope: TourStorageScope): TourPersistedState {
  const key = resolveKey(scope);
  const existing = readRawKey(key);
  if (existing) return existing;

  // If a signed-in user has no state yet, migrate completed/skipped/in-progress Demo state
  if (!scope.isDemoMode && scope.userId) {
    const demoState = readRawKey(DEMO_STORAGE_KEY);
    if (demoState && demoState.status !== 'not_started') {
      const migrated: TourPersistedState = {
        ...demoState,
        updatedAt: new Date().toISOString(),
      };
      writeRawKey(key, migrated);
      return migrated;
    }
  }

  return createDefaultState();
}

export function saveTourState(
  scope: TourStorageScope,
  patch: Partial<TourPersistedState>
): TourPersistedState {
  const prev = loadTourState(scope);
  const next: TourPersistedState = {
    ...prev,
    ...patch,
    tourVersion: CURRENT_TOUR_VERSION,
    updatedAt: new Date().toISOString(),
  };
  if (patch.status === 'completed' && !next.completedAt) {
    next.completedAt = next.updatedAt;
  }
  writeRawKey(resolveKey(scope), next);
  return next;
}
