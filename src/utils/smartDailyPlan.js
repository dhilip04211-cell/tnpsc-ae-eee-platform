import { SMART_PLAN_KEY } from './accountStorage';
import { getLocalDateKey } from './studyGoals';
import { getMistakeSummary } from './mistakeNotebook';
import { getNoteDeepLink } from './yctNotesMap';
import { emitSyllabusStateChanged } from './studyStore';

const DURATION_PRESETS = {
  15: { label: '15 min Quick', mistakes: 4, drill: 6, formulas: 3, notes: 2 },
  20: { label: '20 min Balanced', mistakes: 5, drill: 7, formulas: 4, notes: 4 },
  30: { label: '30 min Deep', mistakes: 8, drill: 10, formulas: 6, notes: 6 }
};

export function loadSmartPlanState() {
  try {
    const raw = localStorage.getItem(SMART_PLAN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const durationMin = [15, 20, 30].includes(Number(parsed?.durationMin)) ? Number(parsed.durationMin) : 20;
    return {
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
      durationMin,
      completedByDate: parsed?.completedByDate && typeof parsed.completedByDate === 'object' ? parsed.completedByDate : {}
    };
  } catch {
    return { durationMin: 20, completedByDate: {} };
  }
}

function saveSmartPlanState(state) {
  try {
    const prevRaw = localStorage.getItem(SMART_PLAN_KEY);
    const prev = prevRaw ? JSON.parse(prevRaw) : {};
    const merged = {
      ...(prev && typeof prev === 'object' ? prev : {}),
      ...state
    };
    localStorage.setItem(SMART_PLAN_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
  emitSyllabusStateChanged('smart_plan');
}

export function setSmartPlanDuration(durationMin) {
  const safe = [15, 20, 30].includes(Number(durationMin)) ? Number(durationMin) : 20;
  const state = loadSmartPlanState();
  state.durationMin = safe;
  saveSmartPlanState(state);
  return state;
}

export function toggleSmartPlanBlock(blockId) {
  const today = getLocalDateKey();
  const state = loadSmartPlanState();
  const doneMap = { ...(state.completedByDate[today] || {}) };
  doneMap[blockId] = !doneMap[blockId];
  state.completedByDate = { ...state.completedByDate, [today]: doneMap };
  // Keep only last 14 days to keep storage tiny
  const keys = Object.keys(state.completedByDate).sort();
  if (keys.length > 14) {
    keys.slice(0, keys.length - 14).forEach((k) => delete state.completedByDate[k]);
  }
  saveSmartPlanState(state);
  return doneMap;
}

/**
 * Picks the highest-value weak unit using accuracy deficit, due mistakes, and Code 400 weightage.
 */
function pickFocusUnit(units = [], mistakeSummary = {}) {
  const list = Array.isArray(units) && units.length > 0 ? units : [];
  if (list.length === 0) {
    return { unitNumber: mistakeSummary.weakestUnitNumber || 1, romanNumeral: 'I', title: 'Electrical Circuits', questionWeightage: 20, accuracyPct: null };
  }
  const scored = list.map((u) => {
    const num = Number(u.unitNumber);
    const weight = Number(u.questionWeightage || 15);
    const acc = u.accuracyPct === null || u.accuracyPct === undefined ? 55 : Number(u.accuracyPct);
    const completion = Number(u.completionPct || 0);
    const dueMistakes = Number(mistakeSummary?.byUnit?.[num]?.due || 0);
    const score = (100 - acc) * 0.9 + dueMistakes * 14 + weight * 0.65 + (100 - completion) * 0.25;
    return { unit: u, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].unit;
}

export function buildSmartDailyPlan({ units = [], recentMocks = [] } = {}) {
  const state = loadSmartPlanState();
  const preset = DURATION_PRESETS[state.durationMin] || DURATION_PRESETS[20];
  const today = getLocalDateKey();
  const doneMap = state.completedByDate[today] || {};
  const mistakes = getMistakeSummary();
  const focusUnit = pickFocusUnit(units, mistakes);
  const focusUnitNum = Number(focusUnit.unitNumber || 1);
  const hasDueMistakes = mistakes.due > 0;
  const dueReviewCount = Math.min(hasDueMistakes ? mistakes.due : 6, state.durationMin === 30 ? 12 : state.durationMin === 20 ? 8 : 5);
  const drillCount = state.durationMin === 30 ? 15 : state.durationMin === 20 ? 10 : 8;

  const recentSubmitted = (recentMocks || []).filter((m) => m.status === 'submitted');
  const lastAcc = recentSubmitted[0]?.accuracy_pct;
  const focusReason = focusUnit.accuracyPct !== null && focusUnit.accuracyPct !== undefined
    ? `${focusUnit.accuracyPct}% accuracy · ${focusUnit.questionWeightage} Qs weight`
    : mistakes?.byUnit?.[focusUnitNum]?.due
      ? `${mistakes.byUnit[focusUnitNum].due} due mistakes · ${focusUnit.questionWeightage} Qs weight`
      : `High priority · ${focusUnit.questionWeightage} Qs weight`;

  const blocks = [
    {
      id: 'mistakes',
      order: 1,
      minutes: preset.mistakes,
      type: 'mistakes',
      title: hasDueMistakes ? `Clear ${dueReviewCount} Due Mistake${dueReviewCount === 1 ? '' : 's'}` : 'Spaced-Repetition Check',
      subtitle: hasDueMistakes
        ? `${mistakes.due} due · ${mistakes.mastered} mastered (3-right streak)`
        : mistakes.total > 0
          ? `${mistakes.learning} scheduled · ${mistakes.mastered} mastered`
          : 'Zero backlog — try a quick drill to build your queue',
      ctaLabel: hasDueMistakes ? 'Start Focus Review' : 'Open Notebook',
      to: '/revision?tab=mistakes&focus=1',
      offlineReady: true,
      done: Boolean(doneMap.mistakes)
    },
    {
      id: 'weak_drill',
      order: 2,
      minutes: preset.drill,
      type: 'drill',
      title: `Unit ${focusUnit.romanNumeral} Micro-Drill (${drillCount} Qs)`,
      subtitle: `${focusUnit.title} · ${focusReason}`,
      ctaLabel: `Drill ${drillCount} Qs`,
      unitNumber: focusUnitNum,
      drillCount,
      to: `/unit/${focusUnitNum}?tab=yct`,
      offlineReady: true,
      done: Boolean(doneMap.weak_drill)
    },
    {
      id: 'formulas',
      order: 3,
      minutes: preset.formulas,
      type: 'formulas',
      title: 'Formula Active Recall Sprint',
      subtitle: lastAcc !== undefined ? `Last mock: ${lastAcc}% · Lock in key formulas` : 'Flip cards & 10-Q rapid formula quiz',
      ctaLabel: 'Open Flashcards',
      to: '/revision?tab=formulas',
      offlineReady: true,
      done: Boolean(doneMap.formulas)
    },
    {
      id: 'notes',
      order: 4,
      minutes: preset.notes,
      type: 'notes',
      title: `Unit ${focusUnit.romanNumeral} Capsule Read`,
      subtitle: 'Read 1 concise YCT Notes section offline',
      ctaLabel: 'Open Notes Page',
      to: getNoteDeepLink({ unitNumber: focusUnitNum }),
      offlineReady: true,
      done: Boolean(doneMap.notes)
    }
  ];

  const completedCount = blocks.filter((b) => b.done).length;
  const remainingMinutes = blocks.filter((b) => !b.done).reduce((sum, b) => sum + b.minutes, 0);

  return {
    today,
    durationMin: state.durationMin,
    presetLabel: preset.label,
    focusUnit,
    mistakes,
    blocks,
    completedCount,
    totalCount: blocks.length,
    pct: Math.round((completedCount / blocks.length) * 100),
    remainingMinutes
  };
}
