import React from 'react';
import { FolderOpen, FileSpreadsheet, BookOpen, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { DEFAULT_DRIVE_FOLDER_URL } from '../utils/googleDrive';

export function GoogleSignInButton({ onClick, loading = false, label = 'Sign in with Google' }) {
  return (
    <button
      type="button"
      className="gsi-material-button"
      onClick={onClick}
      disabled={loading}
      aria-label={label}
    >
      <span className="gsi-material-button-state" />
      <span className="gsi-material-button-content-wrapper">
        <span className="gsi-material-button-icon" aria-hidden="true">
          {loading ? (
            <Loader2 size={18} className="spin-icon" />
          ) : (
            <svg viewBox="0 0 48 48" width="18" height="18">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
          )}
        </span>
        <span className="gsi-material-button-contents">
          {loading ? 'Connecting to Google...' : label}
        </span>
      </span>
    </button>
  );
}

export function GoogleConnectScreen({
  title = 'Connect Google Drive & Sheets',
  subtitle = 'Sign in with Google to browse your study folder PDFs inside the built-in reader and save all reading progress, notes, bookmarks, and practice history to Google Sheets.',
  notice = '',
  error = '',
  loading = false,
  checking = false,
  onSignIn
}) {
  if (checking) {
    return (
      <div className="gconnect-shell">
        <div className="gconnect-card gconnect-checking">
          <Loader2 size={28} className="spin-icon text-primary" />
          <p className="muted-text">Checking Google session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="gconnect-shell">
      <div className="gconnect-card">
        <div className="gconnect-icon-row">
          <span className="gconnect-service-badge bg-blue">
            <FolderOpen size={22} />
          </span>
          <span className="gconnect-service-badge bg-green">
            <FileSpreadsheet size={22} />
          </span>
          <span className="gconnect-service-badge bg-indigo">
            <BookOpen size={22} />
          </span>
        </div>

        <h2>{title}</h2>
        <p className="gconnect-subtitle">{subtitle}</p>

        {(notice || error) && (
          <div className={`gconnect-alert ${error ? 'alert-error' : 'alert-info'}`}>
            <AlertCircle size={18} />
            <span>{error || notice}</span>
          </div>
        )}

        <div className="gconnect-features">
          <div className="gconnect-feature">
            <FolderOpen size={17} className="text-primary" />
            <div>
              <strong>Persistent Sign-In &amp; Drive Library</strong>
              <span>Stay signed in until you log out, and browse your subject PDFs directly in-app.</span>
            </div>
          </div>
          <div className="gconnect-feature">
            <BookOpen size={17} className="text-primary" />
            <div>
              <strong>Unique Backup Per Google Account</strong>
              <span>Each Google account keeps its own isolated progress, YCT answers, notes, bookmarks, and videos.</span>
            </div>
          </div>
          <div className="gconnect-feature">
            <FileSpreadsheet size={17} className="text-success" />
            <div>
              <strong>Live Auto-Backup to Google Sheets</strong>
              <span>Automatically creates and syncs your personal backup spreadsheet on every study update.</span>
            </div>
          </div>
        </div>

        <div className="gconnect-action">
          <GoogleSignInButton onClick={onSignIn} loading={loading} />
        </div>

        <div className="gconnect-footnote">
          <ShieldCheck size={15} />
          <span>
            Uses least-privilege access (<code>drive.readonly</code> &amp; <code>spreadsheets</code>). Access tokens stay strictly in memory.{' '}
            <a href={DEFAULT_DRIVE_FOLDER_URL} target="_blank" rel="noreferrer">
              View target folder
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}
