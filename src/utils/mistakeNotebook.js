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

const DAY_MS = 24 * 60 * 60 * 1000;

function toEpochMs(val) {
  if (!val) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) return n;
    const t = new Date(val).getTime();
    return Number.isFinite(t) ? t : 0;
  }
  if (typeof val?.toDate === 'function') {
    try {
      const t = val.toDate().getTime();
      return Number.isFinite(t) ? t : 0;
    } catch {
      return 0;
    }
  }
  if (typeof val?.seconds === 'number') {
    return val.seconds * 1000;
  }
  return 0;
}

export function getMistakeStage(item) {
  if (!item) return 0;
  return Math.max(
    Number(item.stage || 0),
    Number(item.box || 0),
    Number(item.correctStreak || 0)
  );
}

export function getEffectiveNextReviewAt(item) {
  if (!item) return 0;
  const direct = toEpochMs(item.nextReviewAt);
  if (direct > 0) return direct;
  const stage = getMistakeStage(item);
  if (stage >= 1) {
    const reviewedAt = toEpochMs(item.lastReviewedAt || item.updatedAt);
    if (reviewedAt > 0) {
      const days = INTERVAL_DAYS[Math.min(4, stage)] || 21;
      return reviewedAt + days * DAY_MS;
    }
  }
  return 0;
}

export function isMistakeMastered(item) {
  if (!item) return false;
  return Number(item.correctStreak || 0) >= MASTERED_STREAK_TARGET || Math.max(Number(item.stage || 0), Number(item.box || 0)) >= MASTERED_STREAK_TARGET;
}

export function isMistakeLearning(item) {
  if (!item || isMistakeMastered(item)) return false;
  return getMistakeStage(item) > 0;
}

export function isMistakeDue(item, now = Date.now()) {
  if (!item) return false;
  const nextAt = getEffectiveNextReviewAt(item);
  if (isMistakeMastered(item)) {
    // Mastered items only return for long-interval confidence checks
    return nextAt > 0 && nextAt <= now && Math.max(Number(item.stage || 0), Number(item.box || 0)) < 4;
  }
  return nextAt <= now;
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
  source = 'yct', // 'yct' | 'pyq' | 'extra_pyq' | 'practice'
  unitNumber = null,
  topicTitle = '',
  questionText = '',
  options = {},
  correctOption = '',
  selectedOption = '',
  explanation = '',
  bookPart = '',
  page = null,
  volume = '',
  yctNumber = null,
  paperSlug = '',
  driveFileId = '',
  sourcePdf = '',
  pdfPage = null,
  questionNumber = null,
  y0 = null,
  y1 = null,
  sources = null
}) {
  if (!id) return;
  const key = `${source}:${id}`;
  const store = loadMistakesStore();
  if (store.removedKeys && store.removedKeys[key]) {
    delete store.removedKeys[key];
  }
  const prev = store.items[key] || {};
  const firstSrc = Array.isArray(sources) && sources.length > 0 ? sources[0] : null;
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
    volume: volume || prev.volume || '',
    yctNumber: yctNumber ?? prev.yctNumber ?? null,
    paperSlug: paperSlug || firstSrc?.paperSlug || prev.paperSlug || '',
    driveFileId: driveFileId || firstSrc?.driveFileId || prev.driveFileId || '',
    sourcePdf: sourcePdf || firstSrc?.source_pdf || prev.sourcePdf || '',
    pdfPage: pdfPage ?? firstSrc?.pdf_page ?? prev.pdfPage ?? null,
    questionNumber: questionNumber ?? firstSrc?.question_number ?? prev.questionNumber ?? null,
    y0: y0 ?? firstSrc?.y0 ?? prev.y0 ?? null,
    y1: y1 ?? firstSrc?.y1 ?? prev.y1 ?? null,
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
  const nextAt = getEffectiveNextReviewAt(item);
  const box = Math.min(4, getMistakeStage(item));
  if (isMistakeMastered(item)) {
    const diffDays = Math.max(0, Math.ceil((nextAt - now) / DAY_MS));
    if (diffDays <= 0 && box < 4) return 'Mastered · Check due';
    return diffDays > 0 ? `Mastered · ${diffDays}d` : 'Mastered';
  }
  if (isMistakeLearning(item)) {
    if (nextAt <= now) return `Box ${box} · Check due`;
    const diffHours = Math.ceil((nextAt - now) / (60 * 60 * 1000));
    if (diffHours < 24) return `Box ${box} · In ${diffHours}h`;
    const diffDays = Math.ceil(diffHours / 24);
    return `Box ${box} · In ${diffDays}d`;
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
  let newDue = 0;
  let learning = 0;
  let learningDue = 0;
  let mastered = 0;
  const byUnit = {};

  for (const item of items) {
    const isMast = isMistakeMastered(item);
    const isLearn = isMistakeLearning(item);
    const isDue = isMistakeDue(item, now);
    if (isMast) {
      mastered += 1;
    } else {
      if (isLearn) {
        learning += 1;
        if (isDue) learningDue += 1;
      } else {
        newDue += 1;
      }
      if (isDue) due += 1;
    }
    if (item.unitNumber) {
      const u = Number(item.unitNumber);
      if (!byUnit[u]) byUnit[u] = { unitNumber: u, total: 0, due: 0, mastered: 0 };
      byUnit[u].total += 1;
      if (isMast) byUnit[u].mastered += 1;
      else if (isDue) byUnit[u].due += 1;
    }
  }

  const weakestUnit = Object.values(byUnit).sort((a, b) => (b.due - a.due) || (b.total - a.total))[0] || null;
  return {
    total: items.length,
    due,
    newDue,
    learningDue,
    upcoming: learning,
    learning,
    mastered,
    streakRequired: MASTERED_STREAK_TARGET,
    byUnit,
    weakestUnitNumber: weakestUnit?.unitNumber || null
  };
}
