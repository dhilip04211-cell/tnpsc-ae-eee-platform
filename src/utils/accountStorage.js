import {
  WORKSPACE_STORE_KEY,
  SYLLABUS_LOCAL_KEY,
  createDefaultWorkspaceStore,
  emitSyllabusStateChanged
} from './studyStore';
import { RESUME_POS_KEY } from './resumeTracker';

export const YCT_PROGRESS_KEY = 'ae_eee_yct1_progress_v1';
export const EXTRA_PYQ_PROGRESS_KEY = 'ae_eee_extra_pyq_progress_v1';
export const YCT_NOTES_KEY = 'ae_eee_yct_notes_v1';
export const VIDEO_PROGRESS_KEY = 'ae_eee_unit5_videos_v1';
export const EXTRA_VIDEO_PROGRESS_KEY = 'ae_eee_extra_videos_v1';
export const MISTAKES_KEY = 'ae_eee_mistakes_v1';
export const GOALS_KEY = 'ae_eee_goals_v1';
export const SMART_PLAN_KEY = 'ae_eee_smart_plan_v1';
export const NOTIF_BACKUP_KEY = 'ae_eee_study_notif_v1';
export const MONITOR_BACKUP_KEY = 'ae_eee_study_monitor_v1';
export const STUDY_EXTRAS_BACKUP_KEY = 'ae_eee_study_extras_v1';
export const AU_LINKS_BM_KEY = 'ae_eee_au_links_bm_v1';
export const THEME_KEY = 'ae_theme';

const ACTIVE_UID_KEY = 'ae_eee_active_uid_v1';
const VAULT_PREFIX = 'ae_eee_vault_v1:';

function readJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    if (val === null || val === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota limits
  }
}

export function getActiveAccountUid() {
  try {
    return localStorage.getItem(ACTIVE_UID_KEY) || '';
  } catch {
    return '';
  }
}

export function setActiveAccountUid(uid) {
  try {
    if (uid) localStorage.setItem(ACTIVE_UID_KEY, String(uid));
    else localStorage.removeItem(ACTIVE_UID_KEY);
  } catch {
    // ignore
  }
}

export function emitAccountSwitched(uid = '', meta = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('ae-eee-account-switched', {
        detail: {
          uid: String(uid || ''),
          at: Date.now(),
          ...meta
        }
      })
    );
  }
}

function emitAllDomainUpdates() {
  if (typeof window === 'undefined') return;
  const detail = { at: Date.now(), fromRestore: true };
  window.dispatchEvent(new CustomEvent('ae-eee-notif-updated', { detail }));
  window.dispatchEvent(new CustomEvent('ae-eee-monitor-updated', { detail }));
  window.dispatchEvent(new CustomEvent('ae-eee-extras-updated', { detail }));
  window.dispatchEvent(new CustomEvent('ae-eee-syllabus-changed', { detail }));
}

/**
 * Reads ALL study progress across every section of the app into one serializable snapshot.
 */
export function snapshotAllStudyData(workspaceStoreOverride = null) {
  const workspaceStore = workspaceStoreOverride || readJson(WORKSPACE_STORE_KEY, createDefaultWorkspaceStore());
  const syllabusLocalState = readJson(SYLLABUS_LOCAL_KEY, null);
  const extraPyqProgress = readJson(EXTRA_PYQ_PROGRESS_KEY, { attempts: {}, bookmarks: {}, revision: {} });
  const yctProgress = readJson(YCT_PROGRESS_KEY, { answers: {}, bookmarks: {} });
  const yctNotesProgress = readJson(YCT_NOTES_KEY, { readPages: {}, bookmarks: {} });
  const videoProgress = readJson(VIDEO_PROGRESS_KEY, {
    watchedScenes: {},
    completedLessons: {},
    lastLessonSlug: '',
    lastSceneIdx: 0
  });
  const extraVideoProgress = readJson(EXTRA_VIDEO_PROGRESS_KEY, {
    watchedScenes: {},
    completedLessons: {}
  });
  const mistakes = readJson(MISTAKES_KEY, { items: {} });
  const goals = readJson(GOALS_KEY, { dailyTarget: 25, examDate: '', log: {} });
  const smartPlan = readJson(SMART_PLAN_KEY, { durationMin: 20, completedByDate: {} });
  const studyNotif = readJson(NOTIF_BACKUP_KEY, null);
  const studyMonitor = readJson(MONITOR_BACKUP_KEY, null);
  const studyExtras = readJson(STUDY_EXTRAS_BACKUP_KEY, null);
  const auLinkBookmarks = readJson(AU_LINKS_BM_KEY, null);
  const lastResumePosition = readJson(RESUME_POS_KEY, null);
  let theme = 'light';
  try {
    theme = localStorage.getItem(THEME_KEY) || 'light';
  } catch {}

  return {
    version: 3,
    updatedAt: new Date().toISOString(),
    workspaceStore: {
      ...createDefaultWorkspaceStore(),
      ...(workspaceStore || {})
    },
    syllabusLocalState,
    extraPyqProgress: {
      attempts: extraPyqProgress?.attempts || {},
      bookmarks: extraPyqProgress?.bookmarks || {},
      revision: extraPyqProgress?.revision || {}
    },
    yctProgress: {
      answers: yctProgress?.answers || {},
      bookmarks: yctProgress?.bookmarks || {}
    },
    yctNotesProgress: {
      readPages: yctNotesProgress?.readPages || {},
      bookmarks: yctNotesProgress?.bookmarks || {},
      cheatMastery: yctNotesProgress?.cheatMastery || {}
    },
    videoProgress: {
      watchedScenes: videoProgress?.watchedScenes || {},
      completedLessons: videoProgress?.completedLessons || {},
      lastLessonSlug: videoProgress?.lastLessonSlug || '',
      lastSceneIdx: Number(videoProgress?.lastSceneIdx || 0)
    },
    extraVideoProgress: {
      watchedScenes: extraVideoProgress?.watchedScenes || {},
      completedLessons: extraVideoProgress?.completedLessons || {}
    },
    mistakes: {
      items: mistakes?.items || {},
      removedKeys: mistakes?.removedKeys || {}
    },
    goals: {
      dailyTarget: Number(goals?.dailyTarget || 25),
      examDate: String(goals?.examDate || ''),
      log: goals?.log || {}
    },
    smartPlan: {
      durationMin: Number(smartPlan?.durationMin || 20),
      completedByDate: smartPlan?.completedByDate && typeof smartPlan.completedByDate === 'object' ? smartPlan.completedByDate : {},
      ...(smartPlan?.officeAttendance && typeof smartPlan.officeAttendance === 'object'
        ? { officeAttendance: smartPlan.officeAttendance }
        : {}),
      ...(studyNotif && typeof studyNotif === 'object' ? { notifications: studyNotif } : {}),
      ...(studyMonitor && typeof studyMonitor === 'object' ? { studyMonitor } : {}),
      ...(studyExtras && typeof studyExtras === 'object' ? { studyExtras } : {}),
      ...(auLinkBookmarks && typeof auLinkBookmarks === 'object' ? { auLinkBookmarks } : {}),
      ...(lastResumePosition && typeof lastResumePosition === 'object' && lastResumePosition.route
        ? { lastResumePosition }
        : {})
    },
    theme: theme === 'dark' ? 'dark' : 'light'
  };
}

export function hasAnyStudyData(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false;
  const extraPyqDone = Object.keys(snapshot.extraPyqProgress?.attempts || {}).length;
  const extraPyqBm = Object.keys(snapshot.extraPyqProgress?.bookmarks || {}).length;
  const yctAns = Object.keys(snapshot.yctProgress?.answers || {}).length;
  const yctBm = Object.keys(snapshot.yctProgress?.bookmarks || {}).length;
  const notesRead = Object.keys(snapshot.yctNotesProgress?.readPages || {}).length;
  const notesBm = Object.keys(snapshot.yctNotesProgress?.bookmarks || {}).length;
  const cheatMarked = Object.keys(snapshot.yctNotesProgress?.cheatMastery || {}).length;
  const vids = Object.keys(snapshot.videoProgress?.watchedScenes || {}).length;
  const extraVids = Object.keys(snapshot.extraVideoProgress?.watchedScenes || {}).length;
  const mistakeCount = Object.keys(snapshot.mistakes?.items || {}).length;
  const sylAttempts = (snapshot.syllabusLocalState?.attempts || []).length;
  const sylProgress = Object.keys(snapshot.syllabusLocalState?.progress || {}).length;
  const driveReads = Object.keys(snapshot.workspaceStore?.readingProgress || {}).length;
  const driveNotes = (snapshot.workspaceStore?.notes || []).length;
  const driveBm = (snapshot.workspaceStore?.driveBookmarks || []).length;
  const auBm = Object.keys(snapshot.smartPlan?.auLinkBookmarks || {}).length;
  const traps = (snapshot.smartPlan?.studyExtras?.traps || []).length;
  const postMortems = Object.keys(snapshot.smartPlan?.studyExtras?.mockPostMortems || {}).length;
  const sessions = (snapshot.smartPlan?.studyMonitor?.completedSessions || []).length;
  const wbDays = Object.keys(snapshot.smartPlan?.studyMonitor?.wellbeingByDate || {}).length;
  const notifInbox = (snapshot.smartPlan?.notifications?.inbox || []).length;
  const notifPyqDays = Object.keys(snapshot.smartPlan?.notifications?.pyqDoneByDate || {}).length;
  const planDays = Object.keys(snapshot.smartPlan?.completedByDate || {}).length;
  return (
    extraPyqDone +
      extraPyqBm +
      yctAns +
      yctBm +
      notesRead +
      notesBm +
      cheatMarked +
      vids +
      extraVids +
      mistakeCount +
      sylAttempts +
      sylProgress +
      driveReads +
      driveNotes +
      driveBm +
      auBm +
      traps +
      postMortems +
      sessions +
      wbDays +
      notifInbox +
      notifPyqDays +
      planDays >
    0
  );
}

export function countSnapshotStats(snapshot) {
  return {
    yctDone: Object.keys(snapshot?.yctProgress?.answers || {}).length,
    yctNotesRead: Object.keys(snapshot?.yctNotesProgress?.readPages || {}).length,
    videosWatched:
      Object.keys(snapshot?.videoProgress?.watchedScenes || {}).length +
      Object.keys(snapshot?.extraVideoProgress?.watchedScenes || {}).length,
    driveNotes: (snapshot?.workspaceStore?.notes || []).length,
    bookmarks:
      Object.keys(snapshot?.yctProgress?.bookmarks || {}).length +
      Object.keys(snapshot?.yctNotesProgress?.bookmarks || {}).length +
      (snapshot?.workspaceStore?.driveBookmarks || []).length +
      (snapshot?.syllabusLocalState?.bookmarks || []).length
  };
}

export function getSnapshotTimestamp(snapshot) {
  const t = snapshot?.updatedAt ? new Date(snapshot.updatedAt).getTime() : 0;
  return Number.isFinite(t) ? t : 0;
}

/**
 * Saves an isolated snapshot strictly under one Google Account UID in localStorage.
 */
export function saveAccountVault(uid, snapshot) {
  if (!uid || !snapshot) return;
  writeJson(`${VAULT_PREFIX}${uid}`, snapshot);
}

export function loadAccountVault(uid) {
  if (!uid) return null;
  return readJson(`${VAULT_PREFIX}${uid}`, null);
}

/**
 * Applies a full account snapshot to active working keys and notifies all open panels to reload.
 */
export function applyStudySnapshot(snapshot, uid = '', options = {}) {
  const prevUid = getActiveAccountUid();
  const nextUid = String(uid || '');
  const isAccountChange =
    typeof options?.isAccountChange === 'boolean'
      ? options.isAccountChange
      : Boolean(prevUid && nextUid && prevUid !== nextUid);
  const safe = snapshot || {};
  writeJson(WORKSPACE_STORE_KEY, {
    ...createDefaultWorkspaceStore(),
    ...(safe.workspaceStore || {})
  });
  if (safe.syllabusLocalState && typeof safe.syllabusLocalState === 'object') {
    writeJson(SYLLABUS_LOCAL_KEY, safe.syllabusLocalState);
  } else {
    localStorage.removeItem(SYLLABUS_LOCAL_KEY);
  }
  writeJson(EXTRA_PYQ_PROGRESS_KEY, {
    attempts: safe.extraPyqProgress?.attempts || {},
    bookmarks: safe.extraPyqProgress?.bookmarks || {},
    revision: safe.extraPyqProgress?.revision || {}
  });
  writeJson(YCT_PROGRESS_KEY, {
    answers: safe.yctProgress?.answers || {},
    bookmarks: safe.yctProgress?.bookmarks || {}
  });
  writeJson(YCT_NOTES_KEY, {
    readPages: safe.yctNotesProgress?.readPages || {},
    bookmarks: safe.yctNotesProgress?.bookmarks || {},
    cheatMastery: safe.yctNotesProgress?.cheatMastery || {}
  });
  writeJson(VIDEO_PROGRESS_KEY, {
    watchedScenes: safe.videoProgress?.watchedScenes || {},
    completedLessons: safe.videoProgress?.completedLessons || {},
    lastLessonSlug: safe.videoProgress?.lastLessonSlug || '',
    lastSceneIdx: Number(safe.videoProgress?.lastSceneIdx || 0)
  });
  writeJson(EXTRA_VIDEO_PROGRESS_KEY, {
    watchedScenes: safe.extraVideoProgress?.watchedScenes || {},
    completedLessons: safe.extraVideoProgress?.completedLessons || {}
  });
  writeJson(MISTAKES_KEY, {
    items: safe.mistakes?.items || {},
    removedKeys: safe.mistakes?.removedKeys || {}
  });
  writeJson(GOALS_KEY, {
    dailyTarget: Number(safe.goals?.dailyTarget || 25),
    examDate: String(safe.goals?.examDate || ''),
    log: safe.goals?.log || {}
  });
  if (safe.smartPlan && typeof safe.smartPlan === 'object') {
    writeJson(SMART_PLAN_KEY, {
      durationMin: Number(safe.smartPlan.durationMin || 20),
      completedByDate: safe.smartPlan.completedByDate || {},
      ...(safe.smartPlan.officeAttendance && typeof safe.smartPlan.officeAttendance === 'object'
        ? { officeAttendance: safe.smartPlan.officeAttendance }
        : {})
    });
    if (safe.smartPlan.notifications && typeof safe.smartPlan.notifications === 'object') {
      writeJson(NOTIF_BACKUP_KEY, safe.smartPlan.notifications);
    }
    if (safe.smartPlan.studyMonitor && typeof safe.smartPlan.studyMonitor === 'object') {
      writeJson(MONITOR_BACKUP_KEY, safe.smartPlan.studyMonitor);
    }
    if (safe.smartPlan.studyExtras && typeof safe.smartPlan.studyExtras === 'object') {
      writeJson(STUDY_EXTRAS_BACKUP_KEY, safe.smartPlan.studyExtras);
    }
    if (safe.smartPlan.auLinkBookmarks && typeof safe.smartPlan.auLinkBookmarks === 'object') {
      writeJson(AU_LINKS_BM_KEY, safe.smartPlan.auLinkBookmarks);
    }
    if (safe.smartPlan.lastResumePosition && typeof safe.smartPlan.lastResumePosition === 'object' && safe.smartPlan.lastResumePosition.route) {
      const localPos = readJson(RESUME_POS_KEY, null);
      const localMs = localPos?.updatedAt ? new Date(localPos.updatedAt).getTime() : 0;
      const remoteMs = safe.smartPlan.lastResumePosition.updatedAt
        ? new Date(safe.smartPlan.lastResumePosition.updatedAt).getTime()
        : 0;
      if (!localPos || remoteMs >= localMs) {
        writeJson(RESUME_POS_KEY, safe.smartPlan.lastResumePosition);
      }
    }
  }
  if (safe.theme === 'dark' || safe.theme === 'light') {
    try {
      localStorage.setItem(THEME_KEY, safe.theme);
      document.documentElement.setAttribute('data-theme', safe.theme);
    } catch {}
  }

  emitSyllabusStateChanged('restore');
  emitAllDomainUpdates();
  emitAccountSwitched(nextUid, { prevUid, isAccountChange });
}

/**
 * Resets active working keys on sign-out so the next Google account starts isolated.
 * (The signed-out account's vault remains safely saved under VAULT_PREFIX + uid AND in Firebase Firestore.)
 */
export function clearActiveStudyKeys() {
  writeJson(WORKSPACE_STORE_KEY, createDefaultWorkspaceStore());
  localStorage.removeItem(SYLLABUS_LOCAL_KEY);
  localStorage.removeItem(EXTRA_PYQ_PROGRESS_KEY);
  localStorage.removeItem(YCT_PROGRESS_KEY);
  localStorage.removeItem(YCT_NOTES_KEY);
  localStorage.removeItem(VIDEO_PROGRESS_KEY);
  localStorage.removeItem(EXTRA_VIDEO_PROGRESS_KEY);
  localStorage.removeItem(MISTAKES_KEY);
  localStorage.removeItem(GOALS_KEY);
  localStorage.removeItem(SMART_PLAN_KEY);
  localStorage.removeItem(NOTIF_BACKUP_KEY);
  localStorage.removeItem(MONITOR_BACKUP_KEY);
  localStorage.removeItem(STUDY_EXTRAS_BACKUP_KEY);
  localStorage.removeItem(AU_LINKS_BM_KEY);
  localStorage.removeItem(RESUME_POS_KEY);
  const prevUid = getActiveAccountUid();
  setActiveAccountUid('');
  emitSyllabusStateChanged('restore');
  emitAllDomainUpdates();
  emitAccountSwitched('', { prevUid, isAccountChange: true });
}
