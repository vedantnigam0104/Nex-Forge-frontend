/**
 * Google sign-in through Firebase. The browser gets a Firebase ID token and the
 * backend verifies it (POST /api/auth/google) and issues its own tokens.
 * Firebase is loaded lazily so it never slows down the landing page.
 */
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isGoogleSignInConfigured = Boolean(
  config.apiKey && config.authDomain && config.projectId && config.appId
);

/** The user closed the Google popup: not an error worth showing. */
export class GoogleSignInCancelled extends Error {
  constructor() {
    super('Google sign-in was cancelled');
    this.name = 'GoogleSignInCancelled';
  }
}

export const getGoogleIdToken = async (): Promise<string> => {
  if (!isGoogleSignInConfigured) {
    throw new Error('Google sign-in is not configured yet. Add the VITE_FIREBASE_* values to .env.');
  }

  const [{ getApp, getApps, initializeApp }, { GoogleAuthProvider, getAuth, signInWithPopup, signOut }] =
    await Promise.all([import('firebase/app'), import('firebase/auth')]);

  const app = getApps().length ? getApp() : initializeApp(config as Record<string, string>);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(auth, provider);
    return await result.user.getIdToken();
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new GoogleSignInCancelled();
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Your browser blocked the Google popup. Allow popups for this site and try again.');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('This domain is not authorised for Google sign-in in the Firebase console.');
    }
    throw new Error('Google sign-in failed. Please try again.');
  } finally {
    // The app uses its own backend session, not Firebase's.
    void signOut(auth).catch(() => undefined);
  }
};