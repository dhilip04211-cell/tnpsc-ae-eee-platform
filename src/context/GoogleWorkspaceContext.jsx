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
  clearAccessToken,
  logout as firebaseLogout
} from '../utils/googleAuth';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  extractDriveFolderId,
  scanDriveFolderTree
} from '../utils/googleDrive';
import {
  loadWorkspaceStore,
  saveWorkspaceStore,
  createDefaultWorkspaceStore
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
  setActiveAccountUid
} from '../utils/accountStorage';
import {
  testConnection,
  getLocalDayKey,
  getLocalAutoBackupDay,
  getLocalAutoBackupEnabled,
  setLocalAutoBackupEnabled,
  fetchFirebaseBackup,
  saveFirebaseBackup,
  buildBackupStats
} from '../utils/firebaseBackup';
import { mergeStudySnapshots } from '../utils/mergeSnapshots';

const GoogleWorkspaceContext = createContext(null);

function makeId(prefix = 'note') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeFirebaseErrorMessage(err) {
  const raw = err?.message || 'Firebase backup failed.';
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error) {
      if (parsed.error.includes('Quota exceeded')) {
        return 'Daily Firebase free-tier quota exceeded. Quota resets tomorrow (midnight Pacific).';
      }
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return 'Permission denied by Firebase security rules. Please sign out and sign in again with a verified Google account.';
      }
      return parsed.error;
    }
  } catch {
    // plain error string
  }
  const lower = raw.toLowerCase();
  if (
    err?.code === 'OFFLINE' ||
    lower.includes('offline') ||
    lower.includes('could not reach cloud firestore') ||
    lower.includes('backend didn\'t respond')
  ) {
    return 'Cloud Firestore is temporarily unreachable. Your study progress is saved locally and will auto-backup once today when connected.';
  }
  return raw;
}

export function GoogleWorkspaceProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [store, setStore] = useState(() => loadWorkspaceStore());
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | syncing | synced | local_saved | error
  const [syncError, setSyncError] = useState('');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Firebase whole-app backup state
  const [lastBackupAt, setLastBackupAt] = useState(null);
  const [lastBackupType, setLastBackupType] = useState(''); // 'manual' | 'auto_daily'
  const [lastBackupDateKey, setLastBackupDateKey] = useState('');
  const [autoBackupDateKey, setAutoBackupDateKey] = useState('');
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);
  const [lastBackupStats, setLastBackupStats] = useState(null);

  const [scanStatus, setScanStatus] = useState('idle');
  const [scanProgress, setScanProgress] = useState('');
  const [scanError, setScanError] = useState('');

  const userRef = useRef(user);
  const storeRef = useRef(store);
  const tokenRef = useRef(accessToken);
  const autoBackupInFlightRef = useRef(false);
  const autoBackupEnabledRef = useRef(true);
  const autoBackupDateKeyRef = useRef('');
  const suppressNextSyncRef = useRef(false);
  const hydratingUidRef = useRef('');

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

  useEffect(() => {
    autoBackupEnabledRef.current = autoBackupEnabled;
  }, [autoBackupEnabled]);

  useEffect(() => {
    autoBackupDateKeyRef.current = autoBackupDateKey;
  }, [autoBackupDateKey]);

  // Verify Firebase Firestore connectivity once on startup
  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  const updateStore = useCallback((updater) => {
    setStore((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      storeRef.current = next;
      saveWorkspaceStore(next);
      return next;
    });
  }, []);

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

  const handleApiError = useCallback((err, target = 'scan') => {
    const status = err?.status || 0;
    const message = err?.message || 'Google Drive request failed.';
    if (status === 401) {
      clearAccessToken();
      setAccessToken(null);
      tokenRef.current = null;
      setAuthNotice('Google Drive token expired (~1 hr). Tap "Refresh Drive Access" to browse Drive PDFs.');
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
      setSyncError(message);
    }
    return false;
  }, []);

  /**
   * Manual whole-app backup to Firebase Firestore — allowed anytime, unlimited times per day.
   */
  const backupToFirebase = useCallback(
    async ({ isAutoDaily = false } = {}) => {
      const currentUser = userRef.current;
      if (!currentUser?.uid) {
        throw new Error('Please sign in with Google to back up to Firebase.');
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const msg = 'You are offline. Your changes are saved locally; reconnect to back up to Firebase.';
        setSyncError(msg);
        throw new Error(msg);
      }

      const snapshot = snapshotAllStudyData(storeRef.current);
      saveAccountVault(currentUser.uid, snapshot);

      setSyncStatus('syncing');
      setSyncError('');
      try {
        const result = await saveFirebaseBackup({
          uid: currentUser.uid,
          snapshot,
          backupType: isAutoDaily ? 'auto_daily' : 'manual',
          autoBackupEnabled: autoBackupEnabledRef.current,
          existingAutoBackupDateKey: autoBackupDateKeyRef.current
        });

        setLastBackupAt(result.updatedAt);
        setLastBackupType(result.backupType);
        setLastBackupDateKey(result.backupDateKey);
        setAutoBackupDateKey(result.autoBackupDateKey);
        autoBackupDateKeyRef.current = result.autoBackupDateKey;
        setLastBackupStats(result.stats);
        updateStore((prev) => ({ ...prev, lastSyncedAt: result.updatedAt }));
        setSyncStatus('synced');
        return result;
      } catch (err) {
        const friendly = normalizeFirebaseErrorMessage(err);
        setSyncStatus('error');
        setSyncError(friendly);
        throw new Error(friendly);
      }
    },
    [updateStore]
  );

  /**
   * Automatic once-per-day backup check.
   * Runs strictly at most ONE time per local day (YYYY-MM-DD), even across reloads/edits.
   */
  const maybeRunDailyAutoBackup = useCallback(
    async (authedUser, remoteMeta = null) => {
      if (!authedUser?.uid) return false;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
      if (autoBackupInFlightRef.current) return false;

      const enabled =
        remoteMeta?.autoBackupEnabled !== undefined
          ? remoteMeta.autoBackupEnabled !== false
          : getLocalAutoBackupEnabled(authedUser.uid);
      if (!enabled) return false;

      const todayKey = getLocalDayKey();
      const localDay = getLocalAutoBackupDay(authedUser.uid);
      const remoteAutoDay = remoteMeta?.autoBackupDateKey || autoBackupDateKeyRef.current || '';
      const remoteLastDay = remoteMeta?.backupDateKey || '';

      // Enforce strict once-per-day cap: skip if ANY auto (or full) backup already happened today
      if (localDay === todayKey || remoteAutoDay === todayKey || remoteLastDay === todayKey) {
        return false;
      }

      autoBackupInFlightRef.current = true;
      try {
        await backupToFirebase({ isAutoDaily: true });
        return true;
      } catch {
        // Silent retry next time the user opens the app online or hits manual backup
        return false;
      } finally {
        autoBackupInFlightRef.current = false;
      }
    },
    [backupToFirebase]
  );

  /**
   * Hydrates the user's isolated account from local vault + Firebase Firestore,
   * then runs the once-per-day automatic backup check if not yet backed up today.
   */
  const hydrateAccountBackup = useCallback(
    async (authedUser, { isFreshLogin = false } = {}) => {
      if (!authedUser?.uid) return;
      if (hydratingUidRef.current === authedUser.uid) return;
      hydratingUidRef.current = authedUser.uid;

      try {
        const prevUid = getActiveAccountUid();
        if (prevUid && prevUid !== authedUser.uid && isFreshLogin) {
          saveAccountVault(prevUid, snapshotAllStudyData(storeRef.current));
        }

        const enabledPref = getLocalAutoBackupEnabled(authedUser.uid);
        setAutoBackupEnabled(enabledPref);
        autoBackupEnabledRef.current = enabledPref;

        const localVault = loadAccountVault(authedUser.uid);
        const preLoginSnap =
          !prevUid && isFreshLogin && !localVault
            ? snapshotAllStudyData(storeRef.current)
            : null;

        if (localVault) {
          applySnapshotAndState(localVault, authedUser.uid);
          setLastBackupStats(buildBackupStats(localVault));
        } else if (prevUid && prevUid !== authedUser.uid) {
          clearActiveStudyKeys();
          const blankWs = createDefaultWorkspaceStore();
          storeRef.current = blankWs;
          setStore(blankWs);
        } else if (preLoginSnap && hasAnyStudyData(preLoginSnap)) {
          saveAccountVault(authedUser.uid, preLoginSnap);
        }
        setActiveAccountUid(authedUser.uid);

        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setSyncStatus('local_saved');
          return;
        }

        // Pull latest Firebase Firestore backup metadata + snapshot once
        let remote = null;
        try {
          remote = await fetchFirebaseBackup(authedUser.uid, { includeCatalog: true });
        } catch (err) {
          setSyncError(normalizeFirebaseErrorMessage(err));
          setSyncStatus('local_saved');
          return;
        }

        if (remote) {
          setLastBackupAt(remote.updatedAt);
          setLastBackupType(remote.backupType || 'manual');
          setLastBackupDateKey(remote.backupDateKey || '');
          setAutoBackupDateKey(remote.autoBackupDateKey || '');
          autoBackupDateKeyRef.current = remote.autoBackupDateKey || '';
          setAutoBackupEnabled(remote.autoBackupEnabled !== false);
          autoBackupEnabledRef.current = remote.autoBackupEnabled !== false;
          setLocalAutoBackupEnabled(authedUser.uid, remote.autoBackupEnabled !== false);
          setLastBackupStats(remote.stats || buildBackupStats(remote.snapshot));

          const currentSnap = snapshotAllStudyData(storeRef.current);
          const mergedSnap = mergeStudySnapshots(currentSnap, remote.snapshot);
          applySnapshotAndState(mergedSnap, authedUser.uid);
          saveAccountVault(authedUser.uid, mergedSnap);

          const todayKey = getLocalDayKey();
          if (remote.backupDateKey === todayKey || remote.autoBackupDateKey === todayKey) {
            setSyncStatus('synced');
          } else {
            setSyncStatus('local_saved');
            await maybeRunDailyAutoBackup(authedUser, remote);
          }
        } else {
          // Brand-new account in Firebase: run first daily automatic backup once!
          setSyncStatus('local_saved');
          await maybeRunDailyAutoBackup(authedUser, {
            autoBackupEnabled: enabledPref,
            autoBackupDateKey: '',
            backupDateKey: ''
          });
        }
      } finally {
        hydratingUidRef.current = '';
      }
    },
    [applySnapshotAndState, maybeRunDailyAutoBackup]
  );

  /**
   * Manually restores the entire app state from the user's Firebase Firestore backup.
   */
  const restoreFromFirebase = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser?.uid) {
      throw new Error('Please sign in with Google to restore from Firebase.');
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('You are offline. Connect to the internet to restore from Firebase.');
    }
    setSyncStatus('syncing');
    setSyncError('');
    try {
      const remote = await fetchFirebaseBackup(currentUser.uid, { includeCatalog: true });
      if (!remote || !remote.snapshot) {
        throw new Error('No Firebase backup found for this account yet. Tap "Backup Whole App Now" first.');
      }
      const currentSnap = snapshotAllStudyData(storeRef.current);
      const mergedSnap = mergeStudySnapshots(currentSnap, remote.snapshot);
      applySnapshotAndState(mergedSnap, currentUser.uid);
      saveAccountVault(currentUser.uid, mergedSnap);
      setLastBackupAt(remote.updatedAt);
      setLastBackupType(remote.backupType || 'manual');
      setLastBackupDateKey(remote.backupDateKey || '');
      setAutoBackupDateKey(remote.autoBackupDateKey || '');
      autoBackupDateKeyRef.current = remote.autoBackupDateKey || '';
      setLastBackupStats(remote.stats || buildBackupStats(remote.snapshot));
      setSyncStatus('synced');
      return remote;
    } catch (err) {
      const friendly = normalizeFirebaseErrorMessage(err);
      setSyncStatus('error');
      setSyncError(friendly);
      throw new Error(friendly);
    }
  }, [applySnapshotAndState]);

  const toggleAutoBackup = useCallback(() => {
    const currentUser = userRef.current;
    setAutoBackupEnabled((prev) => {
      const next = !prev;
      autoBackupEnabledRef.current = next;
      if (currentUser?.uid) setLocalAutoBackupEnabled(currentUser.uid, next);
      return next;
    });
  }, []);

  // Track online/offline transitions and trigger today's once-per-day auto backup if pending
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (userRef.current?.uid) {
        maybeRunDailyAutoBackup(userRef.current);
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
  }, [maybeRunDailyAutoBackup]);

  // Save ALL local study edits immediately into this user's isolated local vault.
  // Cloud Firestore only runs once per day automatically or immediately on manual click.
  useEffect(() => {
    const onStateChanged = (event) => {
      if (event?.detail?.fromRestore) return;
      if (suppressNextSyncRef.current && event?.detail?.kind === 'restore') {
        suppressNextSyncRef.current = false;
        return;
      }
      suppressNextSyncRef.current = false;
      const currentUser = userRef.current;
      if (!currentUser?.uid) return;
      const snap = snapshotAllStudyData(storeRef.current);
      saveAccountVault(currentUser.uid, snap);
      setLastBackupStats((prev) => prev || buildBackupStats(snap));
    };
    window.addEventListener('ae-eee-state-changed', onStateChanged);
    return () => window.removeEventListener('ae-eee-state-changed', onStateChanged);
  }, []);

  // Persistent Firebase Auth session listener (stays signed in until explicit logout)
  useEffect(() => {
    const unsubscribe = initAuth(async (authedUser, token) => {
      if (authedUser) {
        setUser(authedUser);
        userRef.current = authedUser;
        setActiveAccountUid(authedUser.uid);
        setAccessToken(token || null);
        tokenRef.current = token || null;
        await hydrateAccountBackup(authedUser, { isFreshLogin: false });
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
  }, [hydrateAccountBackup]);

  const scanFolder = useCallback(
    async (folderUrlOrId, tokenOverride = null) => {
      const token = tokenOverride || tokenRef.current;
      if (!token) {
        setAuthNotice('Tap "Refresh Drive Access" to browse Google Drive files.');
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
        if (userRef.current?.uid) {
          saveAccountVault(userRef.current.uid, snapshotAllStudyData({ ...storeRef.current, folderId: targetFolderId, catalog }));
        }
        setScanStatus('done');
        setScanProgress('');
        return catalog;
      } catch (err) {
        handleApiError(err, 'scan');
        return null;
      }
    },
    [handleApiError, updateStore]
  );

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

      await hydrateAccountBackup(authedUser, { isFreshLogin: true });

      if (!storeRef.current.catalog && token) {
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
  }, [hydrateAccountBackup, scanFolder]);

  const refreshDriveAuth = useCallback(async () => {
    const email = userRef.current?.email || '';
    setIsLoggingIn(true);
    setAuthNotice('');
    try {
      const { user: authedUser, accessToken: token } = await refreshWorkspaceToken(email);
      const prevUid = userRef.current?.uid || '';
      setUser(authedUser);
      userRef.current = authedUser;
      setAccessToken(token);
      tokenRef.current = token;
      if (prevUid && authedUser.uid !== prevUid) {
        await hydrateAccountBackup(authedUser, { isFreshLogin: true });
      }
      return true;
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthNotice('Refresh cancelled. Your Firebase backup and local progress remain safe.');
      } else {
        setAuthNotice(err?.message || 'Could not refresh Google Drive access.');
      }
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, [hydrateAccountBackup]);

  const signOut = useCallback(async () => {
    const curUser = userRef.current;
    if (curUser?.uid) {
      saveAccountVault(curUser.uid, snapshotAllStudyData(storeRef.current));
    }

    await firebaseLogout();
    clearActiveStudyKeys();
    const blank = createDefaultWorkspaceStore();
    storeRef.current = blank;
    setStore(blank);

    setUser(null);
    userRef.current = null;
    setAccessToken(null);
    tokenRef.current = null;
    setLastBackupAt(null);
    setLastBackupType('');
    setLastBackupDateKey('');
    setAutoBackupDateKey('');
    autoBackupDateKeyRef.current = '';
    setLastBackupStats(null);
    setSyncStatus('idle');
    setSyncError('');
    setAuthNotice('');
  }, []);

  const persistLocalVaultNow = useCallback(() => {
    if (userRef.current?.uid) {
      saveAccountVault(userRef.current.uid, snapshotAllStudyData(storeRef.current));
    }
  }, []);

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
      persistLocalVaultNow();
    },
    [persistLocalVaultNow, updateStore]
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
      persistLocalVaultNow();
      return normalized;
    },
    [persistLocalVaultNow, updateStore]
  );

  const deleteNote = useCallback(
    (noteId) => {
      updateStore((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId)
      }));
      persistLocalVaultNow();
    },
    [persistLocalVaultNow, updateStore]
  );

  const toggleDriveBookmark = useCallback(
    (file) => {
      if (!file?.id) return false;
      let active = false;
      updateStore((prev) => {
        const exists = prev.driveBookmarks.some((b) => b.itemId === file.id);
        let nextBookmarks;
        if (exists) {
          nextBookmarks = prev.driveBookmarks.filter((b) => b.itemId === file.id);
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
      persistLocalVaultNow();
      return active;
    },
    [persistLocalVaultNow, updateStore]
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
      persistLocalVaultNow();
      return active;
    },
    [persistLocalVaultNow, updateStore]
  );

  const todayKey = getLocalDayKey();
  const backedUpToday = lastBackupDateKey === todayKey || autoBackupDateKey === todayKey;

  const value = {
    user,
    accessToken,
    isSignedIn: Boolean(user),
    isAuthenticated: Boolean(accessToken),
    needsDriveRefresh: Boolean(user && !accessToken),
    isOnline,
    isCheckingAuth,
    needsAuth: !user,
    isLoggingIn,
    authNotice,
    store,
    syncStatus,
    syncError,
    lastBackupAt,
    lastBackupType,
    lastBackupDateKey,
    autoBackupDateKey,
    autoBackupEnabled,
    backedUpToday,
    lastBackupStats,
    scanStatus,
    scanProgress,
    scanError,
    signIn,
    refreshDriveAuth,
    signOut,
    scanFolder,
    backupToFirebase,
    restoreFromFirebase,
    toggleAutoBackup,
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
