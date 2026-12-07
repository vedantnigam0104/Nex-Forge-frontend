import { create } from 'zustand';
import type { AuthUser, Session, TokenResponse } from '@/types/auth';
import { googleRequest, loginRequest, logoutRequest, registerRequest } from '@/services/authApi';
import { apiFetch } from '@/services/apiClient';
import { ApiError, readErrorMessage } from '@/services/http';
import {
  changePasswordRequest,
  fetchProfile,
  removeAvatarRequest,
  updateNameRequest,
  uploadAvatarRequest,
} from '@/services/userApi';
import {
  clearSession,
  getSession,
  refreshSession,
  sessionFromTokens,
  setSession,
  subscribeSession,
} from '@/services/session';
import { getGoogleIdToken } from '@/lib/firebase';
import { withoutPersisting } from '@/lib/userScopedStorage';
import { useConversationStore } from './conversationStore';
import { useDocumentStore } from './documentStore';
import { useChatStore } from './chatStore';
import { toast } from './toastStore';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthStore {
  status: AuthStatus;
  user: AuthUser | null;
  /** Restores the session on page load. Safe to call more than once. */
  init: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  logoutAll: () => Promise<void>;
  /** Re-reads the profile from the server (avatar, sign-in methods). Never throws. */
  refreshProfile: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  uploadAvatar: (dataUrl: string) => Promise<void>;
  removeAvatar: () => Promise<void>;
  /** For accounts that already have a password. Signs out every other device. */
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  /** For Google-only accounts: confirms with Google, then sets a first password. */
  setPasswordWithGoogle: (newPassword: string) => Promise<void>;
}

const SKEW_MS = 30_000;

let initStarted = false;
let expectingSignOut = false;

/** Swap the in-memory chats/documents for the ones that belong to the new user. */
const switchUserData = () => {
  useChatStore.getState().stop();
  useChatStore.setState({ activeRequest: null, error: null });

  withoutPersisting(() => {
    useConversationStore.setState({ conversations: [], activeConversationId: null });
    useDocumentStore.setState({ documents: [] });
  });
  void useConversationStore.persist.rehydrate();
  void useDocumentStore.persist.rehydrate();
};

const applySession = (session: Session | null) => {
  const { user: previous, status } = useAuthStore.getState();

  if ((previous?.id ?? null) !== (session?.user.id ?? null)) switchUserData();

  if (!session && status === 'authenticated' && !expectingSignOut) {
    toast.info('You were signed out. Please log in again.');
  }
  expectingSignOut = false;

  useAuthStore.setState({
    user: session?.user ?? null,
    status: session ? 'authenticated' : 'unauthenticated',
  });
};

const complete = (tokens: TokenResponse) => setSession(sessionFromTokens(tokens));

/** Saves updated profile data into the stored session (and therefore into the store). */
const saveUser = (user: AuthUser) => {
  const session = getSession();
  if (session) setSession({ ...session, user });
};

export const useAuthStore = create<AuthStore>()(() => ({
  status: 'loading',
  user: null,

  init: async () => {
    if (initStarted) return;
    initStarted = true;

    const session = getSession();
    if (!session) {
      applySession(null);
      return;
    }
    if (session.expiresAt - Date.now() > SKEW_MS) {
      applySession(session);
      return;
    }

    try {
      applySession(await refreshSession(session.accessToken));
    } catch {
      // Server unreachable: stay signed in, the next request retries the refresh.
      applySession(session);
    }
  },

  register: async (name, email, password) =>
    complete(await registerRequest(name.trim(), email.trim(), password)),

  login: async (email, password) => complete(await loginRequest(email.trim(), password)),

  loginWithGoogle: async () => complete(await googleRequest(await getGoogleIdToken())),

  logout: () => {
    const session = getSession();
    expectingSignOut = true;
    clearSession();
    // Best effort: revoke the refresh token on the server.
    if (session) void logoutRequest(session.refreshToken).catch(() => undefined);
  },

  logoutAll: async () => {
    const res = await apiFetch('/api/auth/logout-all', { method: 'POST' });
    if (!res.ok) throw new ApiError(await readErrorMessage(res), res.status);
    expectingSignOut = true;
    clearSession();
  },

  refreshProfile: async () => {
    try {
      saveUser(await fetchProfile());
    } catch {
      // Offline or signed out: keep what we already have.
    }
  },

  updateName: async (name) => saveUser(await updateNameRequest(name.trim())),

  uploadAvatar: async (dataUrl) => saveUser(await uploadAvatarRequest(dataUrl)),

  removeAvatar: async () => saveUser(await removeAvatarRequest()),

  changePassword: async (currentPassword, newPassword) =>
    complete(await changePasswordRequest({ currentPassword, newPassword })),

  setPasswordWithGoogle: async (newPassword) =>
    complete(await changePasswordRequest({ idToken: await getGoogleIdToken(), newPassword })),
}));

// Keeps the store in step with login, silent refresh, expiry and other tabs.
subscribeSession(applySession);