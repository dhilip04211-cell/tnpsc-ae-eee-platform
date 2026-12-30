import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  RefreshCw,
  Download,
  LogOut,
  CheckCircle2,
  Cloud,
  WifiOff,
  Loader2,
  RotateCcw,
  CalendarCheck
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
  const [offlineInfo, setOfflineInfo] = useState({
    supported: true,
    cachedCount: 0,
    notePagesCount: 0,
    estimatedFullMb: 18
  });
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

  const handleBackupNow = async () => {
    setBusyAction('backup');
    setStatusMsg('');
    try {
      const res = await ws.backupToFirebase({ isLiveSync: false });
      const kb = Math.max(1, Math.round((res?.sizeBytes || 0) / 1024));
      setStatusMsg(`Synced live to Firebase (${kb} KB).`);
    } catch (err) {
      setStatusMsg(err?.message || 'Sync could not complete right now.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRestore = async () => {
    setBusyAction('restore');
    setStatusMsg('');
    try {
      await ws.restoreFromFirebase();
      setStatusMsg('Restored whole app from Firebase backup.');
    } catch (err) {
      setStatusMsg(err?.message || 'Could not restore from Firebase.');
    } finally {
      setBusyAction('');
    }
  };

  const handleExportJson = () => {
    const snap = snapshotAllStudyData(ws.store);
    const blob = new Blob(
      [JSON.stringify({ email, exportedAt: new Date().toISOString(), snapshot: snap }, null, 2)],
      { type: 'application/json' }
    );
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
    ws.syncStatus === 'syncing'
      ? 'syncing'
      : ws.syncStatus === 'live' || ws.syncStatus === 'synced'
        ? 'synced'
        : ws.syncStatus === 'error'
          ? 'warn'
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
          <img
            src={ws.user.photoURL}
            alt={name}
            className="acct-avatar-img"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="acct-avatar-fallback">{initial}</span>
        )}
        <span className="acct-status-dot" aria-hidden="true" />
      </button>

      {open && (
        <div className="acct-popover-panel" role="dialog" aria-label="Account and Firebase backup details">
          <div className="acct-popover-head">
            {ws.user.photoURL ? (
              <img
                src={ws.user.photoURL}
                alt={name}
                className="acct-head-img"
                referrerPolicy="no-referrer"
              />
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
                {ws.syncStatus === 'live' || ws.syncStatus === 'synced' ? (
                  <CheckCircle2 size={13} className="text-success" />
                ) : (
                  <Cloud size={13} className="text-primary" />
                )}
                Last Live Sync
              </span>
              <strong>{formatRelTime(ws.lastBackupAt)}</strong>
            </div>
            <div className="acct-sync-box">
              <span className="acct-sync-label">
                <CalendarCheck size={13} className="text-primary" />
                Multi-Device
              </span>
              <strong>
                {!ws.autoBackupEnabled
                  ? 'Paused'
                  : !ws.isOnline
                    ? 'Offline'
                    : ws.syncStatus === 'syncing'
                      ? 'Syncing…'
                      : 'Live'}
              </strong>
            </div>
          </div>

          <div className="acct-warn-note" style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
            <Database size={14} className="text-primary" />
            <span>
              Live sync is enabled: progress from all devices logged into this Google account merges automatically in real time without erasing either device.
            </span>
          </div>

          {statusMsg && <div className="acct-status-msg">{statusMsg}</div>}

          <div className="acct-actions-list">
            <button
              type="button"
              className="acct-action-btn primary"
              disabled={busyAction !== '' || !ws.isOnline}
              onClick={handleBackupNow}
            >
              {busyAction === 'backup' ? (
                <Loader2 size={15} className="spin-icon" />
              ) : (
                <RefreshCw size={15} />
              )}
              <span>{ws.isOnline ? 'Sync All Devices Now' : 'Offline — Queued for Live Sync'}</span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              onClick={ws.toggleAutoBackup}
            >
              <Cloud size={15} />
              <span>{ws.autoBackupEnabled ? 'Pause Live Sync' : 'Resume Live Sync'}</span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              disabled={busyAction !== '' || !ws.isOnline}
              onClick={handleRestore}
            >
              {busyAction === 'restore' ? (
                <Loader2 size={15} className="spin-icon" />
              ) : (
                <RotateCcw size={15} />
              )}
              <span>Restore from Firebase</span>
            </button>

            <button
              type="button"
              className="acct-action-btn"
              disabled={busyAction !== '' || !offlineInfo.supported}
              onClick={() => handleOfflinePack(false)}
            >
              {busyAction === 'offline' ? (
                <Loader2 size={15} className="spin-icon" />
              ) : (
                <WifiOff size={15} />
              )}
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
              {busyAction === 'offline_full' ? (
                <Loader2 size={15} className="spin-icon" />
              ) : (
                <Download size={15} />
              )}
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
