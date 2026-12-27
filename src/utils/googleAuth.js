import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged
} from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly'
];

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

function createFirestoreDb() {
  const dbId = firebaseConfig.firestoreDatabaseId;
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 }
      },
      dbId
    );
  } catch {
    return getFirestore(app, dbId);
  }
}

export const db = createFirestoreDb();

// Keep user signed in persistently across refreshes/restarts until explicit logout
const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(() => {});

function createProvider(loginHint = '') {
  const provider = new GoogleAuthProvider();
  WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));
  const params = { prompt: loginHint ? 'none' : 'select_account' };
  if (loginHint) {
    params.login_hint = loginHint;
    // Use select_account only when interactive chooser is needed; Google ignores prompt:'none' in popup on some setups
    delete params.prompt;
  }
  provider.setCustomParameters(params);
  return provider;
}

let isSigningIn = false;
// Access token strictly cached in memory (never localStorage or sessionStorage)
let cachedAccessToken = null;
let cachedTokenExpiresAt = 0;

function storeTokenInMemory(token) {
  cachedAccessToken = token || null;
  // Google OAuth access tokens typically live 60 minutes; treat as needing refresh at 55 minutes
  cachedTokenExpiresAt = token ? Date.now() + 55 * 60 * 1000 : 0;
}

export function isAccessTokenFresh() {
  return Boolean(cachedAccessToken && Date.now() < cachedTokenExpiresAt);
}

/**
 * Listens for persistent Firebase Auth session.
 * Note: user stays recognized across reloads (browserLocalPersistence) until explicit logout,
 * even when the in-memory Google Sheets access token needs a quick 1-tap refresh.
 */
export function initAuth(onUserSession) {
  let active = true;
  let unsubscribe = () => {};

  persistenceReady.finally(() => {
    if (!active) return;
    unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (user) {
        if (!isSigningIn) {
          onUserSession?.(user, isAccessTokenFresh() ? cachedAccessToken : null);
        }
      } else {
        storeTokenInMemory(null);
        onUserSession?.(null, null);
      }
    });
  });

  return () => {
    active = false;
    unsubscribe?.();
  };
}

export async function googleSignIn() {
  await persistenceReady;
  try {
    isSigningIn = true;
    const provider = createProvider('');
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google access token. Please try signing in again.');
    }
    storeTokenInMemory(credential.accessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

/**
 * Refreshes the in-memory Google Sheets / Drive access token for the already signed-in account.
 * Uses login_hint so Google opens straight to the user's account without forcing re-selection.
 */
export async function refreshWorkspaceToken(expectedEmail = '') {
  await persistenceReady;
  try {
    isSigningIn = true;
    const provider = createProvider(expectedEmail);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not refresh Google Sheets access token.');
    }
    storeTokenInMemory(credential.accessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

/**
 * Gets a fresh Firebase Auth ID token for verified server-side per-account backup.
 * Firebase automatically refreshes this token permanently as long as the user stays signed in.
 */
export async function getFirebaseIdToken(forceRefresh = false) {
  const u = auth.currentUser;
  if (!u) return null;
  try {
    return await u.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export function getAccessToken() {
  return cachedAccessToken;
}

export function clearAccessToken() {
  storeTokenInMemory(null);
}

export async function logout() {
  storeTokenInMemory(null);
  await auth.signOut();
}
