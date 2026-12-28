import { emitSyllabusStateChanged } from './studyStore';

export const NOTES_PROGRESS_KEY = 'ae_eee_yct_notes_v1';

// Valid statuses: '' (unread) | 'read' | 'revision' | 'mastered'
export const MASTERY_STATUSES = [
  { key: 'read', label: 'Read' },
  { key: 'revision', label: 'Needs Revision' },
  { key: 'mastered', label: 'Mastered' }
];

function readNotesRaw() {
  try {
    const raw = localStorage.getItem(NOTES_PROGRESS_KEY);
    if (!raw) return { readPages: {}, bookmarks: {}, cheatMastery: {} };
    const parsed = JSON.parse(raw);
    return {
      readPages: parsed && typeof parsed.readPages === 'object' ? parsed.readPages : {},
      bookmarks: parsed && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
      cheatMastery: parsed && typeof parsed.cheatMastery === 'object' ? parsed.cheatMastery : {}
    };
  } catch {
    return { readPages: {}, bookmarks: {}, cheatMastery: {} };
  }
}

export function loadCheatMastery() {
  return readNotesRaw().cheatMastery;
}

export function setCheatSectionMastery(sectionKey, status) {
  if (!sectionKey) return {};
  const current = readNotesRaw();
  const nextMastery = { ...current.cheatMastery };
  if (!status || nextMastery[sectionKey] === status) {
    delete nextMastery[sectionKey];
  } else {
    nextMastery[sectionKey] = status;
  }
  const nextAll = {
    ...current,
    cheatMastery: nextMastery
  };
  try {
    localStorage.setItem(NOTES_PROGRESS_KEY, JSON.stringify(nextAll));
  } catch {
    // ignore storage quota errors
  }
  emitSyllabusStateChanged('cheat_mastery');
  return nextMastery;
}
