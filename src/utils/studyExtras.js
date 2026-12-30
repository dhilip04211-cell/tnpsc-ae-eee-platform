/**
 * Shared local store for:
 *  - 1-Line Exam Trap Notebook
 *  - Sunday Mock Post-Mortem Analyzer
 *  - Formula Flashcard Sprint confidence ratings
 *  - Auto 45-Day Countdown Timetable metadata
 *  - Imported Official TNPSC PYQs (Non-Interview & Interview posts)
 *
 * Stored under `ae_eee_study_extras_v1` and automatically mirrored into
 * daily Firebase backups inside `smartPlan.studyExtras` (no rules changes needed).
 */

import { UNIT_CHEAT_SHEETS } from '../data/unitCheatSheets';
import { getLocalDateKey } from './studyGoals';

export const STUDY_EXTRAS_KEY = 'ae_eee_study_extras_v1';

export const TRAP_TAGS = [
  '√3 Line/Phase',
  '√2 RMS/Peak',
  'Per-Unit Base',
  'Unit Conversion',
  'Control Sign',
  'Formula Swap',
  'Silly Read',
  'Other'
];

export const STARTER_TRAP_SUGGESTIONS = [
  { tag: '√3 Line/Phase', unitNumber: 1, note: 'Check Star vs Delta before applying √3 to VL/Vph or IL/Iph; total 3φ power is √3·VL·IL·cosφ in both.' },
  { tag: '√2 RMS/Peak', unitNumber: 1, note: 'Verify sine (Vm/√2), half-wave (Vm/2), or full-wave (Vm/√2) before computing RMS or form factor.' },
  { tag: 'Per-Unit Base', unitNumber: 6, note: 'Zpu_new = Zpu_old × (kV_old / kV_new)² × (MVA_new / MVA_old) — never invert the MVA ratio.' },
  { tag: 'Control Sign', unitNumber: 7, note: 'Confirm negative vs positive feedback and count Routh first-column sign changes carefully.' },
  { tag: 'Unit Conversion', unitNumber: 4, note: 'Convert rpm → rad/s (2πN/60), mH/µF → H/F, and kVA → kW (× cosφ) before plugging into formulas.' },
  { tag: 'Formula Swap', unitNumber: 5, note: 'Sensitivity S = 1/IFSD (Ω/V). Loading effect makes measured voltage LOWER than true open-circuit voltage.' }
];

const DEFAULT_EXTRAS = {
  traps: [],
  mockPostMortems: {},
  flashcards: {},
  plan45: {
    examDate: '',
    startedAt: '',
    appliedAt: ''
  },
  importedPyqs: [],
  officialSyncMeta: {
    lastCheckedAt: '',
    status: '',
    papers: []
  }
};

export function emitStudyExtrasUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-extras-updated', { detail: { at: Date.now() } }));
    window.dispatchEvent(new CustomEvent('ae-eee-state-changed', { detail: { kind: 'study_extras', at: Date.now() } }));
  }
}

export function loadStudyExtras() {
  try {
    const raw = localStorage.getItem(STUDY_EXTRAS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_EXTRAS };
    return {
      traps: Array.isArray(parsed.traps) ? parsed.traps.slice(0, 300) : [],
      mockPostMortems: parsed.mockPostMortems && typeof parsed.mockPostMortems === 'object' ? parsed.mockPostMortems : {},
      flashcards: parsed.flashcards && typeof parsed.flashcards === 'object' ? parsed.flashcards : {},
      plan45: parsed.plan45 && typeof parsed.plan45 === 'object'
        ? { ...DEFAULT_EXTRAS.plan45, ...parsed.plan45 }
        : { ...DEFAULT_EXTRAS.plan45 },
      importedPyqs: Array.isArray(parsed.importedPyqs) ? parsed.importedPyqs.slice(0, 600) : [],
      officialSyncMeta: parsed.officialSyncMeta && typeof parsed.officialSyncMeta === 'object'
        ? { ...DEFAULT_EXTRAS.officialSyncMeta, ...parsed.officialSyncMeta }
        : { ...DEFAULT_EXTRAS.officialSyncMeta }
    };
  } catch {
    return { ...DEFAULT_EXTRAS };
  }
}

export function saveStudyExtras(next) {
  const clean = {
    traps: Array.isArray(next?.traps) ? next.traps.slice(0, 300) : [],
    mockPostMortems: next?.mockPostMortems && typeof next.mockPostMortems === 'object' ? next.mockPostMortems : {},
    flashcards: next?.flashcards && typeof next.flashcards === 'object' ? next.flashcards : {},
    plan45: next?.plan45 && typeof next.plan45 === 'object' ? next.plan45 : { ...DEFAULT_EXTRAS.plan45 },
    importedPyqs: Array.isArray(next?.importedPyqs) ? next.importedPyqs.slice(0, 600) : [],
    officialSyncMeta: next?.officialSyncMeta && typeof next.officialSyncMeta === 'object'
      ? next.officialSyncMeta
      : { ...DEFAULT_EXTRAS.officialSyncMeta }
  };
  try {
    localStorage.setItem(STUDY_EXTRAS_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  emitStudyExtrasUpdated();
  return clean;
}

// ---------------------------------------------------------------------------
// 1. Personal 1-Line Trap Notebook
// ---------------------------------------------------------------------------

export function addTrap({ tag = 'Other', unitNumber = 1, note = '' }) {
  const cleanNote = String(note || '').trim().slice(0, 280);
  if (!cleanNote) return loadStudyExtras();
  const cur = loadStudyExtras();
  const item = {
    id: `trap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tag: TRAP_TAGS.includes(tag) ? tag : 'Other',
    unitNumber: Math.max(1, Math.min(10, Number(unitNumber || 1))),
    note: cleanNote,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
    lastReviewedAt: ''
  };
  return saveStudyExtras({ ...cur, traps: [item, ...cur.traps] });
}

export function addStarterTraps() {
  const cur = loadStudyExtras();
  const existingNotes = new Set(cur.traps.map((t) => t.note.toLowerCase()));
  const fresh = STARTER_TRAP_SUGGESTIONS
    .filter((s) => !existingNotes.has(s.note.toLowerCase()))
    .map((s, i) => ({
      id: `trap_starter_${Date.now()}_${i}`,
      tag: s.tag,
      unitNumber: s.unitNumber,
      note: s.note,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
      lastReviewedAt: ''
    }));
  if (!fresh.length) return cur;
  return saveStudyExtras({ ...cur, traps: [...fresh, ...cur.traps] });
}

export function markTrapReviewed(id) {
  const cur = loadStudyExtras();
  const traps = cur.traps.map((t) =>
    t.id === id
      ? { ...t, reviewCount: Number(t.reviewCount || 0) + 1, lastReviewedAt: new Date().toISOString() }
      : t
  );
  return saveStudyExtras({ ...cur, traps });
}

export function deleteTrap(id) {
  const cur = loadStudyExtras();
  return saveStudyExtras({ ...cur, traps: cur.traps.filter((t) => t.id !== id) });
}

// ---------------------------------------------------------------------------
// 2. Sunday Full-Mock Post-Mortem Analyzer
// ---------------------------------------------------------------------------

export function saveMockPostMortem(entry) {
  if (!entry || !entry.attemptId) return loadStudyExtras();
  const cur = loadStudyExtras();
  const clean = {
    attemptId: String(entry.attemptId),
    title: String(entry.title || 'Mock Exam').slice(0, 120),
    dateKey: String(entry.dateKey || getLocalDateKey()),
    score200: Math.max(0, Math.min(200, Math.round(Number(entry.score200 || 0)))),
    conceptGap: Math.max(0, Math.round(Number(entry.conceptGap || 0))),
    sillySign: Math.max(0, Math.round(Number(entry.sillySign || 0))),
    unitConv: Math.max(0, Math.round(Number(entry.unitConv || 0))),
    timePressure: Math.max(0, Math.round(Number(entry.timePressure || 0))),
    unattempted: Math.max(0, Math.round(Number(entry.unattempted || 0))),
    notes: String(entry.notes || '').trim().slice(0, 360),
    updatedAt: new Date().toISOString()
  };
  return saveStudyExtras({
    ...cur,
    mockPostMortems: { ...cur.mockPostMortems, [clean.attemptId]: clean }
  });
}

export function deleteMockPostMortem(attemptId) {
  const cur = loadStudyExtras();
  const next = { ...cur.mockPostMortems };
  delete next[attemptId];
  return saveStudyExtras({ ...cur, mockPostMortems: next });
}

export function getAggregatePostMortem() {
  const cur = loadStudyExtras();
  const list = Object.values(cur.mockPostMortems || {}).sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );
  const totals = { conceptGap: 0, sillySign: 0, unitConv: 0, timePressure: 0, unattempted: 0 };
  list.forEach((m) => {
    totals.conceptGap += Number(m.conceptGap || 0);
    totals.sillySign += Number(m.sillySign || 0);
    totals.unitConv += Number(m.unitConv || 0);
    totals.timePressure += Number(m.timePressure || 0);
    totals.unattempted += Number(m.unattempted || 0);
  });
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  const buckets = [
    { id: 'conceptGap', label: 'Concept Gap', count: totals.conceptGap, color: '#dc2626', tip: 'Re-read unit cheat sheet & solve 25 YCT Qs for that concept.' },
    { id: 'sillySign', label: 'Silly / Sign Error', count: totals.sillySign, color: '#d97706', tip: 'Log a 1-line Trap card & check √3, √2, +/− signs on Pass 4.' },
    { id: 'unitConv', label: 'Unit Conversion', count: totals.unitConv, color: '#7c3aed', tip: 'Underline mH/µF/rpm/kVA in every question before calculating.' },
    { id: 'timePressure', label: 'Time Pressure', count: totals.timePressure, color: '#2563eb', tip: 'Practice 50-Q timed blocks in 42 min; skip any Q stuck >90s.' },
    { id: 'unattempted', label: 'Left Blank', count: totals.unattempted, color: '#0891b2', tip: 'Code 400 has NO negative marking — eliminate 2 options and answer all!' }
  ].map((b) => ({
    ...b,
    pct: sum > 0 ? Math.round((b.count / sum) * 100) : 0
  }));
  const topCause = [...buckets].sort((a, b) => b.count - a.count)[0];
  return { count: list.length, list, totals, totalLost: sum, buckets, topCause: sum > 0 ? topCause : null };
}

// ---------------------------------------------------------------------------
// 3. Rapid 10-Min Formula Flashcard Sprint (real UNIT_CHEAT_SHEETS formulas!)
// ---------------------------------------------------------------------------

export function buildFormulaDeck(unitFilter = 'all') {
  const deck = [];
  for (let u = 1; u <= 10; u += 1) {
    if (unitFilter !== 'all' && Number(unitFilter) !== u) continue;
    const sheet = UNIT_CHEAT_SHEETS[u];
    if (!sheet?.sections) continue;
    sheet.sections.forEach((sec) => {
      (sec.formulas || []).forEach((f, idx) => {
        if (!f || (!f.label && !f.latex)) return;
        deck.push({
          id: `fc_u${u}_${sec.id}_${idx}`,
          unitNumber: u,
          romanNumeral: sheet.romanNumeral || String(u),
          unitTitle: sheet.title || `Unit ${u}`,
          sectionTitle: sec.title || '',
          label: f.label || 'Core Formula',
          latex: f.latex || '',
          unit: f.unit || '',
          trap: f.trap || '',
          shortcut: f.shortcut || '',
          tamil: f.tamil || ''
        });
      });
    });
  }
  return deck;
}

export function rateFlashcard(cardId, rating) {
  if (!cardId) return loadStudyExtras();
  const valid = ['again', 'shaky', 'mastered'].includes(rating) ? rating : 'shaky';
  const cur = loadStudyExtras();
  const prev = cur.flashcards?.[cardId] || {};
  return saveStudyExtras({
    ...cur,
    flashcards: {
      ...cur.flashcards,
      [cardId]: {
        rating: valid,
        count: Number(prev.count || 0) + 1,
        updatedAt: new Date().toISOString()
      }
    }
  });
}

// ---------------------------------------------------------------------------
// 4. Auto 45-Day Countdown Timetable
// ---------------------------------------------------------------------------

export function savePlan45Meta(patch) {
  const cur = loadStudyExtras();
  return saveStudyExtras({
    ...cur,
    plan45: { ...cur.plan45, ...patch }
  });
}

const DEFAULT_45D_ALLOCATION = [
  { unitNumber: 1, title: 'Electrical Circuits', days: 4, phase: 'Phase 1 · High-ROI Core' },
  { unitNumber: 5, title: 'Measurements & Instrumentation', days: 3, phase: 'Phase 1 · High-ROI Core' },
  { unitNumber: 4, title: 'Electrical Machines', days: 6, phase: 'Phase 1 · High-ROI Core' },
  { unitNumber: 6, title: 'Power Systems', days: 5, phase: 'Phase 1 · High-ROI Core' },
  { unitNumber: 7, title: 'Control Systems', days: 4, phase: 'Phase 2 · Scoring Numericals' },
  { unitNumber: 9, title: 'Power Electronics & Drives', days: 4, phase: 'Phase 2 · Scoring Numericals' },
  { unitNumber: 8, title: 'Digital & Analog Electronics', days: 4, phase: 'Phase 2 · Scoring Numericals' },
  { unitNumber: 2, title: 'Electromagnetic Fields', days: 3, phase: 'Phase 3 · Remaining Coverage' },
  { unitNumber: 3, title: 'Signals & Systems', days: 3, phase: 'Phase 3 · Remaining Coverage' },
  { unitNumber: 10, title: 'Engineering Math / Utilization', days: 3, phase: 'Phase 3 · Remaining Coverage' }
]; // Sums to 39 study days + 6 full-mock / trap-revision days = 45 days!

export function build45DayPlan(examDateStr = '', unitRows = []) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let targetMs = examDateStr ? new Date(`${examDateStr}T00:00:00`).getTime() : NaN;
  if (!Number.isFinite(targetMs) || targetMs <= todayStart) {
    targetMs = todayStart + 45 * 86400000;
  }
  const effectiveDate = new Date(targetMs);
  const effectiveDateKey = getLocalDateKey(effectiveDate);
  const totalDaysLeft = Math.max(10, Math.min(180, Math.ceil((targetMs - todayStart) / 86400000)));
  const bufferDays = Math.max(2, Math.min(12, Math.round(totalDaysLeft * 0.14)));
  const unitDaysBudget = Math.max(10, totalDaysLeft - bufferDays);
  const scale = unitDaysBudget / 39;

  const rowMap = Object.fromEntries((unitRows || []).map((r) => [Number(r.unitNumber), r]));
  let cursorDay = 1;
  const blocks = DEFAULT_45D_ALLOCATION.map((item) => {
    const r = rowMap[item.unitNumber] || {};
    const scaledDays = Math.max(1, Math.round(item.days * scale));
    const startDay = cursorDay;
    const endDay = Math.min(totalDaysLeft - bufferDays, startDay + scaledDays - 1);
    cursorDay = endDay + 1;
    const startDate = new Date(todayStart + (startDay - 1) * 86400000);
    const endDate = new Date(todayStart + (endDay - 1) * 86400000);
    const dailyMins = Math.max(90, Math.round((300 / Math.max(1, scaledDays)) * (1 - Math.min(0.6, (Number(r.syllabusPct || 0) / 100) * 0.55))));
    return {
      ...item,
      romanNumeral: r.romanNumeral || String(item.unitNumber),
      title: r.title || item.title,
      syllabusPct: Number(r.syllabusPct || 0),
      allocatedDays: Math.max(1, endDay - startDay + 1),
      startDay,
      endDay,
      startLabel: startDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      endLabel: endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      dailyMins
    };
  });

  const revisionStart = new Date(todayStart + (totalDaysLeft - bufferDays) * 86400000);
  return {
    effectiveDateKey,
    totalDaysLeft,
    bufferDays,
    blocks,
    sundayMockNote: `Take 1 full 200-Q mock every Sunday + post-mortem review. Final ${bufferDays} days (from ${revisionStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}) locked for Trap Sheet, Mistakes & full mocks.`
  };
}

// ---------------------------------------------------------------------------
// 5. Imported Official TNPSC PYQs (Non-Interview & Interview)
// ---------------------------------------------------------------------------

export function saveOfficialSyncMeta(meta) {
  const cur = loadStudyExtras();
  return saveStudyExtras({
    ...cur,
    officialSyncMeta: {
      lastCheckedAt: new Date().toISOString(),
      status: String(meta?.status || ''),
      papers: Array.isArray(meta?.papers) ? meta.papers.slice(0, 60) : cur.officialSyncMeta.papers
    }
  });
}

export function addImportedPyqs(newItems = []) {
  if (!Array.isArray(newItems) || !newItems.length) return { added: 0, total: loadStudyExtras().importedPyqs.length };
  const cur = loadStudyExtras();
  const seen = new Set(cur.importedPyqs.map((q) => `${q.postType}:${q.year}:${q.questionText.slice(0, 80).toLowerCase()}`));
  const valid = [];
  newItems.forEach((raw, idx) => {
    const text = String(raw?.questionText || '').trim();
    if (text.length < 10) return;
    const postType = raw?.postType === 'interview' ? 'interview' : 'non_interview';
    const year = Number(raw?.year || new Date().getFullYear());
    const sig = `${postType}:${year}:${text.slice(0, 80).toLowerCase()}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    valid.push({
      id: raw.id || `tnpsc_${postType}_${year}_${Date.now()}_${idx}`,
      postType,
      year,
      paperTitle: String(raw?.paperTitle || `TNPSC Official ${postType === 'interview' ? 'Interview' : 'Non-Interview'} (${year})`).slice(0, 120),
      questionNumber: raw?.questionNumber ? String(raw.questionNumber) : String(idx + 1),
      questionText: text.slice(0, 1200),
      options: raw?.options && typeof raw.options === 'object' ? raw.options : {},
      answer: String(raw?.answer || '').toUpperCase().slice(0, 1),
      unitNumber: raw?.unitNumber ? Number(raw.unitNumber) : 1,
      sourceUrl: /^https:\/\/(www\.)?tnpsc\.gov\.in\//i.test(String(raw?.sourceUrl || '')) ? String(raw.sourceUrl) : '',
      importedAt: new Date().toISOString()
    });
  });
  saveStudyExtras({ ...cur, importedPyqs: [...valid, ...cur.importedPyqs].slice(0, 600) });
  return { added: valid.length, total: cur.importedPyqs.length + valid.length };
}

export function deleteImportedPyq(id) {
  const cur = loadStudyExtras();
  return saveStudyExtras({ ...cur, importedPyqs: cur.importedPyqs.filter((q) => q.id !== id) });
}

export function clearImportedPyqsByPaper(paperTitle) {
  const cur = loadStudyExtras();
  return saveStudyExtras({ ...cur, importedPyqs: cur.importedPyqs.filter((q) => q.paperTitle !== paperTitle) });
}
