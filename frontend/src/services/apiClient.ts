import { buildApiUrl } from './apiConfig';
import { getSession, refreshSession } from './session';

/** Renew the access token this long before it actually expires. */
const EXPIRY_SKEW_MS = 30_000;

const withAuth = (init: RequestInit, token: string | null): RequestInit => {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return { ...init, headers };
};

/**
 * fetch() for protected endpoints.
 * - adds "Authorization: Bearer <access token>"
 * - renews the token shortly before it expires
 * - if the backend still rejects it (it answers 401, or 403 for an expired JWT),
 *   refreshes once and retries the request
 */
export const apiFetch = async (path: string, init: RequestInit = {}): Promise<Response> => {
  let session = getSession();

  if (session && session.expiresAt - Date.now() < EXPIRY_SKEW_MS) {
    try {
      session = await refreshSession(session.accessToken);
    } catch {
      // offline or server down: try with the token we have
    }
  }

  const res = await fetch(buildApiUrl(path), withAuth(init, session?.accessToken ?? null));
  if ((res.status !== 401 && res.status !== 403) || !session) return res;

  let renewed;
  try {
    renewed = await refreshSession(session.accessToken);
  } catch {
    return res;
  }
  // null = refresh token rejected; the auth store has already signed the user out.
  if (!renewed) return res;

  return fetch(buildApiUrl(path), withAuth(init, renewed.accessToken));
};