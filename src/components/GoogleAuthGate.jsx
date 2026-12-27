import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Database,
  FolderOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sun,
  Moon
} from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { GoogleSignInButton } from './GoogleSignInButton';

export default function GoogleAuthGate({ children }) {
  const { isSignedIn, isCheckingAuth, isLoggingIn, authNotice, signIn } = useGoogleWorkspace();
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('ae_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('ae_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  if (isCheckingAuth) {
    return (
      <div className="auth-gate-backdrop">
        <div className="auth-gate-card auth-gate-loading">
          <img src="/pwa-192x192.png" alt="TNEB / TNPSC AE" className="auth-gate-logo" />
          <div className="auth-gate-spinner-row">
            <Loader2 size={20} className="spin-icon text-primary" />
            <span>Checking your Google session...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="auth-gate-backdrop">
        <button
          type="button"
          className="auth-gate-theme-btn"
          onClick={() => setDarkMode((prev) => !prev)}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="auth-gate-card" role="main" aria-labelledby="auth-gate-title">
          <div className="auth-gate-brand">
            <img src="/pwa-192x192.png" alt="TNEB / TNPSC AE" className="auth-gate-logo" />
            <div>
              <div className="auth-gate-brand-name">TNEB / TNPSC AE</div>
              <div className="auth-gate-brand-sub">Code 400 · Electrical &amp; Electronics Engg</div>
            </div>
          </div>

          <h1 id="auth-gate-title" className="auth-gate-title">
            Sign in with Google to continue
          </h1>
          <p className="auth-gate-subtitle">
            Each Google account gets its own isolated study workspace, stays signed in until you log out,
            and backs up the whole app to Firebase automatically once per day or manually anytime.
          </p>

          {authNotice && (
            <div className="gconnect-alert alert-info auth-gate-alert" role="status">
              <AlertCircle size={18} />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="auth-gate-cta">
            <GoogleSignInButton
              onClick={signIn}
              loading={isLoggingIn}
              label="Sign in with Google"
            />
          </div>

          <div className="gconnect-features auth-gate-features">
            <div className="gconnect-feature">
              <CheckCircle2 size={17} className="text-success" />
              <div>
                <strong>Stay Signed In Until Logout</strong>
                <span>Sign in once and stay logged in across page reloads and app restarts.</span>
              </div>
            </div>
            <div className="gconnect-feature">
              <FolderOpen size={17} className="text-primary" />
              <div>
                <strong>Unique Backup Per Google Account</strong>
                <span>Separate syllabus progress, YCT MCQs, notes, bookmarks, and animated videos for every account.</span>
              </div>
            </div>
            <div className="gconnect-feature">
              <Database size={17} className="text-success" />
              <div>
                <strong>Firebase Backup (Daily Auto + Manual)</strong>
                <span>Automatically backs up once per day and lets you back up the whole app anytime with one tap.</span>
              </div>
            </div>
          </div>

          <div className="gconnect-footnote auth-gate-footnote">
            <ShieldCheck size={15} />
            <span>Your Google sign-in stays private to your account, and access tokens stay strictly in memory.</span>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
