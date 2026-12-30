import { MISTAKES_KEY } from './accountStorage';
import { emitSyllabusStateChanged } from './studyStore';

// Spaced-repetition ladder with explicit Mastered streak rule:
// Wrong -> Box 0 (review now)
// 1st correct -> Box 1 (+1d)
// 2nd correct -> Box 2 (+3d)
// 3rd consecutive correct -> Box 3 (+7d) -> MASTERED
// 4th+ consecutive correct -> Box 4 (+21d confidence check)
export const MASTERED_STREAK_TARGET = 3;
const INTERVAL_DAYS = [0, 1, 3, 7, 21];

export function isMistakeMastered(item) {
  if (!item) return false;
  return Number(item.correctStreak || 0) >= MASTERED_STREAK_TARGET || Number(item.stage || 0) >= MASTERED_STREAK_TARGET;
}

export function isMistakeDue(item, now = Date.now()) {
  if (!item) return false;
  if (isMistakeMastered(item)) {
    // Mastered items only return for long-interval confidence checks
    return Number(item.nextReviewAt || 0) > 0 && Number(item.nextReviewAt) <= now && Number(item.stage || 0) < 4;
  }
  return Number(item.nextReviewAt || 0) <= now;
}

const MAX_REMOVED_KEYS = 500;

function pruneRemovedKeys(map = {}) {
  const entries = Object.entries(map || {}).filter(([k, ts]) => k && ts);
  if (entries.length <= MAX_REMOVED_KEYS) return Object.fromEntries(entries);
  entries.sort((a, b) => new Date(b[1]).getTime() - new Date(a[1]).getTime());
  return Object.fromEntries(entries.slice(0, MAX_REMOVED_KEYS));
}

export function loadMistakesStore() {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      items: parsed?.items && typeof parsed.items === 'object' ? parsed.items : {},
      removedKeys: parsed?.removedKeys && typeof parsed.removedKeys === 'object' ? parsed.removedKeys : {}
    };
  } catch {
    return { items: {}, removedKeys: {} };
  }
}

export function saveMistakesStore(store) {
  try {
    localStorage.setItem(
      MISTAKES_KEY,
      JSON.stringify({
        items: store?.items || {},
        removedKeys: pruneRemovedKeys(store?.removedKeys || {})
      })
    );
  } catch {
    // ignore storage errors
  }
  emitSyllabusStateChanged('mistakes');
}

export function recordMistake({
  id,
  source = 'yct', // 'yct' | 'pyq' | 'practice'
  unitNumber = null,
  topicTitle = '',
  questionText = '',
  options = {},
  correctOption = '',
  selectedOption = '',
  explanation = '',
  bookPart = '',
  page = null
}) {
  if (!id) return;
  const key = `${source}:${id}`;
  const store = loadMistakesStore();
  if (store.removedKeys && store.removedKeys[key]) {
    delete store.removedKeys[key];
  }
  const prev = store.items[key] || {};
  store.items[key] = {
    key,
    id: String(id),
    source,
    unitNumber: unitNumber ? Number(unitNumber) : prev.unitNumber || null,
    topicTitle: topicTitle || prev.topicTitle || '',
    questionText: String(questionText || prev.questionText || '').slice(0, 600),
    options: Object.keys(options || {}).length ? options : prev.options || {},
    correctOption: correctOption || prev.correctOption || '',
    lastSelectedOption: selectedOption || prev.lastSelectedOption || '',
    explanation: String(explanation || prev.explanation || '').slice(0, 700),
    bookPart: bookPart || prev.bookPart || '',
    page: page ?? prev.page ?? null,
    stage: 0,
    box: 0,
    wrongCount: (prev.wrongCount || 0) + 1,
    correctStreak: 0,
    lastResult: 'wrong',
    lastReviewedAt: prev.lastReviewedAt || null,
    nextReviewAt: Date.now(),
    updatedAt: new Date().toISOString()
  };
  saveMistakesStore(store);
}

export function markMistakeReviewed(key, wasCorrect) {
  const store = loadMistakesStore();
  const item = store.items[key];
  if (!item) return null;

  const now = Date.now();
  if (wasCorrect) {
    const nextStreak = Number(item.correctStreak || 0) + 1;
    const nextStage = Math.min(4, Math.max(Number(item.stage || 0) + 1, nextStreak));
    const days = INTERVAL_DAYS[Math.min(4, nextStage)] || 21;
    item.stage = nextStage;
    item.box = nextStage;
    item.correctStreak = nextStreak;
    item.lastResult = 'correct';
    item.nextReviewAt = now + days * 24 * 60 * 60 * 1000;
  } else {
    item.stage = 0;
    item.box = 0;
    item.wrongCount = Number(item.wrongCount || 0) + 1;
    item.correctStreak = 0;
    item.lastResult = 'wrong';
    item.nextReviewAt = now;
  }
  item.lastReviewedAt = new Date(now).toISOString();
  item.updatedAt = new Date(now).toISOString();
  store.items[key] = item;
  saveMistakesStore(store);
  return item;
}

export function removeMistake(key) {
  if (!key) return;
  const store = loadMistakesStore();
  const nowIso = new Date().toISOString();
  const hadItem = Boolean(store.items[key]);
  if (hadItem) {
    delete store.items[key];
  }
  store.removedKeys = { ...(store.removedKeys || {}), [key]: nowIso };
  saveMistakesStore(store);
}

export function getStageLabel(stage = 0, correctStreak = null) {
  const streak = correctStreak !== null && correctStreak !== undefined ? Number(correctStreak) : Number(stage);
  if (stage >= 4) return 'Mastered (21d)';
  if (streak >= MASTERED_STREAK_TARGET || stage >= MASTERED_STREAK_TARGET) return 'Mastered (7d)';
  if (stage === 2) return 'Box 2 · 3d';
  if (stage === 1) return 'Box 1 · 1d';
  return 'Due Now';
}

export function getReviewCountdownLabel(item, now = Date.now()) {
  if (!item) return 'Due Now';
  const nextAt = Number(item.nextReviewAt || 0);
  if (isMistakeMastered(item)) {
    const diffDays = Math.max(0, Math.ceil((nextAt - now) / (24 * 60 * 60 * 1000)));
    if (diffDays <= 0 && Number(item.stage || 0) < 4) return 'Mastered · Check due';
    return diffDays > 0 ? `Mastered · ${diffDays}d` : 'Mastered';
  }
  if (nextAt <= now) return 'Due Now';
  const diffHours = Math.ceil((nextAt - now) / (60 * 60 * 1000));
  if (diffHours < 24) return `In ${diffHours}h`;
  const diffDays = Math.ceil(diffHours / 24);
  return `In ${diffDays}d`;
}

export function getMistakeSummary() {
  const items = Object.values(loadMistakesStore().items || {});
  const now = Date.now();
  let due = 0;
  let learning = 0;
  let mastered = 0;
  const byUnit = {};

  for (const item of items) {
    const isMast = isMistakeMastered(item);
    if (isMast) {
      mastered += 1;
    } else if (isMistakeDue(item, now)) {
      due += 1;
    } else {
      learning += 1;
    }
    if (item.unitNumber) {
      const u = Number(item.unitNumber);
      if (!byUnit[u]) byUnit[u] = { unitNumber: u, total: 0, due: 0, mastered: 0 };
      byUnit[u].total += 1;
      if (isMast) byUnit[u].mastered += 1;
      else if (isMistakeDue(item, now)) byUnit[u].due += 1;
    }
  }

  const weakestUnit = Object.values(byUnit).sort((a, b) => (b.due - a.due) || (b.total - a.total))[0] || null;
  return {
    total: items.length,
    due,
    upcoming: learning,
    learning,
    mastered,
    streakRequired: MASTERED_STREAK_TARGET,
    byUnit,
    weakestUnitNumber: weakestUnit?.unitNumber || null
  };
}
