import type { Session, TokenResponse } from '@/types/auth';
import { refreshRequest } from './authApi';
import { ApiError } from './http';

const STORAGE_KEY = 'dev-assistant.session';
const LOCK_NAME = 'dev-assistant.refresh';

type Listener = (session: Session | null) => void;
const listeners = new Set<Listener>();
const emit = (session: Session | null) => listeners.forEach((l) => l(session));

/** Called whenever the session is created, renewed or removed (also from other tabs). */
export const subscribeSession = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getSession = (): Session | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Session> | null;
    if (
      p &&
      typeof p.accessToken === 'string' &&
      typeof p.refreshToken === 'string' &&
      typeof p.expiresAt === 'number' &&
      p.user &&
      typeof p.user.id === 'string'
    ) {
      return p as Session;
    }
  } catch {
    // corrupt or unavailable storage: treat as signed out
  }
  return null;
};

export const sessionFromTokens = (t: TokenResponse): Session => ({
  accessToken: t.accessToken,
  refreshToken: t.refreshToken,
  expiresAt: Date.now() + t.expiresIn * 1000,
  user: t.user,
});

export const setSession = (session: Session): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // storage full / blocked
  }
  emit(session);
};

export const clearSession = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  emit(null);
};

// Keep every open tab in sync (login, silent refresh, logout).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) emit(getSession());
  });
}

const withLock = <T>(fn: () => Promise<T>): Promise<T> =>
  typeof navigator !== 'undefined' && navigator.locks
    ? (navigator.locks.request(LOCK_NAME, fn) as Promise<T>)
    : fn();

const doRefresh = async (rejectedAccessToken?: string): Promise<Session | null> => {
  const current = getSession();
  if (!current) return null;

  // Another tab may have renewed the session while we waited for the lock.
  if (current.accessToken !== rejectedAccessToken && current.expiresAt - Date.now() > 10_000) {
    return current;
  }

  try {
    const next = sessionFromTokens(await refreshRequest(current.refreshToken));
    setSession(next);
    return next;
  } catch (err) {
    // The server rejected the refresh token: the session is over.
    if (err instanceof ApiError && err.status !== null && err.status < 500) {
      clearSession();
      return null;
    }
    // Network / server trouble: keep the session and let the caller decide.
    throw err;
  }
};

let inflight: Promise<Session | null> | null = null;

/**
 * Exchanges the refresh token for a new token pair.
 *
 * The backend rotates refresh tokens and treats reuse as theft (it revokes the
 * whole family), so concurrent refreshes must never send the same token twice.
 * This is single-flight inside a tab and lock-guarded across tabs.
 *
 * Resolves to null if the session is no longer valid. Rejects on network errors.
 */
export const refreshSession = (rejectedAccessToken?: string): Promise<Session | null> => {
  if (!inflight) {
    inflight = withLock(() => doRefresh(rejectedAccessToken)).finally(() => {
      inflight = null;
    });
  }
  return inflight;
};