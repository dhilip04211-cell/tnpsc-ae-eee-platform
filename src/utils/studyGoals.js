import { GOALS_KEY } from './accountStorage';
import { emitSyllabusStateChanged } from './studyStore';

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadStudyGoals() {
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      dailyTarget: Number(parsed?.dailyTarget || 25),
      examDate: String(parsed?.examDate || ''),
      log: parsed?.log && typeof parsed.log === 'object' ? parsed.log : {}
    };
  } catch {
    return { dailyTarget: 25, examDate: '', log: {} };
  }
}

export function saveStudyGoals(goals) {
  try {
    localStorage.setItem(
      GOALS_KEY,
      JSON.stringify({
        dailyTarget: Math.max(5, Math.min(200, Number(goals?.dailyTarget || 25))),
        examDate: String(goals?.examDate || ''),
        log: goals?.log || {}
      })
    );
  } catch {
    // ignore storage errors
  }
  emitSyllabusStateChanged('goals');
}

export function recordGoalActivity(questionsDelta = 1, correctDelta = 0) {
  const goals = loadStudyGoals();
  const today = getLocalDateKey();
  const cur = goals.log[today] || { answered: 0, correct: 0 };
  goals.log[today] = {
    answered: cur.answered + Number(questionsDelta || 0),
    correct: cur.correct + Number(correctDelta || 0)
  };
  saveStudyGoals(goals);
}

export function setDailyTarget(target) {
  const goals = loadStudyGoals();
  goals.dailyTarget = Math.max(5, Math.min(200, Number(target || 25)));
  saveStudyGoals(goals);
  return goals;
}

export function setExamDate(dateStr) {
  const goals = loadStudyGoals();
  goals.examDate = String(dateStr || '').trim();
  saveStudyGoals(goals);
  return goals;
}

export function buildCountdownStudyPlan(units = [], examDate = '') {
  if (!examDate) return null;
  const targetMs = new Date(`${examDate}T00:00:00`).getTime();
  if (!Number.isFinite(targetMs)) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const daysLeft = Math.ceil((targetMs - todayStart) / (24 * 60 * 60 * 1000));
  if (daysLeft < 0) {
    return { examDate, daysLeft: 0, status: 'past', recommendedUnit: null, dailyTopics: 0, plan: [] };
  }

  const pendingUnits = (units || [])
    .map((u) => {
      const total = Number(u.topicCount || u.totalTopics || 0);
      const done = Number(u.completedTopics || 0);
      const remaining = Math.max(0, total - done);
      const weight = Number(u.questionWeightage || 15);
      const priorityScore = remaining > 0 ? weight * (1 + (100 - Number(u.completionPct || 0)) / 100) : 0;
      return {
        unitNumber: u.unitNumber,
        romanNumeral: u.romanNumeral,
        title: u.title,
        questionWeightage: weight,
        completionPct: Number(u.completionPct || 0),
        remainingTopics: remaining,
        priorityScore
      };
    })
    .filter((u) => u.remainingTopics > 0)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const totalRemainingTopics = pendingUnits.reduce((sum, u) => sum + u.remainingTopics, 0);
  const studyDays = Math.max(1, daysLeft);
  const dailyTopics = totalRemainingTopics > 0 ? Math.max(1, Math.ceil(totalRemainingTopics / studyDays)) : 0;

  return {
    examDate,
    daysLeft,
    status: daysLeft === 0 ? 'today' : 'upcoming',
    totalRemainingTopics,
    dailyTopics,
    recommendedUnit: pendingUnits[0] || null,
    plan: pendingUnits.slice(0, 4).map((u) => ({
      ...u,
      allocatedDays: Math.max(1, Math.round((u.remainingTopics / Math.max(1, totalRemainingTopics)) * studyDays))
    }))
  };
}

export function computeGoalStats(serverDailyRows = []) {
  const goals = loadStudyGoals();
  const merged = { ...(goals.log || {}) };

  // Merge server SQLite daily counts so PYQs, Mocks, and YCT all contribute!
  for (const row of serverDailyRows || []) {
    const key = row.study_date;
    if (!key) continue;
    const local = merged[key] || { answered: 0, correct: 0 };
    merged[key] = {
      answered: Math.max(local.answered, Number(row.questions_answered || 0)),
      correct: Math.max(local.correct, Number(row.correct_answers || 0))
    };
  }

  const todayKey = getLocalDateKey();
  const todayCount = merged[todayKey]?.answered || 0;
  const target = goals.dailyTarget || 25;
  const pct = Math.min(100, Math.round((todayCount / Math.max(1, target)) * 100));

  // Consecutive-day streak ending today (or yesterday if today hasn't started yet)
  let streak = 0;
  const cursor = new Date();
  if ((merged[getLocalDateKey(cursor)]?.answered || 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((merged[getLocalDateKey(cursor)]?.answered || 0) > 0 && streak < 365) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Last 7 days mini-chart
  const last7 = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = getLocalDateKey(d);
    last7.push({
      date: k,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
      answered: merged[k]?.answered || 0,
      goalMet: (merged[k]?.answered || 0) >= target
    });
  }

  return {
    dailyTarget: target,
    examDate: goals.examDate || '',
    todayCount,
    pct,
    streak,
    goalMet: todayCount >= target,
    last7
  };
}
