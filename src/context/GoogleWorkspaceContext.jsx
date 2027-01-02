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
  createDefaultWorkspaceStore,
  emitSyllabusStateChanged
} from '../utils/studyStore';
import { api } from '../utils/api';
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
  getLocalAutoBackupEnabled,
  setLocalAutoBackupEnabled,
  fetchFirebaseBackup,
  subscribeFirebaseBackup,
  saveFirebaseBackup,
  buildBackupStats
} from '../utils/firebaseBackup';
import { mergeStudySnapshots } from '../utils/mergeSnapshots';
import {
  captureAndSaveResumePosition,
  clearSessionResumeHandled,
  getResumePosition
} from '../utils/resumeTracker';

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
    return 'Cloud Firestore is temporarily unreachable. Your progress is saved locally and will sync live when connected.';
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
  const autoBackupEnabledRef = useRef(true);
  const autoBackupDateKeyRef = useRef('');
  const suppressNextSyncRef = useRef(false);
  const applyingRemoteRef = useRef(false);
  const hydratingUidRef = useRef('');
  const liveSyncTimerRef = useRef(null);
  const dirtyPendingRef = useRef(false);
  const lastRemoteSigRef = useRef('');
  const liveSyncInFlightRef = useRef(false);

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

  const applySnapshotAndState = useCallback((snapshot, uid, options = {}) => {
    const prevApplying = applyingRemoteRef.current;
    applyingRemoteRef.current = true;
    suppressNextSyncRef.current = true;
    try {
      applyStudySnapshot(snapshot, uid, options);
      const nextWs = {
        ...createDefaultWorkspaceStore(),
        ...(snapshot?.workspaceStore || {})
      };
      storeRef.current = nextWs;
      setStore(nextWs);
      saveWorkspaceStore(nextWs);
      saveAccountVault(uid, snapshot);
    } finally {
      suppressNextSyncRef.current = false;
      applyingRemoteRef.current = prevApplying;
    }
  }, []);

  const syncSyllabusBridge = useCallback(async (uid, syllabusState) => {
    try {
      const mergedSyllabus = await api.syncSyllabusState(syllabusState || null);
      if (mergedSyllabus && typeof mergedSyllabus === 'object') {
        const prevApplying = applyingRemoteRef.current;
        applyingRemoteRef.current = true;
        try {
          if (uid) {
            saveAccountVault(uid, snapshotAllStudyData(storeRef.current));
          }
          emitSyllabusStateChanged('restore');
        } finally {
          applyingRemoteRef.current = prevApplying;
        }
        return mergedSyllabus;
      }
    } catch {
      // Non-fatal on static hosts or offline sessions
    }
    return null;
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

  const computeSnapshotSig = useCallback((snap) => {
    try {
      const pruneObj = (m, maxDays) => {
        if (!m || typeof m !== 'object') return {};
        const keys = Object.keys(m).sort();
        const slice = keys.length <= maxDays ? keys : keys.slice(-maxDays);
        const out = {};
        for (const k of slice) out[k] = m[k];
        return out;
      };
      const canonical = (val) => {
        if (val === undefined || val === null) return null;
        if (typeof val !== 'object') return val;
        if (Array.isArray(val)) return val.map(canonical);
        const sorted = {};
        for (const k of Object.keys(val).sort()) {
          if (val[k] !== undefined) sorted[k] = canonical(val[k]);
        }
        return sorted;
      };

      const ws = snap?.workspaceStore || {};
      const sp = snap?.smartPlan || {};
      const rawNotif = sp.notifications && typeof sp.notifications === 'object' ? { ...sp.notifications } : null;
      if (rawNotif) {
        // Ignore pure heartbeat timestamp so clicking around never triggers an unnecessary cloud write
        delete rawNotif.lastActivityAt;
        rawNotif.pyqDoneByDate = pruneObj(rawNotif.pyqDoneByDate, 14);
        rawNotif.firedKeysByDate = pruneObj(rawNotif.firedKeysByDate, 14);
        rawNotif.inbox = Array.isArray(rawNotif.inbox) ? rawNotif.inbox.slice(0, 120) : [];
      }
      const rawMon = sp.studyMonitor && typeof sp.studyMonitor === 'object' ? { ...sp.studyMonitor } : null;
      if (rawMon) {
        if (rawMon.activeSession && typeof rawMon.activeSession === 'object') {
          const sesCopy = { ...rawMon.activeSession };
          delete sesCopy.lastTickAt;
          rawMon.activeSession = sesCopy;
        }
        rawMon.completedSessions = Array.isArray(rawMon.completedSessions) ? rawMon.completedSessions.slice(0, 40) : [];
        rawMon.wellbeingByDate = pruneObj(rawMon.wellbeingByDate, 21);
      }
      const rawExt = sp.studyExtras && typeof sp.studyExtras === 'object' ? { ...sp.studyExtras } : null;
      if (rawExt) {
        rawExt.traps = Array.isArray(rawExt.traps) ? rawExt.traps.slice(0, 300) : [];
        rawExt.importedPyqs = Array.isArray(rawExt.importedPyqs) ? rawExt.importedPyqs.slice(0, 600) : [];
      }
      const normPlan = {
        durationMin: Number(sp.durationMin || 20),
        completedByDate: pruneObj(sp.completedByDate, 14),
        ...(sp.officeAttendance ? { officeAttendance: sp.officeAttendance } : {}),
        ...(rawNotif ? { notifications: rawNotif } : {}),
        ...(rawMon ? { studyMonitor: rawMon } : {}),
        ...(rawExt ? { studyExtras: rawExt } : {}),
        ...(sp.auLinkBookmarks ? { auLinkBookmarks: sp.auLinkBookmarks } : {}),
        ...(sp.lastResumePosition?.route
          ? { lastResumePosition: { route: sp.lastResumePosition.route, anchorId: sp.lastResumePosition.anchorId || '' } }
          : {})
      };
      const slim = {
        wsNotes: ws.notes || [],
        wsRead: ws.readingProgress || {},
        wsBm: ws.driveBookmarks || [],
        wsRev: ws.driveRevision || [],
        syl: snap?.syllabusLocalState || null,
        extPyq: snap?.extraPyqProgress || {},
        yct: snap?.yctProgress || {},
        yctN: snap?.yctNotesProgress || {},
        vid: snap?.videoProgress || {},
        evid: snap?.extraVideoProgress || {},
        mis: {
          items: snap?.mistakes?.items || {},
          removedKeys: snap?.mistakes?.removedKeys || {}
        },
        goals: snap?.goals || {},
        plan: normPlan,
        theme: snap?.theme || 'light'
      };
      return JSON.stringify(canonical(slim));
    } catch {
      return '';
    }
  }, []);

  /**
   * Whole-app sync to Firebase Firestore — supports live real-time sync and manual force sync.
   */
  const backupToFirebase = useCallback(
    async ({ isLiveSync = false } = {}) => {
      const currentUser = userRef.current;
      if (!currentUser?.uid) {
        throw new Error('Please sign in with Google to sync with Firebase.');
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        dirtyPendingRef.current = true;
        const msg = 'You are offline. Changes are saved locally and will sync live when connected.';
        setSyncStatus('local_saved');
        setSyncError(msg);
        if (isLiveSync) return null;
        throw new Error(msg);
      }

      const snapshot = snapshotAllStudyData(storeRef.current);
      saveAccountVault(currentUser.uid, snapshot);

      const sig = computeSnapshotSig(snapshot);
      if (isLiveSync && sig && sig === lastRemoteSigRef.current) {
        dirtyPendingRef.current = false;
        setSyncStatus('live');
        return null;
      }

      if (isLiveSync && liveSyncInFlightRef.current) {
        dirtyPendingRef.current = true;
        return null;
      }

      liveSyncInFlightRef.current = true;
      let saveFailed = false;
      try {
        // Ensure any progress stored in server SQLite is mirrored into localStorage before snapshotting
        await syncSyllabusBridge(currentUser.uid, snapshot.syllabusLocalState);

        const freshSnapshot = snapshotAllStudyData(storeRef.current);
        saveAccountVault(currentUser.uid, freshSnapshot);
        const freshSig = computeSnapshotSig(freshSnapshot);
        if (isLiveSync && freshSig && freshSig === lastRemoteSigRef.current) {
          dirtyPendingRef.current = false;
          setSyncStatus('live');
          return null;
        }

        setSyncStatus('syncing');
        setSyncError('');
        const result = await saveFirebaseBackup({
          uid: currentUser.uid,
          snapshot: freshSnapshot,
          backupType: isLiveSync ? 'live' : 'manual',
          autoBackupEnabled: autoBackupEnabledRef.current,
          existingAutoBackupDateKey: autoBackupDateKeyRef.current
        });

        dirtyPendingRef.current = false;
        lastRemoteSigRef.current = freshSig;
        setLastBackupAt(result.updatedAt);
        setLastBackupType(result.backupType);
        setLastBackupDateKey(result.backupDateKey);
        setAutoBackupDateKey(result.autoBackupDateKey);
        autoBackupDateKeyRef.current = result.autoBackupDateKey;
        setLastBackupStats(result.stats);
        updateStore((prev) => ({ ...prev, lastSyncedAt: result.updatedAt }));
        setSyncStatus(autoBackupEnabledRef.current ? 'live' : 'synced');
        return result;
      } catch (err) {
        saveFailed = true;
        dirtyPendingRef.current = true;
        const friendly = normalizeFirebaseErrorMessage(err);
        setSyncStatus('error');
        setSyncError(friendly);
        if (!isLiveSync) throw new Error(friendly);
        return null;
      } finally {
        liveSyncInFlightRef.current = false;
        // Re-flush only if another edit arrived while this upload was in flight (not in a loop after a failed save)
        if (
          !saveFailed &&
          dirtyPendingRef.current &&
          userRef.current?.uid &&
          autoBackupEnabledRef.current &&
          (typeof navigator === 'undefined' || navigator.onLine)
        ) {
          if (liveSyncTimerRef.current) clearTimeout(liveSyncTimerRef.current);
          liveSyncTimerRef.current = setTimeout(() => {
            liveSyncTimerRef.current = null;
            if (userRef.current?.uid && autoBackupEnabledRef.current && dirtyPendingRef.current) {
              backupToFirebase({ isLiveSync: true }).catch(() => {});
            }
          }, 1200);
        }
      }
    },
    [computeSnapshotSig, syncSyllabusBridge, updateStore]
  );

  /**
   * Schedules a debounced live push to Firebase Firestore (2s debounce to batch rapid edits).
   */
  const scheduleLiveSync = useCallback(
    (delayMs = 2000) => {
      const currentUser = userRef.current;
      if (!currentUser?.uid) return;
      if (!autoBackupEnabledRef.current) {
        dirtyPendingRef.current = true;
        setSyncStatus('local_saved');
        return;
      }
      dirtyPendingRef.current = true;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('local_saved');
        return;
      }
      if (liveSyncTimerRef.current) clearTimeout(liveSyncTimerRef.current);
      liveSyncTimerRef.current = setTimeout(() => {
        liveSyncTimerRef.current = null;
        if (userRef.current?.uid && autoBackupEnabledRef.current) {
          backupToFirebase({ isLiveSync: true }).catch(() => {});
        }
      }, delayMs);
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
          applySnapshotAndState(localVault, authedUser.uid, {
            isAccountChange: Boolean(prevUid && prevUid !== authedUser.uid)
          });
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
          setLastBackupType(remote.backupType || 'live');
          setLastBackupDateKey(remote.backupDateKey || '');
          setAutoBackupDateKey(remote.autoBackupDateKey || '');
          autoBackupDateKeyRef.current = remote.autoBackupDateKey || '';
          setAutoBackupEnabled(remote.autoBackupEnabled !== false);
          autoBackupEnabledRef.current = remote.autoBackupEnabled !== false;
          setLocalAutoBackupEnabled(authedUser.uid, remote.autoBackupEnabled !== false);
          setLastBackupStats(remote.stats || buildBackupStats(remote.snapshot));

          const currentSnap = snapshotAllStudyData(storeRef.current);
          const mergedSnap = mergeStudySnapshots(currentSnap, remote.snapshot);
          const remoteSig = computeSnapshotSig(remote.snapshot);
          lastRemoteSigRef.current = remoteSig;

          applyingRemoteRef.current = true;
          try {
            applySnapshotAndState(mergedSnap, authedUser.uid, { isAccountChange: false });
          } finally {
            applyingRemoteRef.current = false;
          }
          // Bridge merged syllabus progress (e.g. completed topics) straight into server SQLite acc_* tables
          const bridgedSyllabus = await syncSyllabusBridge(authedUser.uid, mergedSnap.syllabusLocalState);
          const finalSnap = bridgedSyllabus
            ? { ...mergedSnap, syllabusLocalState: bridgedSyllabus }
            : mergedSnap;
          const finalSig = computeSnapshotSig(finalSnap);
          saveAccountVault(authedUser.uid, finalSnap);
          setLastBackupStats(buildBackupStats(finalSnap));

          // If this device (local or SQLite) has extra unique activity that cloud didn't have, push merged state live!
          if (finalSig && finalSig !== remoteSig && autoBackupEnabledRef.current) {
            scheduleLiveSync(1200);
          } else {
            setSyncStatus(autoBackupEnabledRef.current ? 'live' : 'synced');
          }
        } else {
          // Brand-new account in Firebase: bridge any existing SQLite/local progress and push live once
          const initialSnap = snapshotAllStudyData(storeRef.current);
          const bridgedSyllabus = await syncSyllabusBridge(authedUser.uid, initialSnap.syllabusLocalState);
          const finalSnap = bridgedSyllabus
            ? { ...initialSnap, syllabusLocalState: bridgedSyllabus }
            : initialSnap;
          setSyncStatus('local_saved');
          if (hasAnyStudyData(finalSnap) && enabledPref) {
            scheduleLiveSync(1200);
          }
        }

        // After sign-in / vault hydration finishes, auto-open & scroll to the exact saved paragraph/question
        if (isFreshLogin && typeof window !== 'undefined') {
          const resumePos = getResumePosition();
          if (resumePos && (resumePos.route !== '/' || resumePos.scrollY > 140 || resumePos.anchorId)) {
            window.dispatchEvent(new CustomEvent('ae-eee-restore-resume', { detail: { ...resumePos, force: true } }));
          }
        }
      } finally {
        hydratingUidRef.current = '';
      }
    },
    [applySnapshotAndState, computeSnapshotSig, scheduleLiveSync, syncSyllabusBridge]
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
      applySnapshotAndState(mergedSnap, currentUser.uid, { isAccountChange: false });
      const bridgedSyllabus = await syncSyllabusBridge(currentUser.uid, mergedSnap.syllabusLocalState);
      const finalSnap = bridgedSyllabus
        ? { ...mergedSnap, syllabusLocalState: bridgedSyllabus }
        : mergedSnap;
      saveAccountVault(currentUser.uid, finalSnap);
      lastRemoteSigRef.current = computeSnapshotSig(remote.snapshot);
      setLastBackupAt(remote.updatedAt);
      setLastBackupType(remote.backupType || 'manual');
      setLastBackupDateKey(remote.backupDateKey || '');
      setAutoBackupDateKey(remote.autoBackupDateKey || '');
      autoBackupDateKeyRef.current = remote.autoBackupDateKey || '';
      setLastBackupStats(buildBackupStats(finalSnap));
      setSyncStatus('synced');
      return remote;
    } catch (err) {
      const friendly = normalizeFirebaseErrorMessage(err);
      setSyncStatus('error');
      setSyncError(friendly);
      throw new Error(friendly);
    }
  }, [applySnapshotAndState, computeSnapshotSig, syncSyllabusBridge]);

  const toggleAutoBackup = useCallback(() => {
    const currentUser = userRef.current;
    setAutoBackupEnabled((prev) => {
      const next = !prev;
      autoBackupEnabledRef.current = next;
      if (currentUser?.uid) setLocalAutoBackupEnabled(currentUser.uid, next);
      if (next && dirtyPendingRef.current) {
        scheduleLiveSync(800);
      } else if (next) {
        setSyncStatus('live');
      } else {
        setSyncStatus('local_saved');
      }
      return next;
    });
  }, [scheduleLiveSync]);

  // Real-time live multi-device listener via Firestore onSnapshot (merges remote changes non-destructively)
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || !autoBackupEnabled) return undefined;
    const unsubscribe = subscribeFirebaseBackup(
      uid,
      (remote) => {
        if (!remote || !remote.snapshot) return;
        const remoteSig = computeSnapshotSig(remote.snapshot);
        if (remoteSig && remoteSig === lastRemoteSigRef.current) return;

        lastRemoteSigRef.current = remoteSig;
        const currentSnap = snapshotAllStudyData(storeRef.current);
        const mergedSnap = mergeStudySnapshots(currentSnap, remote.snapshot);
        const mergedSig = computeSnapshotSig(mergedSnap);

        applyingRemoteRef.current = true;
        try {
          applySnapshotAndState(mergedSnap, uid, { isAccountChange: false });
        } finally {
          applyingRemoteRef.current = false;
        }
        // Push incoming remote syllabus progress into server SQLite so /api/dashboard stays in lockstep
        syncSyllabusBridge(uid, mergedSnap.syllabusLocalState).then((bridgedSyllabus) => {
          const finalSnap = bridgedSyllabus
            ? { ...mergedSnap, syllabusLocalState: bridgedSyllabus }
            : mergedSnap;
          saveAccountVault(uid, finalSnap);
          setLastBackupStats(buildBackupStats(finalSnap));
          const finalSig = computeSnapshotSig(finalSnap);
          if (finalSig && finalSig !== remoteSig && autoBackupEnabledRef.current) {
            scheduleLiveSync(1500);
          } else {
            setSyncStatus('live');
          }
        }).catch(() => {});
        saveAccountVault(uid, mergedSnap);
        setLastBackupAt(remote.updatedAt);
        setLastBackupType(remote.backupType || 'live');
        setLastBackupDateKey(remote.backupDateKey || '');
        setAutoBackupDateKey(remote.autoBackupDateKey || '');
        autoBackupDateKeyRef.current = remote.autoBackupDateKey || '';
        setLastBackupStats(buildBackupStats(mergedSnap));

        // If this device had unique local activity not yet in cloud, push the merged union back so ALL devices converge!
        if (mergedSig && mergedSig !== remoteSig && autoBackupEnabledRef.current) {
          scheduleLiveSync(1500);
        } else {
          setSyncStatus('live');
        }
      },
      (err) => {
        if (err?.code === 'OFFLINE') {
          setSyncStatus('local_saved');
        } else {
          setSyncError(normalizeFirebaseErrorMessage(err));
          setSyncStatus('error');
        }
      }
    );
    return () => {
      unsubscribe?.();
    };
  }, [user?.uid, autoBackupEnabled, applySnapshotAndState, computeSnapshotSig, scheduleLiveSync, syncSyllabusBridge]);

  // Track online/offline & foreground transitions so mobile browsers never drop pending live syncs
  useEffect(() => {
    const flushDirtyIfOnline = () => {
      if (
        userRef.current?.uid &&
        autoBackupEnabledRef.current &&
        dirtyPendingRef.current &&
        (typeof navigator === 'undefined' || navigator.onLine)
      ) {
        backupToFirebase({ isLiveSync: true }).catch(() => {});
      }
    };
    const handleOnline = () => {
      setIsOnline(true);
      flushDirtyIfOnline();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('local_saved');
    };
    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        flushDirtyIfOnline();
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', flushDirtyIfOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', flushDirtyIfOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [backupToFirebase]);

  // Save ALL local study edits immediately into this user's isolated local vault AND live-sync to Firebase (debounced).
  useEffect(() => {
    const onStateChanged = (event) => {
      if (event?.detail?.fromRestore || applyingRemoteRef.current) return;
      if (suppressNextSyncRef.current || event?.detail?.kind === 'restore') {
        suppressNextSyncRef.current = false;
        return;
      }
      const currentUser = userRef.current;
      if (!currentUser?.uid) return;
      const snap = snapshotAllStudyData(storeRef.current);
      saveAccountVault(currentUser.uid, snap);
      setLastBackupStats(buildBackupStats(snap));
      const nextSig = computeSnapshotSig(snap);
      if (nextSig && nextSig === lastRemoteSigRef.current) {
        return;
      }
      scheduleLiveSync(2000);
    };
    window.addEventListener('ae-eee-state-changed', onStateChanged);
    return () => {
      window.removeEventListener('ae-eee-state-changed', onStateChanged);
      if (liveSyncTimerRef.current) {
        clearTimeout(liveSyncTimerRef.current);
        liveSyncTimerRef.current = null;
      }
    };
  }, [computeSnapshotSig, scheduleLiveSync]);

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
    // Capture the exact paragraph or question currently on screen before signing out
    const lastPos = captureAndSaveResumePosition();
    if (curUser?.uid) {
      const snap = snapshotAllStudyData(storeRef.current);
      if (lastPos) {
        snap.smartPlan = { ...(snap.smartPlan || {}), lastResumePosition: lastPos };
      }
      saveAccountVault(curUser.uid, snap);
      if (typeof navigator !== 'undefined' && navigator.onLine && autoBackupEnabledRef.current) {
        try {
          await Promise.race([
            saveFirebaseBackup({
              uid: curUser.uid,
              snapshot: snap,
              backupType: 'live',
              autoBackupEnabled: autoBackupEnabledRef.current,
              existingAutoBackupDateKey: autoBackupDateKeyRef.current
            }),
            new Promise((resolve) => setTimeout(resolve, 1800))
          ]);
        } catch {
          // Best-effort sync on sign-out; local vault already holds the latest exact spot
        }
      }
    }

    clearSessionResumeHandled();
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
      scheduleLiveSync(2000);
    }
  }, [scheduleLiveSync]);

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
