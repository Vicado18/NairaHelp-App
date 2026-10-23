import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, GithubAuthProvider, browserLocalPersistence, setPersistence } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
export const githubAuthProvider = new GithubAuthProvider();

// Avoid localStorage for OAuth token in restricted iframes if needed, but allow session
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback to in-memory persistence if iframe cookie blocked
});

export default app;
