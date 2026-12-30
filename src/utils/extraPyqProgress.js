import { emitSyllabusStateChanged } from './studyStore';

export const EXTRA_PYQ_PROGRESS_KEY = 'ae_eee_extra_pyq_progress_v1';

export function loadExtraPyqProgress() {
  try {
    const raw = localStorage.getItem(EXTRA_PYQ_PROGRESS_KEY);
    if (!raw) return { attempts: {}, bookmarks: {}, revision: {} };
    const parsed = JSON.parse(raw);
    return {
      attempts: parsed?.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
      bookmarks: parsed?.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
      revision: parsed?.revision && typeof parsed.revision === 'object' ? parsed.revision : {}
    };
  } catch {
    return { attempts: {}, bookmarks: {}, revision: {} };
  }
}

export function saveExtraPyqProgress(progress) {
  try {
    localStorage.setItem(EXTRA_PYQ_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
  emitSyllabusStateChanged('extra_pyq');
}

export function recordExtraPyqAttempt(questionId, selectedOption, isCorrect) {
  if (!questionId) return loadExtraPyqProgress();
  const prev = loadExtraPyqProgress();
  const next = {
    ...prev,
    attempts: {
      ...prev.attempts,
      [questionId]: {
        selectedOption,
        isCorrect: Boolean(isCorrect),
        attemptedAt: new Date().toISOString()
      }
    }
  };
  saveExtraPyqProgress(next);
  return next;
}

export function toggleExtraPyqBookmark(questionId) {
  if (!questionId) return { active: false, progress: loadExtraPyqProgress() };
  const prev = loadExtraPyqProgress();
  const nextBookmarks = { ...prev.bookmarks };
  let active = false;
  if (nextBookmarks[questionId]) {
    delete nextBookmarks[questionId];
  } else {
    nextBookmarks[questionId] = new Date().toISOString();
    active = true;
  }
  const next = { ...prev, bookmarks: nextBookmarks };
  saveExtraPyqProgress(next);
  return { active, progress: next };
}

export function toggleExtraPyqRevision(questionId) {
  if (!questionId) return { active: false, progress: loadExtraPyqProgress() };
  const prev = loadExtraPyqProgress();
  const nextRevision = { ...prev.revision };
  let active = false;
  if (nextRevision[questionId]) {
    delete nextRevision[questionId];
  } else {
    nextRevision[questionId] = new Date().toISOString();
    active = true;
  }
  const next = { ...prev, revision: nextRevision };
  saveExtraPyqProgress(next);
  return { active, progress: next };
}
