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
  clearAccessToken,
  logout as firebaseLogout
} from '../utils/googleAuth';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  extractDriveFolderId,
  scanDriveFolderTree
} from '../utils/googleDrive';
import {
  extractSpreadsheetId,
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
  loadSyllabusLocalState,
  saveSyllabusLocalState,
  emitSyllabusStateChanged
} from '../utils/studyStore';

const GoogleWorkspaceContext = createContext(null);

function makeId(prefix = 'note') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function mergeAllBookmarks(workspaceStore, syllabusState) {
  const rows = [];
  for (const b of workspaceStore.driveBookmarks || []) {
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

export function GoogleWorkspaceProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [store, setStore] = useState(() => loadWorkspaceStore());
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | syncing | synced | error | needs_auth
  const [syncError, setSyncError] = useState('');
  const [scanStatus, setScanStatus] = useState('idle'); // idle | scanning | done | error
  const [scanProgress, setScanProgress] = useState('');
  const [scanError, setScanError] = useState('');

  const storeRef = useRef(store);
  const tokenRef = useRef(accessToken);
  const debounceTimerRef = useRef(null);
  const pendingTabsRef = useRef(new Set());
  const autoScannedRef = useRef(false);
  const suppressNextSyncRef = useRef(false);

  useEffect(() => {
    storeRef.current = store;
    saveWorkspaceStore(store);
  }, [store]);

  useEffect(() => {
    tokenRef.current = accessToken;
  }, [accessToken]);

  const handleApiError = useCallback((err, target = 'sync') => {
    const status = err?.status || 0;
    const message = err?.message || 'Google Workspace request failed.';
    if (status === 401) {
      clearAccessToken();
      setAccessToken(null);
      setNeedsAuth(true);
      setAuthNotice('Your Google session expired. Please sign in again to continue syncing and reading Drive files.');
      setSyncStatus('needs_auth');
      setSyncError('Session expired — sign in again to sync.');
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
      setSyncError(
        status === 403
          ? 'Permission denied on this Google Sheet. Make sure your account has edit access.'
          : message
      );
    }
    return false;
  }, []);

  const updateStore = useCallback((updater) => {
    setStore((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      storeRef.current = next;
      saveWorkspaceStore(next);
      return next;
    });
  }, []);

  const runIncrementalSync = useCallback(async () => {
    const token = tokenRef.current;
    const current = storeRef.current;
    if (!token || !current.spreadsheetId || !current.autoSyncEnabled) return;

    const tabs = Array.from(pendingTabsRef.current);
    pendingTabsRef.current.clear();
    if (tabs.length === 0) return;

    setSyncStatus('syncing');
    setSyncError('');
    try {
      const syllabusState = loadSyllabusLocalState();
      const payload = { catalog: current.catalog };
      if (tabs.includes('readingProgress')) payload.readingProgress = current.readingProgress;
      if (tabs.includes('notes')) payload.notes = current.notes;
      if (tabs.includes('bookmarks')) payload.bookmarks = mergeAllBookmarks(current, syllabusState);
      if (tabs.includes('attempts')) payload.attempts = syllabusState?.attempts || [];
      if (tabs.includes('localSyllabusState')) payload.localSyllabusState = syllabusState;

      const result = await pushIncrementalTabsToSheet(token, current.spreadsheetId, payload);
      updateStore((prev) => ({ ...prev, lastSyncedAt: result.syncedAt }));
      setSyncStatus('synced');
    } catch (err) {
      tabs.forEach((t) => pendingTabsRef.current.add(t));
      handleApiError(err, 'sync');
    }
  }, [handleApiError, updateStore]);

  const scheduleSync = useCallback(
    (tabs = ['localSyllabusState']) => {
      tabs.forEach((t) => pendingTabsRef.current.add(t));
      if (!tokenRef.current || !storeRef.current.spreadsheetId || !storeRef.current.autoSyncEnabled) {
        return;
      }
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        runIncrementalSync();
      }, 1500);
    },
    [runIncrementalSync]
  );

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  // Listen to syllabus local writes (from localBackend or api.js) and queue Sheets sync
  useEffect(() => {
    const onStateChanged = (event) => {
      if (suppressNextSyncRef.current || event?.detail?.fromRestore) {
        suppressNextSyncRef.current = false;
        return;
      }
      const kind = event?.detail?.kind || 'update';
      const tabs = ['localSyllabusState'];
      if (kind.includes('attempt') || kind.includes('exam')) tabs.push('attempts');
      if (kind.includes('bookmark') || kind.includes('progress')) tabs.push('bookmarks');
      scheduleSync(tabs);
    };
    window.addEventListener('ae-eee-state-changed', onStateChanged);
    return () => window.removeEventListener('ae-eee-state-changed', onStateChanged);
  }, [scheduleSync]);

  const scanFolder = useCallback(
    async (folderUrlOrId, tokenOverride = null) => {
      const token = tokenOverride || tokenRef.current;
      if (!token) {
        setNeedsAuth(true);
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

        // Keep Sheet Catalog tab updated if already connected
        if (storeRef.current.spreadsheetId && storeRef.current.autoSyncEnabled) {
          const syllabusState = loadSyllabusLocalState();
          pushFullStateToSheet(token, storeRef.current.spreadsheetId, {
            catalog,
            readingProgress: storeRef.current.readingProgress,
            notes: storeRef.current.notes,
            bookmarks: mergeAllBookmarks(storeRef.current, syllabusState),
            attempts: syllabusState?.attempts || [],
            localSyllabusState: syllabusState
          })
            .then((res) => {
              updateStore((prev) => ({ ...prev, lastSyncedAt: res.syncedAt }));
              setSyncStatus('synced');
            })
            .catch((err) => handleApiError(err, 'sync'));
        }
        return catalog;
      } catch (err) {
        handleApiError(err, 'scan');
        return null;
      }
    },
    [handleApiError, updateStore]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        setAuthNotice('');
      },
      (authedUserOrNull) => {
        setUser(authedUserOrNull);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return () => unsubscribe?.();
  }, []);

  // Auto-scan the configured Drive folder once after sign-in when catalog is empty
  useEffect(() => {
    if (accessToken && !storeRef.current.catalog && !autoScannedRef.current) {
      autoScannedRef.current = true;
      scanFolder(storeRef.current.folderId || DEFAULT_DRIVE_FOLDER_ID, accessToken);
    }
  }, [accessToken, scanFolder]);

  const signIn = useCallback(async () => {
    setIsLoggingIn(true);
    setAuthNotice('');
    setScanError('');
    setSyncError('');
    try {
      const { user: authedUser, accessToken: token } = await googleSignIn();
      setUser(authedUser);
      setAccessToken(token);
      tokenRef.current = token;
      setNeedsAuth(false);
      setSyncStatus(storeRef.current.spreadsheetId ? 'idle' : 'idle');
      if (!storeRef.current.catalog) {
        autoScannedRef.current = true;
        await scanFolder(storeRef.current.folderId || DEFAULT_DRIVE_FOLDER_ID, token);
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
  }, [scanFolder]);

  const signOut = useCallback(async () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    pendingTabsRef.current.clear();
    autoScannedRef.current = false;
    await firebaseLogout();
    setUser(null);
    setAccessToken(null);
    tokenRef.current = null;
    setNeedsAuth(true);
    setSyncStatus('idle');
    setSyncError('');
  }, []);

  const syncAllToSheet = useCallback(
    async (spreadsheetIdOverride = null, tokenOverride = null) => {
      const token = tokenOverride || tokenRef.current;
      const sheetId = spreadsheetIdOverride || storeRef.current.spreadsheetId;
      if (!token) {
        setNeedsAuth(true);
        throw new Error('Please sign in with Google first.');
      }
      if (!sheetId) {
        throw new Error('No Google Sheet is linked yet.');
      }
      setSyncStatus('syncing');
      setSyncError('');
      try {
        const current = storeRef.current;
        const syllabusState = loadSyllabusLocalState();
        const result = await pushFullStateToSheet(token, sheetId, {
          catalog: current.catalog,
          readingProgress: current.readingProgress,
          notes: current.notes,
          bookmarks: mergeAllBookmarks(current, syllabusState),
          attempts: syllabusState?.attempts || [],
          localSyllabusState: syllabusState
        });
        pendingTabsRef.current.clear();
        updateStore((prev) => ({ ...prev, lastSyncedAt: result.syncedAt }));
        setSyncStatus('synced');
        return result;
      } catch (err) {
        handleApiError(err, 'sync');
        throw err;
      }
    },
    [handleApiError, updateStore]
  );

  const createSheet = useCallback(
    async (title = 'AE EEE Study Hub — Sync Sheet') => {
      const token = tokenRef.current;
      if (!token) {
        setNeedsAuth(true);
        throw new Error('Please sign in with Google first.');
      }
      setSyncStatus('syncing');
      setSyncError('');
      try {
        const created = await createSyncSpreadsheet(token, title.trim() || 'AE EEE Study Hub — Sync Sheet');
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
        setNeedsAuth(true);
        throw new Error('Please sign in with Google first.');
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
          spreadsheetTitle: linked.title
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
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    pendingTabsRef.current.clear();
    updateStore((prev) => ({
      ...prev,
      spreadsheetId: '',
      spreadsheetUrl: '',
      spreadsheetTitle: '',
      lastSyncedAt: null
    }));
    setSyncStatus('idle');
    setSyncError('');
  }, [updateStore]);

  const toggleAutoSync = useCallback(() => {
    updateStore((prev) => ({ ...prev, autoSyncEnabled: !prev.autoSyncEnabled }));
  }, [updateStore]);

  const restoreFromSheet = useCallback(async () => {
    const token = tokenRef.current;
    const sheetId = storeRef.current.spreadsheetId;
    if (!token) {
      setNeedsAuth(true);
      throw new Error('Please sign in with Google first.');
    }
    if (!sheetId) throw new Error('No Google Sheet is linked yet.');

    setSyncStatus('syncing');
    setSyncError('');
    try {
      const pulled = await pullStateFromSheet(token, sheetId);
      const driveBookmarks = (pulled.bookmarks || []).filter((b) => b.itemType === 'drive_file');
      updateStore((prev) => ({
        ...prev,
        spreadsheetTitle: pulled.spreadsheetTitle || prev.spreadsheetTitle,
        readingProgress: pulled.readingProgress || {},
        notes: pulled.notes || [],
        driveBookmarks,
        lastSyncedAt: new Date().toISOString()
      }));

      if (pulled.localSyllabusState && typeof pulled.localSyllabusState === 'object') {
        suppressNextSyncRef.current = true;
        saveSyllabusLocalState(pulled.localSyllabusState);
        emitSyllabusStateChanged('restore');
      }

      setSyncStatus('synced');
      return pulled;
    } catch (err) {
      handleApiError(err, 'sync');
      throw err;
    }
  }, [handleApiError, updateStore]);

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
    isAuthenticated: Boolean(accessToken),
    isCheckingAuth,
    needsAuth,
    isLoggingIn,
    authNotice,
    store,
    syncStatus,
    syncError,
    scanStatus,
    scanProgress,
    scanError,
    signIn,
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
