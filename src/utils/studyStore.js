import { DEFAULT_DRIVE_FOLDER_ID } from './googleDrive';

export const WORKSPACE_STORE_KEY = 'ae_eee_workspace_store_v1';
export const SYLLABUS_LOCAL_KEY = 'tnpsc_ae_eee_local_state_v1';

export function createDefaultWorkspaceStore() {
  return {
    folderId: DEFAULT_DRIVE_FOLDER_ID,
    catalog: null, // { rootFolder, subjects, files, scannedAt }
    spreadsheetId: '',
    spreadsheetUrl: '',
    spreadsheetTitle: '',
    autoSyncEnabled: true,
    readingProgress: {}, // { [fileId]: { subject, category, fileName, lastPage, totalPages, percent, status, timeSeconds, lastReadAt } }
    notes: [], // [{ id, targetType, targetId, subject, page, title, content, updatedAt }]
    driveBookmarks: [], // [{ itemType: 'drive_file', itemId, label, subject, note, createdAt }]
    driveRevision: [], // [fileId]
    lastSyncedAt: null
  };
}

export function loadWorkspaceStore() {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORE_KEY);
    if (!raw) return createDefaultWorkspaceStore();
    const parsed = JSON.parse(raw);
    return {
      ...createDefaultWorkspaceStore(),
      ...parsed
    };
  } catch {
    return createDefaultWorkspaceStore();
  }
}

export function saveWorkspaceStore(store) {
  try {
    localStorage.setItem(WORKSPACE_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSyllabusLocalState() {
  try {
    const raw = localStorage.getItem(SYLLABUS_LOCAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSyllabusLocalState(state) {
  if (!state) return;
  try {
    localStorage.setItem(SYLLABUS_LOCAL_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function emitSyllabusStateChanged(kind = 'update') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-state-changed', { detail: { kind, at: Date.now() } }));
  }
}
