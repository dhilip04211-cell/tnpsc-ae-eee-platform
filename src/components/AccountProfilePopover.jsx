import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  RefreshCw,
  Download,
  LogOut,
  CheckCircle2,
  Cloud,
  WifiOff,
  ExternalLink,
  AlertTriangle,
  HardDrive,
  Loader2,
  RotateCcw
} from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { snapshotAllStudyData } from '../utils/accountStorage';
import { downloadOfflineStudyPack, getOfflinePackStatus } from '../utils/offlinePack';

function formatRelTime(iso) {
  if (!iso) return 'Not yet';
  try {
    const dt = new Date(iso);
    const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return 'Saved';
  }
}

export default function AccountProfilePopover() {
  const navigate = useNavigate();
  const ws = useGoogleWorkspace();
  const [open, setOpen] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [offlineInfo, setOfflineInfo] = useState({ supported: true, cachedCount: 0, notePagesCount: 0, estimatedFullMb: 18 });
  const [packProgress, setPackProgress] = useState(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  useEffect(() => {
    if (open) {
      getOfflinePackStatus().then(setOfflineInfo).catch(() => {});
    }
  }, [open]);

  if (!ws.isSignedIn || !ws.user) return null;

  const email = ws.user.email || 'Google Account';
  const name = ws.user.displayName || email.split('@')[0];
  const initial = (name[0] || 'U').toUpperCase();

  const handleSyncNow = async () => {
    setBusyAction('sync');
    setStatusMsg('');
    try {
      if (ws.needsSheetRefresh) {
        await ws.refreshSheetAuth();
        setStatusMsg('Sheet sync resumed & backed up.');
      } else {
        await ws.syncAllToSheet();
        setStatusMsg('All study data backed up to Google Sheet.');
      }
    } catch (err) {
      setStatusMsg(err?.message || 'Backup could not complete right now.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRestore = async () => {
    setBusyAction('restore');
    setStatusMsg('');
    try {
      await ws.restoreFromSheet();
      setStatusMsg('Restored latest backup from your Google Sheet.');
    } catch (err) {
      setStatusMsg(err?.message || 'Could not restore from Sheet.');
    } finally {
      setBusyAction('');
    }
  };

  const handleExportJson = () => {
    const snap = snapshotAllStudyData(ws.store);
    const blob = new Blob([JSON.stringify({ email, exportedAt: new Date().toISOString(), snapshot: snap }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ae-eee-backup-${(email.split('@')[0] || 'account').replace(/[^a-z0-9_-]/gi, '')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
  };

  const handleOfflinePack = async (includeAllNotes = false) => {
    setBusyAction(includeAllNotes ? 'offline_full' : 'offline');
    setStatusMsg('');
    setPackProgress({ done: 0, total: 1, pct: 0 });
    try {
      const res = await downloadOfflineStudyPack(setPackProgress, { includeAllNotes });
      setOfflineInfo({
        supported: true,
        cachedCount: res.cachedCount,
        notePagesCount: res.notePagesCount || 0,
        estimatedFullMb: 18
      });
      setStatusMsg(
        includeAllNotes
          ? `Full offline pack ready (${res.notePagesCount || res.cachedCount} note pages saved).`
          : `Offline pack ready (${res.notePagesCount || 0} note pages saved).`
      );
    } catch (err) {
      setStatusMsg(err?.message || 'Could not save offline pack.');
    } finally {
      setBusyAction('');
      setPackProgress(null);
    }
  };

  const handleSignOut = async () => {
    setOpen(false);
    await ws.signOut();
    navigate('/', { replace: true });
  };

  const statusTone =
    ws.syncStatus === 'synced'
      ? 'synced'
      : ws.needsSheetRefresh
        ? 'warn'
        : ws.syncStatus === 'syncing'
          ? 'syncing'
          : 'saved';

  return (
    <div className="acct-popover-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`acct-avatar-btn acct-tone-${statusTone}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Account & backup menu for ${email}`}
        aria-expanded={open}
        title={`${name} (${email})`}
      >
        {ws.user.photoURL ? (
          <img src={ws.user.photoURL} alt={name} className="acct-avatar-img" referrerPolicy="no-referrer" />
        ) : (
          <span className="acct-avatar-fallback">{initial}</span>
        )}
        <span className="acct-status-dot" aria-hidden="true" />
      </button>

      {open && (
        <div className="acct-popover-panel" role="dialog" aria-label="Account and backup details">
          <div className="acct-popover-head">
            {ws.user.photoURL ? (
              <img src={ws.user.photoURL} alt={name} className="acct-head-img" referrerPolicy="no-referrer" />
            ) : (
              <div className="acct-head-fallback">{initial}</div>
            )}
            <div className="acct-head-meta">
              <div className="acct-head-name">{name}</div>
              <div className="acct-head-email">{email}</div>
            </div>
          </div>

          <div className="acct-sync-grid">
            <div className="acct-sync-box">
              <span className="acct-sync-label">
                {ws.syncStatus === 'synced' ? <CheckCircle2 size={13} className="text-success" /> : <Cloud size={13} className="text-primary" />}
                Google Sheet
              </span>
              <strong>{ws.needsSheetRefresh ? 'Tap Refresh' : formatRelTime(ws.store.lastSyncedAt)}</strong>
            </div>
            <div className="acct-sync-box">
              <span className="acct-sync-label">
                <HardDrive size={13} className="text-primary" />
                Server Backup
              </span>
              <strong>{formatRelTime(ws.serverBackedUpAt)}</strong>
            </div>
          </div>

          {ws.store.spreadsheetUrl && (
            <a
              href={ws.store.spreadsheetUrl}
              target="_blank"
              rel="noreferrer"
              className="acct-sheet-link"
            >
              <FileSpreadsheet size={15} className="text-success" />
              <span>{ws.store.spreadsheetTitle || 'Open My Backup Sheet'}</span>
              <ExternalLink size={13} />
            </a>
          )}

          {ws.needsSheetRefresh && (
            <div className="acct-warn-note">
              <AlertTriangle size={14} />
              <span>Sheet token expired (~1 hr). Your sign-in &amp; server backup are still active.</span>
            </div>
          )}

          {statusMsg && <div className="acct-status-msg">{statusMsg}</div>}

          <div className="acct-actions-list">
            <button
              type="button"
              className="acct-action-btn primary"
              disabled={busyAction !== ''}
              onClick={handleSyncNow}
            >
              {busyAction === 'sync' ? <Loader2 size={15} className="spin-icon" /> : <RefreshCw size={15} />}
              <span>{ws.needsSheetRefresh ? 'Refresh Sheet Sync' : 'Backup to Sheet Now'}</span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              disabled={busyAction !== '' || !ws.store.spreadsheetId}
              onClick={handleRestore}
            >
              {busyAction === 'restore' ? <Loader2 size={15} className="spin-icon" /> : <RotateCcw size={15} />}
              <span>Restore from Sheet</span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              disabled={busyAction !== '' || !offlineInfo.supported}
              onClick={() => handleOfflinePack(false)}
            >
              {busyAction === 'offline' ? <Loader2 size={15} className="spin-icon" /> : <WifiOff size={15} />}
              <span>
                {busyAction === 'offline' && packProgress
                  ? `Saving Core Pack (${packProgress.pct}%)`
                  : offlineInfo.notePagesCount > 0
                    ? `Update Core Pack (${offlineInfo.notePagesCount}/174 pp.)`
                    : 'Save Offline Pack (40 pp.)'}
              </span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              disabled={busyAction !== '' || !offlineInfo.supported || offlineInfo.notePagesCount >= 174}
              onClick={() => handleOfflinePack(true)}
            >
              {busyAction === 'offline_full' ? <Loader2 size={15} className="spin-icon" /> : <Download size={15} />}
              <span>
                {busyAction === 'offline_full' && packProgress
                  ? `Downloading All Notes (${packProgress.pct}%)`
                  : offlineInfo.notePagesCount >= 174
                    ? 'All 174 Notes Saved Offline'
                    : `Download All 174 Pages (~${offlineInfo.estimatedFullMb} MB)`}
              </span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              onClick={handleExportJson}
            >
              <Download size={15} />
              <span>Export JSON Backup</span>
            </button>

            <div className="acct-divider" />

            <button
              type="button"
              className="acct-action-btn danger"
              onClick={handleSignOut}
            >
              <LogOut size={15} />
              <span>Switch Account / Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
