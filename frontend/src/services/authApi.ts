import type { TokenResponse } from '@/types/auth';
import { buildApiUrl } from './apiConfig';
import { ApiError, readErrorMessage } from './http';

/** Public auth endpoints (no Bearer token needed). */
const post = async <T>(path: string, body: unknown): Promise<T> => {
  let res: Response;
  try {
    res = await fetch(buildApiUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.');
  }

  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
};

/** POST /api/auth/register */
export const registerRequest = (name: string, email: string, password: string) =>
  post<TokenResponse>('/api/auth/register', { name, email, password });

/** POST /api/auth/login */
export const loginRequest = (email: string, password: string) =>
  post<TokenResponse>('/api/auth/login', { email, password });

/** POST /api/auth/google (Firebase ID token) */
export const googleRequest = (idToken: string) =>
  post<TokenResponse>('/api/auth/google', { idToken });

/** POST /api/auth/refresh: rotates the refresh token. */
export const refreshRequest = (refreshToken: string) =>
  post<TokenResponse>('/api/auth/refresh', { refreshToken });

/** POST /api/auth/logout: revokes one refresh token. */
export const logoutRequest = (refreshToken: string) =>
  post<void>('/api/auth/logout', { refreshToken });