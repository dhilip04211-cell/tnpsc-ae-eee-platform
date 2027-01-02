import {
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  setDoc,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from './googleAuth';

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

const AUTO_DAY_PREFIX = 'ae_eee_fb_auto_day_v1:';
const AUTO_PREF_PREFIX = 'ae_eee_fb_auto_enabled_v1:';
const MAX_SAFE_DOC_BYTES = 900 * 1024; // Stay safely under Firestore 1 MiB limit

let connectionChecked = false;

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isOfflineOrUnavailableError(error) {
  const code = String(error?.code || '').toLowerCase();
  const msg = String(error?.message || error || '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('backend didn\'t respond') ||
    msg.includes('network error')
  );
}

function createOfflineError(originalError) {
  const err = new Error(
    originalError instanceof Error && originalError.message
      ? originalError.message
      : 'Cloud Firestore is temporarily unreachable because the client is offline.'
  );
  err.code = 'OFFLINE';
  return err;
}

function rethrowFirestoreOrOffline(error, operationType, path) {
  if (isOfflineOrUnavailableError(error)) {
    throw createOfflineError(error);
  }
  handleFirestoreError(error, operationType, path);
}

export async function testConnection() {
  if (connectionChecked) return;
  connectionChecked = true;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (isOfflineOrUnavailableError(error)) {
      console.warn('Cloud Firestore is temporarily unreachable; operating in local-first mode until connected.');
    }
  }
}

export function getLocalDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalAutoBackupDay(uid) {
  if (!uid) return '';
  try {
    return localStorage.getItem(`${AUTO_DAY_PREFIX}${uid}`) || '';
  } catch {
    return '';
  }
}

export function setLocalAutoBackupDay(uid, dayKey) {
  if (!uid) return;
  try {
    if (dayKey) localStorage.setItem(`${AUTO_DAY_PREFIX}${uid}`, dayKey);
    else localStorage.removeItem(`${AUTO_DAY_PREFIX}${uid}`);
  } catch {
    // ignore storage errors
  }
}

export function getLocalAutoBackupEnabled(uid) {
  if (!uid) return true;
  try {
    const raw = localStorage.getItem(`${AUTO_PREF_PREFIX}${uid}`);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setLocalAutoBackupEnabled(uid, enabled) {
  if (!uid) return;
  try {
    localStorage.setItem(`${AUTO_PREF_PREFIX}${uid}`, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

/**
 * Recursively strips undefined values so Firestore receives clean native Maps & Lists.
 */
export function sanitizeForFirestore(val) {
  if (val === undefined) return null;
  if (val === null) return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val === 'string' || typeof val === 'boolean') return val;
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeForFirestore(item));
  }
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (v === undefined) continue;
      out[k] = sanitizeForFirestore(v);
    }
    return out;
  }
  return String(val);
}

export function buildBackupStats(snapshot) {
  return {
    yctDone: Object.keys(snapshot?.yctProgress?.answers || {}).length,
    extraPyqDone: Object.keys(snapshot?.extraPyqProgress?.attempts || {}).length,
    yctNotesRead: Object.keys(snapshot?.yctNotesProgress?.readPages || {}).length,
    videosWatched:
      Object.keys(snapshot?.videoProgress?.watchedScenes || {}).length +
      Object.keys(snapshot?.extraVideoProgress?.watchedScenes || {}).length,
    mistakesCount: Object.keys(snapshot?.mistakes?.items || {}).length,
    driveNotes: (snapshot?.workspaceStore?.notes || []).length,
    bookmarks:
      Object.keys(snapshot?.yctProgress?.bookmarks || {}).length +
      Object.keys(snapshot?.yctNotesProgress?.bookmarks || {}).length +
      Object.keys(snapshot?.extraPyqProgress?.bookmarks || {}).length +
      Object.keys(snapshot?.smartPlan?.auLinkBookmarks || {}).length +
      (snapshot?.workspaceStore?.driveBookmarks || []).length +
      (snapshot?.syllabusLocalState?.bookmarks || []).length,
    attempts: (snapshot?.syllabusLocalState?.attempts || []).length,
    readFiles: Object.keys(snapshot?.workspaceStore?.readingProgress || {}).length
  };
}

function estimateBytes(obj) {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return 0;
  }
}

function toIsoString(ts) {
  if (!ts) return null;
  if (typeof ts === 'string') return ts;
  if (typeof ts.toDate === 'function') {
    try {
      return ts.toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

export async function fetchFirebaseBackup(uid, { includeCatalog = true } = {}) {
  if (!uid) return null;
  const backupPath = `users/${uid}/backups/latest`;
  let snap;
  try {
    snap = await getDoc(doc(db, 'users', uid, 'backups', 'latest'));
  } catch (error) {
    rethrowFirestoreOrOffline(error, OperationType.GET, backupPath);
  }
  if (!snap || !snap.exists()) return null;

  const raw = snap.data();
  let catalog = null;
  if (includeCatalog) {
    const catPath = `users/${uid}/backups/catalog`;
    try {
      const catSnap = await getDoc(doc(db, 'users', uid, 'backups', 'catalog'));
      if (catSnap.exists()) {
        catalog = catSnap.data()?.catalog || null;
      }
    } catch (error) {
      // Optional catalog doc; surface structured error only for permission issues
      console.warn('Could not read Drive catalog backup:', catPath, error?.message || error);
    }
  }

  const data = raw.data && typeof raw.data === 'object' ? { ...raw.data } : null;
  if (data && catalog) {
    data.workspaceStore = {
      ...(data.workspaceStore || {}),
      catalog
    };
  }

  return {
    exists: true,
    ownerId: raw.ownerId,
    version: raw.version || 3,
    backupType: raw.backupType || 'manual',
    backupDateKey: raw.backupDateKey || '',
    autoBackupDateKey: raw.autoBackupDateKey || '',
    autoBackupEnabled: raw.autoBackupEnabled !== false,
    stats: raw.stats || {},
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt) || raw.data?.updatedAt || null,
    snapshot: data
  };
}

/**
 * Subscribes in real time to the user's cloud sync document for live multi-device updates.
 * Skips local pending writes so we never echo-loop our own changes.
 */
export function subscribeFirebaseBackup(uid, onUpdate, onError) {
  if (!uid) return () => {};
  const backupPath = `users/${uid}/backups/latest`;
  const backupRef = doc(db, 'users', uid, 'backups', 'latest');
  return onSnapshot(
    backupRef,
    (snap) => {
      if (snap.metadata?.hasPendingWrites) return;
      if (!snap.exists()) {
        onUpdate?.(null);
        return;
      }
      const raw = snap.data();
      onUpdate?.({
        exists: true,
        ownerId: raw.ownerId,
        version: raw.version || 3,
        backupType: raw.backupType || 'live',
        backupDateKey: raw.backupDateKey || '',
        autoBackupDateKey: raw.autoBackupDateKey || '',
        autoBackupEnabled: raw.autoBackupEnabled !== false,
        stats: raw.stats || {},
        createdAt: toIsoString(raw.createdAt),
        updatedAt: toIsoString(raw.updatedAt) || raw.data?.updatedAt || null,
        snapshot: raw.data && typeof raw.data === 'object' ? { ...raw.data } : null
      });
    },
    (error) => {
      if (isOfflineOrUnavailableError(error)) {
        onError?.(createOfflineError(error));
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, backupPath);
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

/**
 * Writes the whole-app study snapshot to Firebase Firestore.
 * Supports `live` (debounced real-time multi-device sync) and `manual`.
 */
export async function saveFirebaseBackup({
  uid,
  snapshot,
  backupType = 'live',
  autoBackupEnabled = true,
  existingAutoBackupDateKey = ''
}) {
  if (!uid || !snapshot) {
    throw new Error('Sign in with Google before syncing to Firebase.');
  }
  const todayKey = getLocalDayKey();
  const safeBackupType =
    backupType === 'manual' ? 'manual' : backupType === 'auto_daily' ? 'auto_daily' : 'live';
  const nextAutoDay =
    safeBackupType === 'auto_daily' ? todayKey : existingAutoBackupDateKey || getLocalAutoBackupDay(uid) || '';

  // Keep Drive catalog in its own document so the main study backup stays small and fast
  const rawWs = snapshot.workspaceStore || {};
  const catalogToSave = rawWs.catalog || null;
  const slimWs = {
    folderId: rawWs.folderId || '',
    readingProgress: rawWs.readingProgress || {},
    notes: Array.isArray(rawWs.notes) ? rawWs.notes : [],
    driveBookmarks: Array.isArray(rawWs.driveBookmarks) ? rawWs.driveBookmarks : [],
    driveRevision: Array.isArray(rawWs.driveRevision) ? rawWs.driveRevision : [],
    lastSyncedAt: new Date().toISOString()
  };

  const payloadData = sanitizeForFirestore({
    version: 3,
    updatedAt: new Date().toISOString(),
    workspaceStore: slimWs,
    syllabusLocalState: snapshot.syllabusLocalState || null,
    extraPyqProgress: snapshot.extraPyqProgress || { attempts: {}, bookmarks: {}, revision: {} },
    yctProgress: snapshot.yctProgress || { answers: {}, bookmarks: {} },
    yctNotesProgress: snapshot.yctNotesProgress || { readPages: {}, bookmarks: {}, cheatMastery: {} },
    videoProgress: snapshot.videoProgress || {
      watchedScenes: {},
      completedLessons: {},
      lastLessonSlug: '',
      lastSceneIdx: 0
    },
    extraVideoProgress: snapshot.extraVideoProgress || {
      watchedScenes: {},
      completedLessons: {}
    },
    mistakes: snapshot.mistakes || { items: {} },
    goals: snapshot.goals || { dailyTarget: 25, examDate: '', log: {} },
    smartPlan: (() => {
      const sp = snapshot.smartPlan || {};
      const pruneMap = (m, maxDays) => {
        if (!m || typeof m !== 'object') return {};
        const keys = Object.keys(m).sort();
        if (keys.length <= maxDays) return m;
        const keep = {};
        keys.slice(-maxDays).forEach((k) => { keep[k] = m[k]; });
        return keep;
      };
      const out = {
        durationMin: Number(sp.durationMin || 20),
        completedByDate: pruneMap(sp.completedByDate || {}, 14)
      };
      if (sp.officeAttendance && typeof sp.officeAttendance === 'object') {
        out.officeAttendance = sp.officeAttendance;
      }
      if (sp.notifications && typeof sp.notifications === 'object') {
        out.notifications = {
          ...sp.notifications,
          pyqDoneByDate: pruneMap(sp.notifications.pyqDoneByDate, 14),
          firedKeysByDate: pruneMap(sp.notifications.firedKeysByDate, 14),
          inbox: Array.isArray(sp.notifications.inbox) ? sp.notifications.inbox.slice(0, 120) : []
        };
      }
      if (sp.studyMonitor && typeof sp.studyMonitor === 'object') {
        out.studyMonitor = {
          ...sp.studyMonitor,
          completedSessions: Array.isArray(sp.studyMonitor.completedSessions)
            ? sp.studyMonitor.completedSessions.slice(0, 40)
            : [],
          wellbeingByDate: pruneMap(sp.studyMonitor.wellbeingByDate, 21)
        };
      }
      if (sp.studyExtras && typeof sp.studyExtras === 'object') {
        out.studyExtras = {
          ...sp.studyExtras,
          traps: Array.isArray(sp.studyExtras.traps) ? sp.studyExtras.traps.slice(0, 300) : [],
          importedPyqs: Array.isArray(sp.studyExtras.importedPyqs) ? sp.studyExtras.importedPyqs.slice(0, 600) : []
        };
      }
      if (sp.auLinkBookmarks && typeof sp.auLinkBookmarks === 'object') {
        out.auLinkBookmarks = sp.auLinkBookmarks;
      }
      if (sp.lastResumePosition && typeof sp.lastResumePosition === 'object' && sp.lastResumePosition.route) {
        out.lastResumePosition = sp.lastResumePosition;
      }
      return out;
    })(),
    theme: snapshot.theme === 'dark' ? 'dark' : 'light'
  });

  const stats = buildBackupStats({ ...snapshot, workspaceStore: slimWs });

  const backupSize = estimateBytes(payloadData);
  if (backupSize > MAX_SAFE_DOC_BYTES) {
    throw new Error(
      `Backup size (${Math.round(backupSize / 1024)} KB) exceeds the safe 900 KB Firestore document limit. Export a JSON backup or clear old attempts.`
    );
  }

  const backupRef = doc(db, 'users', uid, 'backups', 'latest');
  const backupPath = `users/${uid}/backups/latest`;

  let existingSnap = null;
  try {
    existingSnap = await getDoc(backupRef);
  } catch (error) {
    rethrowFirestoreOrOffline(error, OperationType.GET, backupPath);
  }

  if (existingSnap && existingSnap.exists()) {
    try {
      await updateDoc(backupRef, {
        version: 3,
        backupType: safeBackupType,
        backupDateKey: todayKey,
        autoBackupDateKey: nextAutoDay,
        autoBackupEnabled: Boolean(autoBackupEnabled),
        stats,
        data: payloadData,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      rethrowFirestoreOrOffline(error, OperationType.UPDATE, backupPath);
    }
  } else {
    try {
      await setDoc(backupRef, {
        ownerId: uid,
        version: 3,
        backupType: safeBackupType,
        backupDateKey: todayKey,
        autoBackupDateKey: nextAutoDay,
        autoBackupEnabled: Boolean(autoBackupEnabled),
        stats,
        data: payloadData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      rethrowFirestoreOrOffline(error, OperationType.CREATE, backupPath);
    }
  }

  // Save optional Drive catalog separately when present and safely sized
  if (catalogToSave && typeof catalogToSave === 'object') {
    const cleanCatalog = sanitizeForFirestore(catalogToSave);
    if (estimateBytes(cleanCatalog) <= MAX_SAFE_DOC_BYTES) {
      const catRef = doc(db, 'users', uid, 'backups', 'catalog');
      const catPath = `users/${uid}/backups/catalog`;
      try {
        const existingCat = await getDoc(catRef);
        if (existingCat.exists()) {
          await updateDoc(catRef, {
            catalog: cleanCatalog,
            updatedAt: serverTimestamp()
          });
        } else {
          await setDoc(catRef, {
            ownerId: uid,
            catalog: cleanCatalog,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      } catch (error) {
        // Don't fail the main study backup if the optional Drive catalog fails
        console.warn('Drive catalog backup skipped:', catPath, error?.message || error);
      }
    }
  }

  if (safeBackupType === 'auto_daily') {
    setLocalAutoBackupDay(uid, todayKey);
  }
  setLocalAutoBackupEnabled(uid, autoBackupEnabled);

  return {
    backupType: safeBackupType,
    backupDateKey: todayKey,
    autoBackupDateKey: nextAutoDay,
    autoBackupEnabled: Boolean(autoBackupEnabled),
    stats,
    updatedAt: new Date().toISOString(),
    sizeBytes: backupSize
  };
}
