import type { AuthUser, TokenResponse } from '@/types/auth';
import { apiFetch } from './apiClient';
import { ApiError, readErrorMessage } from './http';

/** Profile endpoints. All of them need a signed-in user, so they go through apiFetch. */
const call = async <T>(path: string, method: string, body?: unknown): Promise<T> => {
  let res: Response;
  try {
    res = await apiFetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.');
  }

  if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
  return (await res.json()) as T;
};

/** GET /api/users/me */
export const fetchProfile = () => call<AuthUser>('/api/users/me', 'GET');

/** PUT /api/users/me */
export const updateNameRequest = (name: string) => call<AuthUser>('/api/users/me', 'PUT', { name });

/** PUT /api/users/me/avatar: `dataUrl` is a small "data:image/jpeg;base64,..." string. */
export const uploadAvatarRequest = (dataUrl: string) =>
  call<AuthUser>('/api/users/me/avatar', 'PUT', { dataUrl });

/** DELETE /api/users/me/avatar */
export const removeAvatarRequest = () => call<AuthUser>('/api/users/me/avatar', 'DELETE');

/**
 * PUT /api/users/me/password
 * Send `currentPassword` if the account has a password, or a fresh Google `idToken` if not.
 * The response is a brand new session (every other device is signed out).
 */
export const changePasswordRequest = (payload: {
  currentPassword?: string;
  idToken?: string;
  newPassword: string;
}) => call<TokenResponse>('/api/users/me/password', 'PUT', payload);