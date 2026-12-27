import React, { useState } from 'react';
import { CloudOff, RefreshCw, AlertTriangle, X, CheckCircle2 } from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { useToast } from '../context/ToastContext';

export default function SheetReconnectBanner() {
  const workspace = useGoogleWorkspace();
  const { showToast } = useToast();
  const [dismissedKey, setDismissedKey] = useState('');
  const [working, setWorking] = useState(false);

  if (!workspace.isSignedIn || !workspace.store?.spreadsheetId || !workspace.store?.autoSyncEnabled) {
    return null;
  }

  const isOffline = !workspace.isOnline;
  const needsRefresh = workspace.needsSheetRefresh || workspace.syncStatus === 'needs_refresh';
  const hasError = workspace.syncStatus === 'error';
  const queued = Number(workspace.pendingQueueCount || 0);

  // Stay completely hidden while online, authenticated, and cleanly synced
  if (!isOffline && !needsRefresh && !hasError && queued === 0) {
    return null;
  }

  // While actively syncing, let the topbar chip handle it unless queued offline
  if (workspace.syncStatus === 'syncing' && !isOffline) {
    return null;
  }

  const bannerKind = isOffline ? 'offline' : needsRefresh ? 'auth' : hasError ? 'error' : 'queued';
  const currentDismissKey = `${bannerKind}:${queued}`;
  if (dismissedKey === currentDismissKey && !isOffline) {
    return null;
  }

  const handleAction = async () => {
    if (isOffline) {
      showToast('You are offline right now. Your changes are queued and will auto-sync when back online.', 'info');
      return;
    }
    setWorking(true);
    try {
      const ok = await workspace.retrySheetSyncNow();
      if (ok) {
        showToast('Google Sheet reconnected and queued updates synced.', 'success');
      }
    } catch (err) {
      showToast(err?.message || 'Could not sync yet. Updates remain safely queued.', 'error');
    } finally {
      setWorking(false);
    }
  };

  let icon = <RefreshCw size={17} />;
  let title = 'Google Sheet Updates Queued';
  let desc = `${queued} change${queued === 1 ? '' : 's'} waiting to sync automatically.`;
  let btnLabel = 'Sync Now';

  if (isOffline) {
    icon = <CloudOff size={17} />;
    title = 'Offline Study Mode Active';
    desc = queued > 0
      ? `${queued} update${queued === 1 ? '' : 's'} saved safely on this phone. Will auto-sync when online.`
      : 'Keep studying offline — all progress auto-queues for Google Sheets.';
    btnLabel = 'Queued Safely';
  } else if (needsRefresh) {
    icon = <AlertTriangle size={17} />;
    title = 'Sheet Access Expired (~1 hr)';
    desc = queued > 0
      ? `${queued} update${queued === 1 ? '' : 's'} safely queued & backed up. One tap resumes live Sheet sync.`
      : 'You are still signed in. Tap once to resume live Google Sheet backup.';
    btnLabel = 'Reconnect & Sync';
  } else if (hasError) {
    icon = <AlertTriangle size={17} />;
    title = 'Sheet Sync Paused — Auto-Retry Queue Active';
    desc = `${queued > 0 ? `${queued} update${queued === 1 ? '' : 's'} kept safe. ` : ''}${workspace.syncError || 'Tap retry when ready.'}`;
    btnLabel = 'Retry Sync';
  }

  return (
    <div className={`sheet-reconnect-banner is-${bannerKind}`} role="status" aria-live="polite">
      <div className="srb-main">
        <span className="srb-icon">{icon}</span>
        <div className="srb-copy">
          <strong>{title}</strong>
          <span>{desc}</span>
        </div>
      </div>

      <div className="srb-actions">
        <button
          type="button"
          className={`btn btn-sm ${isOffline ? 'btn-secondary' : 'btn-primary'} srb-btn`}
          disabled={working || workspace.isLoggingIn || isOffline}
          onClick={handleAction}
        >
          {isOffline ? <CheckCircle2 size={14} /> : <RefreshCw size={14} className={working ? 'spin-icon' : ''} />}
          <span>{working ? 'Syncing…' : btnLabel}</span>
        </button>
        {!isOffline && (
          <button
            type="button"
            className="srb-dismiss"
            onClick={() => setDismissedKey(currentDismissKey)}
            aria-label="Hide sync banner"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
