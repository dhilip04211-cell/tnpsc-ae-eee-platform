import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react';
import {
  initAuth,
  googleSignIn,
  refreshWorkspaceToken,
  getFirebaseIdToken,
  clearAccessToken,
  logout as firebaseLogout
} from '../utils/googleAuth';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  extractDriveFolderId,
  findBackupSpreadsheetByTitle,
  scanDriveFolderTree
} from '../utils/googleDrive';
import {
  extractSpreadsheetId,
  getAccountBackupSheetTitle,
  getSpreadsheetMeta,
  ensureSheetTabs,
  createSyncSpreadsheet,
  pushFullStateToSheet,
  pushIncrementalTabsToSheet,
  pullStateFromSheet
} from '../utils/googleSheets';
import {
  loadWorkspaceStore,
  saveWorkspaceStore,
  createDefaultWorkspaceStore,
  loadSyllabusLocalState,
  saveSyllabusLocalState,
  emitSyllabusStateChanged
} from '../utils/studyStore';
import {
  snapshotAllStudyData,
  applyStudySnapshot,
  saveAccountVault,
  loadAccountVault,
  clearActiveStudyKeys,
  hasAnyStudyData,
  getSnapshotTimestamp,
  getActiveAccountUid,
  setActiveAccountUid,
  SHEET_QUEUE_KEY
} from '../utils/accountStorage';

function readSheetQueue() {
  try {
    const raw = localStorage.getItem(SHEET_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const tabs = Array.isArray(parsed?.tabs) ? parsed.tabs : [];
    return {
      tabs,
      count: Number(parsed?.count || tabs.length || 0),
      reason: String(parsed?.reason || ''),
      lastQueuedAt: parsed?.lastQueuedAt || null,
      retryCount: Number(parsed?.retryCount || 0)
    };
  } catch {
    return { tabs: [], count: 0, reason: '', lastQueuedAt: null, retryCount: 0 };
  }
}

function writeSheetQueue(queue) {
  try {
    if (!queue || (!queue.tabs?.length && !queue.count)) {
      localStorage.removeItem(SHEET_QUEUE_KEY);
    } else {
      localStorage.setItem(SHEET_QUEUE_KEY, JSON.stringify(queue));
    }
  } catch {
    // ignore storage errors
  }
}

const GoogleWorkspaceContext = createContext(null);

function makeId(prefix = 'note') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function mergeAllBookmarks(workspaceStore, syllabusState) {
  const rows = [];
  for (const b of workspaceStore?.driveBookmarks || []) {
    rows.push({
      itemType: b.itemType || 'drive_file',
      itemId: String(b.itemId || ''),
      label: b.label || '',
      subject: b.subject || '',
      note: b.note || '',
      createdAt: b.createdAt || ''
    });
  }
  for (const b of syllabusState?.bookmarks || []) {
    rows.push({
      itemType: b.item_type || b.itemType || 'syllabus',
      itemId: String(b.item_id ?? b.itemId ?? ''),
      label: '',
      subject: '',
      note: b.note || '',
      createdAt: b.created_at || b.createdAt || ''
    });
  }
  return rows;
}

function toAccountMeta(u) {
  if (!u) return null;
  return {
    uid: u.uid,
    email: u.email || '',
    displayName: u.displayName || '',
    photoURL: u.photoURL || ''
  };
}

async function fetchServerAccountBackup() {
  const idToken = await getFirebaseIdToken();
  if (!idToken) return null;
  const res = await fetch('/api/account-backup', {
    headers: { Authorization: `Bearer ${idToken}` }
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.backup || null;
}

async function pushServerAccountBackup(snapshot) {
  const idToken = await getFirebaseIdToken();
  if (!idToken) return null;
  const res = await fetch('/api/account-backup', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ snapshot })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || `Server backup failed (${res.status})`);
  }
  return res.json();
}

export function GoogleWorkspaceProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [store, setStore] = useState(() => loadWorkspaceStore());
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | syncing | synced | server_saved | needs_refresh | error
  const [syncError, setSyncError] = useState('');
  const [serverBackedUpAt, setServerBackedUpAt] = useState(null);
  const [pendingSheetSync, setPendingSheetSync] = useState(() => readSheetQueue().count > 0);
  const [pendingQueueMeta, setPendingQueueMeta] = useState(() => readSheetQueue());
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  const [scanStatus, setScanStatus] = useState('idle');
  const [scanProgress, setScanProgress] = useState('');
  const [scanError, setScanError] = useState('');

  const userRef = useRef(user);
  const storeRef = useRef(store);
  const tokenRef = useRef(accessToken);
  const sheetTimerRef = useRef(null);
  const serverTimerRef = useRef(null);
  const retryTimerRef = useRef(null);
  const pendingTabsRef = useRef(new Set(readSheetQueue().tabs));
  const suppressNextSyncRef = useRef(false);
  const provisioningUidRef = useRef('');

  const persistQueueState = useCallback((tabsIterable, reason = '', bumpRetry = false, incrementChange = false) => {
    const merged = new Set(Array.from(pendingTabsRef.current));
    if (tabsIterable) {
      for (const t of tabsIterable) merged.add(t);
    }
    pendingTabsRef.current = merged;
    const prev = readSheetQueue();
    const nextArr = Array.from(merged);
    if (nextArr.length === 0) {
      writeSheetQueue(null);
      setPendingQueueMeta({ tabs: [], count: 0, reason: '', lastQueuedAt: null, retryCount: 0 });
      setPendingSheetSync(false);
      return;
    }
    const nextMeta = {
      tabs: nextArr,
      count: incrementChange ? prev.count + 1 : Math.max(prev.count, nextArr.length),
      reason: reason || prev.reason || 'pending',
      lastQueuedAt: new Date().toISOString(),
      retryCount: bumpRetry ? prev.retryCount + 1 : prev.retryCount
    };
    writeSheetQueue(nextMeta);
    setPendingQueueMeta(nextMeta);
    setPendingSheetSync(true);
  }, []);

  const clearQueueState = useCallback(() => {
    pendingTabsRef.current.clear();
    writeSheetQueue(null);
    setPendingQueueMeta({ tabs: [], count: 0, reason: '', lastQueuedAt: null, retryCount: 0 });
    setPendingSheetSync(false);
  }, []);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    storeRef.current = store;
    saveWorkspaceStore(store);
  }, [store]);

  useEffect(() => {
    tokenRef.current = accessToken;
  }, [accessToken]);

  const updateStore = useCallback((updater) => {
    setStore((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      storeRef.current = next;
      saveWorkspaceStore(next);
      return next;
    });
  }, []);

  const handleApiError = useCallback((err, target = 'sync') => {
    const status = err?.status || 0;
    const message = err?.message || 'Google Workspace request failed.';
    if (status === 401) {
      // Keep the user signed in (Firebase session persists until explicit logout).
      // Only clear the expired in-memory Sheets/Drive token and prompt 1-tap refresh.
      clearAccessToken();
      setAccessToken(null);
      tokenRef.current = null;
      setPendingSheetSync(true);
      setSyncStatus('needs_refresh');
      setSyncError('');
      setAuthNotice('Still signed in — tap "Reconnect & Sync" to flush queued Google Sheet updates.');
      persistQueueState(pendingTabsRef.current.size ? pendingTabsRef.current : ['localSyllabusState'], 'needs_auth', false, false);
      return true;
    }
    if (target === 'scan') {
      setScanStatus('error');
      setScanError(
        status === 403
          ? 'Access denied to this Drive folder. Ensure your Google account can view it and try again.'
          : message
      );
    } else {
      setSyncStatus('error');
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      persistQueueState(
        pendingTabsRef.current.size ? pendingTabsRef.current : ['localSyllabusState'],
        isOffline ? 'offline' : 'network_error',
        true,
        false
      );
      setSyncError(
        isOffline
          ? 'You are offline. Changes are saved safely and queued for auto-sync when back online.'
          : status === 403
            ? 'Permission denied on this Google Sheet. Make sure your account has edit access.'
            : message
      );
    }
    return false;
  }, [persistQueueState]);

  const runServerBackup = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser?.uid) return null;
    const snapshot = snapshotAllStudyData(storeRef.current);
    saveAccountVault(currentUser.uid, snapshot);
    try {
      const res = await pushServerAccountBackup(snapshot);
      if (res?.updatedAt) {
        setServerBackedUpAt(res.updatedAt);
        if (!tokenRef.current) {
          setSyncStatus('server_saved');
        }
      }
      return res;
    } catch {
      return null;
    }
  }, []);

  const runIncrementalSheetSync = useCallback(async () => {
    const token = tokenRef.current;
    const current = storeRef.current;
    const currentUser = userRef.current;
    if (!currentUser?.uid || !current.spreadsheetId || !current.autoSyncEnabled) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      persistQueueState(pendingTabsRef.current.size ? pendingTabsRef.current : ['localSyllabusState'], 'offline', false, false);
      return;
    }
    if (!token) {
      persistQueueState(pendingTabsRef.current.size ? pendingTabsRef.current : ['localSyllabusState'], 'needs_auth', false, false);
      return;
    }

    const tabs = Array.from(pendingTabsRef.current);

    setSyncStatus('syncing');
    setSyncError('');
    try {
      const snapshot = snapshotAllStudyData(current);
      saveAccountVault(currentUser.uid, snapshot);
      const syllabusState = snapshot.syllabusLocalState;
      const payload = {
        account: toAccountMeta(currentUser),
        spreadsheetTitle: current.spreadsheetTitle,
        catalog: current.catalog,
        readingProgress: current.readingProgress,
        notes: current.notes,
        bookmarks: mergeAllBookmarks(current, syllabusState),
        attempts: syllabusState?.attempts || [],
        localSyllabusState: syllabusState,
        yctProgress: snapshot.yctProgress,
        yctNotesProgress: snapshot.yctNotesProgress,
        videoProgress: snapshot.videoProgress,
        extraVideoProgress: snapshot.extraVideoProgress,
        mistakes: snapshot.mistakes,
        goals: snapshot.goals,
        theme: snapshot.theme
      };

      const result = await pushIncrementalTabsToSheet(token, current.spreadsheetId, payload);
      clearQueueState();
      updateStore((prev) => ({ ...prev, lastSyncedAt: result.syncedAt }));
      setSyncStatus('synced');
    } catch (err) {
      persistQueueState(tabs.length ? tabs : ['localSyllabusState'], typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'network_error', true, false);
      handleApiError(err, 'sync');
    }
  }, [clearQueueState, handleApiError, persistQueueState, updateStore]);

  const scheduleSync = useCallback(
    (tabs = ['localSyllabusState']) => {
      tabs.forEach((t) => pendingTabsRef.current.add(t));
      const currentUser = userRef.current;
      if (!currentUser?.uid) return;

      // Immediately snapshot into this user's isolated local vault
      const snap = snapshotAllStudyData(storeRef.current);
      saveAccountVault(currentUser.uid, snap);

      // Continuous verified server backup (always works while signed in, even past 1 hr)
      if (serverTimerRef.current) clearTimeout(serverTimerRef.current);
      serverTimerRef.current = setTimeout(() => {
        runServerBackup();
      }, 900);

      // Live Google Sheets backup + persistent retry queue when offline or token expired
      if (!storeRef.current.autoSyncEnabled) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        persistQueueState(tabs, 'offline', false, true);
        return;
      }
      if (!tokenRef.current || !storeRef.current.spreadsheetId) {
        persistQueueState(tabs, !tokenRef.current ? 'needs_auth' : 'no_sheet', false, true);
        return;
      }
      persistQueueState(tabs, 'sync_pending', false, true);
      if (sheetTimerRef.current) clearTimeout(sheetTimerRef.current);
      sheetTimerRef.current = setTimeout(() => {
        runIncrementalSheetSync();
      }, 1500);
    },
    [persistQueueState, runIncrementalSheetSync, runServerBackup]
  );

  // Track online/offline transitions and auto-drain queued backups on reconnect
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (!userRef.current?.uid) return;
      // Flush server backup immediately
      runServerBackup();
      const q = readSheetQueue();
      if (q.count > 0 && storeRef.current.spreadsheetId && storeRef.current.autoSyncEnabled) {
        if (tokenRef.current) {
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            runIncrementalSheetSync();
          }, 800);
        } else {
          setSyncStatus('needs_refresh');
        }
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [runIncrementalSheetSync, runServerBackup]);

  useEffect(() => {
    return () => {
      if (sheetTimerRef.current) clearTimeout(sheetTimerRef.current);
      if (serverTimerRef.current) clearTimeout(serverTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  // Listen to ALL local study writes (Syllabus, Attempts, YCT Qs, YCT Notes, Animated Videos)
  useEffect(() => {
    const onStateChanged = (event) => {
      if (event?.detail?.fromRestore) return;
      if (suppressNextSyncRef.current && event?.detail?.kind === 'restore') {
        suppressNextSyncRef.current = false;
        return;
      }
      suppressNextSyncRef.current = false;
      const kind = event?.detail?.kind || 'update';
      const tabs = ['localSyllabusState'];
      if (kind.includes('attempt') || kind.includes('exam')) tabs.push('attempts');
      if (kind.includes('bookmark') || kind.includes('progress')) tabs.push('bookmarks');
      if (kind.includes('yct_progress')) tabs.push('yctProgress');
      if (kind.includes('yct_notes')) tabs.push('yctNotes');
      if (kind.includes('video')) tabs.push('videoProgress');
      scheduleSync(tabs);
    };
    window.addEventListener('ae-eee-state-changed', onStateChanged);
    return () => window.removeEventListener('ae-eee-state-changed', onStateChanged);
  }, [scheduleSync]);

  const applySnapshotAndState = useCallback((snapshot, uid) => {
    suppressNextSyncRef.current = true;
    applyStudySnapshot(snapshot, uid);
    const nextWs = {
      ...createDefaultWorkspaceStore(),
      ...(snapshot?.workspaceStore || {})
    };
    storeRef.current = nextWs;
    setStore(nextWs);
    saveWorkspaceStore(nextWs);
    saveAccountVault(uid, snapshot);
  }, []);

  /**
   * Provisions or reconnects THIS Google account's unique backup Google Sheet + restores newest snapshot.
   */
  const syncAccountBackupSheet = useCallback(
    async (authedUser, token, { isFreshLogin = false } = {}) => {
      if (!authedUser?.uid || !token) return;
      if (provisioningUidRef.current === authedUser.uid) return;
      provisioningUidRef.current = authedUser.uid;

      try {
        setSyncStatus('syncing');
        setSyncError('');

        const prevUid = getActiveAccountUid();
        if (prevUid && prevUid !== authedUser.uid && isFreshLogin) {
          // Persist previous user's vault cleanly before switching
          saveAccountVault(prevUid, snapshotAllStudyData(storeRef.current));
        }

        const localVault = loadAccountVault(authedUser.uid);
        const serverBackup = await fetchServerAccountBackup().catch(() => null);
        const preLoginSnap =
          !prevUid && isFreshLogin && !localVault && !serverBackup
            ? snapshotAllStudyData(storeRef.current)
            : null;

        // Pick newest baseline snapshot strictly for THIS account
        let bestSnap = localVault;
        if (serverBackup?.snapshot) {
          if (
            !bestSnap ||
            getSnapshotTimestamp(serverBackup.snapshot) > getSnapshotTimestamp(bestSnap)
          ) {
            bestSnap = serverBackup.snapshot;
          }
          if (serverBackup.updatedAt) setServerBackedUpAt(serverBackup.updatedAt);
        }

        if (bestSnap) {
          applySnapshotAndState(bestSnap, authedUser.uid);
        } else if (prevUid && prevUid !== authedUser.uid) {
          // Clean slate for the new Google account
          clearActiveStudyKeys();
          const blankWs = createDefaultWorkspaceStore();
          storeRef.current = blankWs;
          setStore(blankWs);
        } else if (preLoginSnap && hasAnyStudyData(preLoginSnap)) {
          saveAccountVault(authedUser.uid, preLoginSnap);
        }
        setActiveAccountUid(authedUser.uid);

        // Locate or auto-create THIS account's own unique Google Sheet
        const uniqueTitle = getAccountBackupSheetTitle(authedUser.email || authedUser.uid);
        let sheetId = storeRef.current.spreadsheetId;
        let sheetUrl = storeRef.current.spreadsheetUrl;
        let sheetTitle = storeRef.current.spreadsheetTitle;

        // Verify stored sheet still exists and belongs to this account
        if (sheetId && sheetTitle && !sheetTitle.includes(authedUser.email || '___never___') && prevUid && prevUid !== authedUser.uid) {
          sheetId = '';
          sheetUrl = '';
          sheetTitle = '';
        }

        if (sheetId) {
          try {
            const meta = await getSpreadsheetMeta(token, sheetId);
            sheetTitle = meta.properties?.title || sheetTitle || uniqueTitle;
            sheetUrl = meta.spreadsheetUrl || sheetUrl;
          } catch (err) {
            if (err?.status === 404 || err?.status === 403) {
              sheetId = '';
            } else {
              throw err;
            }
          }
        }

        if (!sheetId) {
          const existing = await findBackupSpreadsheetByTitle(token, uniqueTitle).catch(() => null);
          if (existing) {
            sheetId = existing.spreadsheetId;
            sheetUrl = existing.spreadsheetUrl;
            sheetTitle = existing.title;
          }
        }

        if (sheetId) {
          // Existing unique backup sheet found — pull if cloud is newer or local is empty
          const pulled = await pullStateFromSheet(token, sheetId).catch(() => null);
          const currentSnap = snapshotAllStudyData(storeRef.current);
          const cloudTs = pulled?.updatedAt ? new Date(pulled.updatedAt).getTime() : 0;
          const localTs = getSnapshotTimestamp(currentSnap);

          if (pulled && (!hasAnyStudyData(currentSnap) || cloudTs > localTs + 2000)) {
            const driveBookmarks = (pulled.bookmarks || []).filter((b) => b.itemType === 'drive_file');
            const restoredWs = {
              ...storeRef.current,
              spreadsheetId: sheetId,
              spreadsheetUrl: sheetUrl,
              spreadsheetTitle: pulled.spreadsheetTitle || sheetTitle,
              autoSyncEnabled: true,
              readingProgress: pulled.readingProgress || {},
              notes: pulled.notes || [],
              driveBookmarks,
              lastSyncedAt: pulled.updatedAt || new Date().toISOString()
            };
            applySnapshotAndState(
              {
                version: 3,
                updatedAt: pulled.updatedAt || new Date().toISOString(),
                workspaceStore: restoredWs,
                syllabusLocalState: pulled.localSyllabusState || currentSnap.syllabusLocalState,
                yctProgress: pulled.yctProgress || { answers: {}, bookmarks: {} },
                yctNotesProgress: pulled.yctNotesProgress || { readPages: {}, bookmarks: {} },
                videoProgress: pulled.videoProgress || currentSnap.videoProgress,
                extraVideoProgress: pulled.extraVideoProgress || currentSnap.extraVideoProgress,
                mistakes: pulled.mistakes || currentSnap.mistakes,
                goals: pulled.goals || currentSnap.goals,
                theme: pulled.theme || currentSnap.theme
              },
              authedUser.uid
            );
          } else {
            updateStore((prev) => ({
              ...prev,
              spreadsheetId: sheetId,
              spreadsheetUrl: sheetUrl,
              spreadsheetTitle: sheetTitle,
              autoSyncEnabled: true
            }));
            const snapNow = snapshotAllStudyData(storeRef.current);
            const pushRes = await pushFullStateToSheet(token, sheetId, {
              account: toAccountMeta(authedUser),
              spreadsheetTitle: sheetTitle,
              catalog: storeRef.current.catalog,
              readingProgress: storeRef.current.readingProgress,
              notes: storeRef.current.notes,
              bookmarks: mergeAllBookmarks(storeRef.current, snapNow.syllabusLocalState),
              attempts: snapNow.syllabusLocalState?.attempts || [],
              localSyllabusState: snapNow.syllabusLocalState,
              yctProgress: snapNow.yctProgress,
              yctNotesProgress: snapNow.yctNotesProgress,
              videoProgress: snapNow.videoProgress,
              extraVideoProgress: snapNow.extraVideoProgress,
              mistakes: snapNow.mistakes,
              goals: snapNow.goals,
              theme: snapNow.theme
            });
            updateStore((prev) => ({ ...prev, lastSyncedAt: pushRes.syncedAt }));
          }
        } else {
          // Brand-new account: auto-create its own UNIQUE Google Sheet backup!
          const created = await createSyncSpreadsheet(token, uniqueTitle);
          updateStore((prev) => ({
            ...prev,
            spreadsheetId: created.spreadsheetId,
            spreadsheetUrl: created.spreadsheetUrl,
            spreadsheetTitle: created.title,
            autoSyncEnabled: true
          }));
          const snapNow = snapshotAllStudyData(storeRef.current);
          const pushRes = await pushFullStateToSheet(token, created.spreadsheetId, {
            account: toAccountMeta(authedUser),
            spreadsheetTitle: created.title,
            catalog: storeRef.current.catalog,
            readingProgress: storeRef.current.readingProgress,
            notes: storeRef.current.notes,
            bookmarks: mergeAllBookmarks(storeRef.current, snapNow.syllabusLocalState),
            attempts: snapNow.syllabusLocalState?.attempts || [],
            localSyllabusState: snapNow.syllabusLocalState,
            yctProgress: snapNow.yctProgress,
            yctNotesProgress: snapNow.yctNotesProgress,
            videoProgress: snapNow.videoProgress,
            extraVideoProgress: snapNow.extraVideoProgress,
            mistakes: snapNow.mistakes,
            goals: snapNow.goals,
            theme: snapNow.theme
          });
          updateStore((prev) => ({ ...prev, lastSyncedAt: pushRes.syncedAt }));
        }

        // Mirror latest state to verified server backup
        await runServerBackup();
        clearQueueState();
        setSyncStatus('synced');
        setAuthNotice('');
      } catch (err) {
        handleApiError(err, 'sync');
      } finally {
        provisioningUidRef.current = '';
      }
    },
    [applySnapshotAndState, clearQueueState, handleApiError, runServerBackup, updateStore]
  );

  const scanFolder = useCallback(
    async (folderUrlOrId, tokenOverride = null) => {
      const token = tokenOverride || tokenRef.current;
      if (!token) {
        setAuthNotice('Tap "Refresh Sheet Sync" to browse Google Drive files.');
        return null;
      }
      const targetFolderId = extractDriveFolderId(
        folderUrlOrId || storeRef.current.folderId || DEFAULT_DRIVE_FOLDER_ID
      );
      setScanStatus('scanning');
      setScanProgress('Starting Drive folder scan...');
      setScanError('');
      try {
        const catalog = await scanDriveFolderTree(token, targetFolderId, (msg) => {
          setScanProgress(msg);
        });
        updateStore((prev) => ({
          ...prev,
          folderId: targetFolderId,
          catalog
        }));
        setScanStatus('done');
        setScanProgress('');
        scheduleSync(['localSyllabusState']);
        return catalog;
      } catch (err) {
        handleApiError(err, 'scan');
        return null;
      }
    },
    [handleApiError, scheduleSync, updateStore]
  );

  // Persistent Firebase Auth session listener (NEVER logs out until explicit signOut)
  useEffect(() => {
    const unsubscribe = initAuth(async (authedUser, token) => {
      if (authedUser) {
        setUser(authedUser);
        userRef.current = authedUser;
        setActiveAccountUid(authedUser.uid);

        // Immediately hydrate this user's isolated local vault on refresh
        const vault = loadAccountVault(authedUser.uid);
        if (vault) {
          applySnapshotAndState(vault, authedUser.uid);
        }

        if (token) {
          setAccessToken(token);
          tokenRef.current = token;
          syncAccountBackupSheet(authedUser, token, { isFreshLogin: false });
        } else {
          // User stayed signed in permanently across reload; keep server backup live!
          setAccessToken(null);
          tokenRef.current = null;
          setSyncStatus('server_saved');
          const serverBackup = await fetchServerAccountBackup().catch(() => null);
          if (serverBackup?.snapshot) {
            if (serverBackup.updatedAt) setServerBackedUpAt(serverBackup.updatedAt);
            const localTs = getSnapshotTimestamp(vault);
            const srvTs = getSnapshotTimestamp(serverBackup.snapshot);
            if (!vault || srvTs > localTs + 2000) {
              applySnapshotAndState(serverBackup.snapshot, authedUser.uid);
            }
          }
          if (storeRef.current.spreadsheetId) {
            setPendingSheetSync(true);
          }
        }
      } else {
        setUser(null);
        userRef.current = null;
        setAccessToken(null);
        tokenRef.current = null;
        setSyncStatus('idle');
      }
      setIsCheckingAuth(false);
    });
    return () => unsubscribe?.();
  }, [applySnapshotAndState, syncAccountBackupSheet]);

  const signIn = useCallback(async () => {
    setIsLoggingIn(true);
    setAuthNotice('');
    setScanError('');
    setSyncError('');
    try {
      const { user: authedUser, accessToken: token } = await googleSignIn();
      setUser(authedUser);
      userRef.current = authedUser;
      setAccessToken(token);
      tokenRef.current = token;

      await syncAccountBackupSheet(authedUser, token, { isFreshLogin: true });

      if (!storeRef.current.catalog) {
        scanFolder(storeRef.current.folderId || DEFAULT_DRIVE_FOLDER_ID, token).catch(() => {});
      }
      return true;
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthNotice('Sign-in was cancelled. Click "Sign in with Google" whenever you are ready.');
      } else if (code === 'auth/popup-blocked') {
        setAuthNotice('Popup was blocked by the browser. Please allow popups for this site and try again.');
      } else {
        setAuthNotice(err?.message || 'Google sign-in failed. Please try again.');
      }
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, [scanFolder, syncAccountBackupSheet]);

  const refreshSheetAuth = useCallback(async () => {
    const email = userRef.current?.email || '';
    setIsLoggingIn(true);
    setAuthNotice('');
    setSyncError('');
    try {
      const { user: authedUser, accessToken: token } = await refreshWorkspaceToken(email);
      const prevUid = userRef.current?.uid || '';
      setUser(authedUser);
      userRef.current = authedUser;
      setAccessToken(token);
      tokenRef.current = token;

      await syncAccountBackupSheet(authedUser, token, { isFreshLogin: Boolean(prevUid && authedUser.uid !== prevUid) });
      return true;
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthNotice('Refresh cancelled. Your progress is still safely backed up locally and on the server.');
      } else {
        setAuthNotice(err?.message || 'Could not refresh Google Sheets access.');
      }
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, [syncAccountBackupSheet]);

  const signOut = useCallback(async () => {
    if (sheetTimerRef.current) clearTimeout(sheetTimerRef.current);
    if (serverTimerRef.current) clearTimeout(serverTimerRef.current);

    // Flush current account's vault & server backup safely before signing out
    const curUser = userRef.current;
    if (curUser?.uid) {
      const snap = snapshotAllStudyData(storeRef.current);
      saveAccountVault(curUser.uid, snap);
      await pushServerAccountBackup(snap).catch(() => {});
    }

    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    clearQueueState();
    await firebaseLogout();

    // Clear active working keys so next Google account on this device starts 100% isolated
    clearActiveStudyKeys();
    const blank = createDefaultWorkspaceStore();
    storeRef.current = blank;
    setStore(blank);

    setUser(null);
    userRef.current = null;
    setAccessToken(null);
    tokenRef.current = null;
    setServerBackedUpAt(null);
    setSyncStatus('idle');
    setSyncError('');
    setAuthNotice('');
  }, []);

  const syncAllToSheet = useCallback(
    async (spreadsheetIdOverride = null, tokenOverride = null) => {
      const token = tokenOverride || tokenRef.current;
      const sheetId = spreadsheetIdOverride || storeRef.current.spreadsheetId;
      const currentUser = userRef.current;
      if (!token) {
        await refreshSheetAuth();
        return null;
      }
      if (!sheetId) {
        throw new Error('No Google Sheet is linked yet.');
      }
      setSyncStatus('syncing');
      setSyncError('');
      try {
        const current = storeRef.current;
        const snapshot = snapshotAllStudyData(current);
        if (currentUser?.uid) saveAccountVault(currentUser.uid, snapshot);

        const result = await pushFullStateToSheet(token, sheetId, {
          account: toAccountMeta(currentUser),
          spreadsheetTitle: current.spreadsheetTitle,
          catalog: current.catalog,
          readingProgress: current.readingProgress,
          notes: current.notes,
          bookmarks: mergeAllBookmarks(current, snapshot.syllabusLocalState),
          attempts: snapshot.syllabusLocalState?.attempts || [],
          localSyllabusState: snapshot.syllabusLocalState,
          yctProgress: snapshot.yctProgress,
          yctNotesProgress: snapshot.yctNotesProgress,
          videoProgress: snapshot.videoProgress,
          extraVideoProgress: snapshot.extraVideoProgress,
          mistakes: snapshot.mistakes,
          goals: snapshot.goals,
          theme: snapshot.theme
        });
        clearQueueState();
        updateStore((prev) => ({ ...prev, lastSyncedAt: result.syncedAt }));
        await runServerBackup();
        setSyncStatus('synced');
        return result;
      } catch (err) {
        handleApiError(err, 'sync');
        throw err;
      }
    },
    [handleApiError, refreshSheetAuth, runServerBackup, updateStore]
  );

  const createSheet = useCallback(
    async (title = '') => {
      const token = tokenRef.current;
      if (!token) {
        throw new Error('Please tap "Refresh Sheet Sync" first.');
      }
      const finalTitle =
        title.trim() || getAccountBackupSheetTitle(userRef.current?.email || userRef.current?.uid);
      setSyncStatus('syncing');
      setSyncError('');
      try {
        const created = await createSyncSpreadsheet(token, finalTitle);
        updateStore((prev) => ({
          ...prev,
          spreadsheetId: created.spreadsheetId,
          spreadsheetUrl: created.spreadsheetUrl,
          spreadsheetTitle: created.title,
          autoSyncEnabled: true
        }));
        await syncAllToSheet(created.spreadsheetId, token);
        return created;
      } catch (err) {
        handleApiError(err, 'sync');
        throw err;
      }
    },
    [handleApiError, syncAllToSheet, updateStore]
  );

  const linkSheet = useCallback(
    async (sheetUrlOrId) => {
      const token = tokenRef.current;
      if (!token) {
        throw new Error('Please tap "Refresh Sheet Sync" first.');
      }
      const spreadsheetId = extractSpreadsheetId(sheetUrlOrId);
      if (!spreadsheetId) {
        throw new Error('Please paste a valid Google Sheets URL or Spreadsheet ID.');
      }
      setSyncStatus('syncing');
      setSyncError('');
      try {
        const meta = await getSpreadsheetMeta(token, spreadsheetId);
        await ensureSheetTabs(token, spreadsheetId);
        const linked = {
          spreadsheetId: meta.spreadsheetId || spreadsheetId,
          spreadsheetUrl: meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
          title: meta.properties?.title || 'Linked Study Sheet'
        };
        updateStore((prev) => ({
          ...prev,
          spreadsheetId: linked.spreadsheetId,
          spreadsheetUrl: linked.spreadsheetUrl,
          spreadsheetTitle: linked.title,
          autoSyncEnabled: true
        }));
        setSyncStatus('synced');
        return linked;
      } catch (err) {
        handleApiError(err, 'sync');
        throw err;
      }
    },
    [handleApiError, updateStore]
  );

  const disconnectSheet = useCallback(() => {
    if (sheetTimerRef.current) clearTimeout(sheetTimerRef.current);
    pendingTabsRef.current.clear();
    setPendingSheetSync(false);
    updateStore((prev) => ({
      ...prev,
      spreadsheetId: '',
      spreadsheetUrl: '',
      spreadsheetTitle: '',
      lastSyncedAt: null
    }));
    setSyncStatus(userRef.current ? 'server_saved' : 'idle');
    setSyncError('');
  }, [updateStore]);

  const toggleAutoSync = useCallback(() => {
    updateStore((prev) => ({ ...prev, autoSyncEnabled: !prev.autoSyncEnabled }));
  }, [updateStore]);

  const restoreFromSheet = useCallback(async () => {
    const token = tokenRef.current;
    const sheetId = storeRef.current.spreadsheetId;
    const currentUser = userRef.current;
    if (!token) {
      throw new Error('Please tap "Refresh Sheet Sync" first.');
    }
    if (!sheetId) throw new Error('No Google Sheet is linked yet.');

    setSyncStatus('syncing');
    setSyncError('');
    try {
      const pulled = await pullStateFromSheet(token, sheetId);
      const driveBookmarks = (pulled.bookmarks || []).filter((b) => b.itemType === 'drive_file');
      const nextWs = {
        ...storeRef.current,
        spreadsheetTitle: pulled.spreadsheetTitle || storeRef.current.spreadsheetTitle,
        readingProgress: pulled.readingProgress || {},
        notes: pulled.notes || [],
        driveBookmarks,
        lastSyncedAt: new Date().toISOString()
      };
      const curSnap = snapshotAllStudyData(nextWs);
      applySnapshotAndState(
        {
          version: 3,
          updatedAt: pulled.updatedAt || new Date().toISOString(),
          workspaceStore: nextWs,
          syllabusLocalState: pulled.localSyllabusState || curSnap.syllabusLocalState,
          yctProgress: pulled.yctProgress || { answers: {}, bookmarks: {} },
          yctNotesProgress: pulled.yctNotesProgress || { readPages: {}, bookmarks: {} },
          videoProgress: pulled.videoProgress || curSnap.videoProgress,
          extraVideoProgress: pulled.extraVideoProgress || curSnap.extraVideoProgress,
          mistakes: pulled.mistakes || curSnap.mistakes,
          goals: pulled.goals || curSnap.goals,
          theme: pulled.theme || curSnap.theme
        },
        currentUser?.uid || ''
      );
      await runServerBackup();
      setSyncStatus('synced');
      return pulled;
    } catch (err) {
      handleApiError(err, 'sync');
      throw err;
    }
  }, [applySnapshotAndState, handleApiError, runServerBackup]);

  const recordReadProgress = useCallback(
    (file, patch = {}) => {
      if (!file?.id) return;
      const nowIso = new Date().toISOString();
      updateStore((prev) => {
        const existing = prev.readingProgress[file.id] || {
          subject: file.subject || 'General',
          category: file.category || 'notes',
          fileName: file.name || '',
          lastPage: 1,
          totalPages: 0,
          percent: 0,
          status: 'reading',
          timeSeconds: 0,
          lastReadAt: nowIso
        };
        const lastPage = patch.lastPage !== undefined ? patch.lastPage : existing.lastPage;
        const totalPages = patch.totalPages !== undefined ? patch.totalPages : existing.totalPages;
        let percent = patch.percent !== undefined ? patch.percent : existing.percent;
        if (patch.percent === undefined && totalPages > 0) {
          percent = Math.min(100, Math.max(0, Math.round((lastPage / totalPages) * 100)));
        }
        let status = patch.status || existing.status || 'reading';
        if (!patch.status && totalPages > 0 && lastPage >= totalPages) {
          status = 'completed';
          percent = 100;
        }
        const addSeconds = Number(patch.addSeconds || 0);
        return {
          ...prev,
          readingProgress: {
            ...prev.readingProgress,
            [file.id]: {
              ...existing,
              subject: file.subject || existing.subject,
              category: file.category || existing.category,
              fileName: file.name || existing.fileName,
              lastPage,
              totalPages,
              percent,
              status,
              timeSeconds: (existing.timeSeconds || 0) + addSeconds,
              lastReadAt: nowIso
            }
          }
        };
      });
      scheduleSync(['readingProgress', 'localSyllabusState']);
    },
    [scheduleSync, updateStore]
  );

  const saveNote = useCallback(
    (noteInput) => {
      const nowIso = new Date().toISOString();
      const noteId = noteInput.id || makeId('note');
      const normalized = {
        id: noteId,
        targetType: noteInput.targetType || 'file',
        targetId: noteInput.targetId || '',
        subject: noteInput.subject || 'General',
        page: noteInput.page != null && noteInput.page !== '' ? Number(noteInput.page) : null,
        title: (noteInput.title || '').trim() || 'Study Note',
        content: (noteInput.content || '').trim(),
        updatedAt: nowIso
      };

      updateStore((prev) => {
        const idx = prev.notes.findIndex((n) => n.id === noteId);
        const nextNotes = [...prev.notes];
        if (idx >= 0) nextNotes[idx] = normalized;
        else nextNotes.unshift(normalized);
        return { ...prev, notes: nextNotes };
      });
      scheduleSync(['notes', 'localSyllabusState']);
      return normalized;
    },
    [scheduleSync, updateStore]
  );

  const deleteNote = useCallback(
    (noteId) => {
      updateStore((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId)
      }));
      scheduleSync(['notes', 'localSyllabusState']);
    },
    [scheduleSync, updateStore]
  );

  const toggleDriveBookmark = useCallback(
    (file) => {
      if (!file?.id) return false;
      let active = false;
      updateStore((prev) => {
        const exists = prev.driveBookmarks.some((b) => b.itemId === file.id);
        let nextBookmarks;
        if (exists) {
          nextBookmarks = prev.driveBookmarks.filter((b) => b.itemId !== file.id);
          active = false;
        } else {
          nextBookmarks = [
            {
              itemType: 'drive_file',
              itemId: file.id,
              label: file.name,
              subject: file.subject || 'General',
              note: '',
              createdAt: new Date().toISOString()
            },
            ...prev.driveBookmarks
          ];
          active = true;
        }
        return { ...prev, driveBookmarks: nextBookmarks };
      });
      scheduleSync(['bookmarks', 'localSyllabusState']);
      return active;
    },
    [scheduleSync, updateStore]
  );

  const toggleDriveRevision = useCallback(
    (file) => {
      if (!file?.id) return false;
      let active = false;
      updateStore((prev) => {
        const exists = prev.driveRevision.includes(file.id);
        active = !exists;
        const nextRev = exists
          ? prev.driveRevision.filter((id) => id !== file.id)
          : [file.id, ...prev.driveRevision];
        return { ...prev, driveRevision: nextRev };
      });
      scheduleSync(['localSyllabusState']);
      return active;
    },
    [scheduleSync, updateStore]
  );

  const value = {
    user,
    accessToken,
    isSignedIn: Boolean(user),
    isAuthenticated: Boolean(accessToken),
    needsSheetRefresh: Boolean(user && !accessToken),
    isOnline,
    pendingSheetSync,
    pendingQueueCount: pendingQueueMeta.count || 0,
    pendingQueueReason: pendingQueueMeta.reason || '',
    pendingQueueRetryCount: pendingQueueMeta.retryCount || 0,
    retrySheetSyncNow: async () => {
      if (!userRef.current?.uid) return false;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
      if (!tokenRef.current) {
        return refreshSheetAuth();
      }
      await runServerBackup();
      await runIncrementalSheetSync();
      return true;
    },
    serverBackedUpAt,
    isCheckingAuth,
    needsAuth: !user,
    isLoggingIn,
    authNotice,
    store,
    syncStatus,
    syncError,
    scanStatus,
    scanProgress,
    scanError,
    signIn,
    refreshSheetAuth,
    signOut,
    scanFolder,
    createSheet,
    linkSheet,
    disconnectSheet,
    toggleAutoSync,
    syncAllToSheet,
    restoreFromSheet,
    recordReadProgress,
    saveNote,
    deleteNote,
    toggleDriveBookmark,
    toggleDriveRevision,
    handleApiError
  };

  return (
    <GoogleWorkspaceContext.Provider value={value}>
      {children}
    </GoogleWorkspaceContext.Provider>
  );
}

export function useGoogleWorkspace() {
  const ctx = useContext(GoogleWorkspaceContext);
  if (!ctx) {
    throw new Error('useGoogleWorkspace must be used within GoogleWorkspaceProvider');
  }
  return ctx;
}
