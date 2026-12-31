/**
 * Study Monitor, Live Countdowns, Persistent 4-Day Unit Sprints (with overdue Extension option),
 * Wellbeing Tracker & Whole-App Diagrammatic Analytics Engine.
 * Stored locally under ae_eee_study_monitor_v1 and automatically included in daily Firebase backups.
 */

import { getLocalDateKey, loadStudyGoals } from './studyGoals';
import { getPyqBatchProgress, loadNotifState, fireLocalNotification, canFireNotificationNow } from './studyNotifications';
import { loadMistakesStore, isMistakeMastered } from './mistakeNotebook';

export const MONITOR_STORAGE_KEY = 'ae_eee_study_monitor_v1';

export const DEFAULT_UNIT_SPRINT_DAYS = {
  1: 4, // Electrical Circuits
  2: 4, // Electric and Magnetic Fields
  3: 4, // Signals & Measurements
  4: 4, // Electrical Machines
  5: 4, // Measurements / Machines
  6: 4, // Power Systems
  7: 4, // Control Systems
  8: 4, // Analog and Digital Electronics
  9: 4, // Power Electronics and Drives
  10: 4 // Digital Processors / Renewable
};

export function getUnitSubTabDefinitions(unitNumber) {
  const n = Number(unitNumber);
  const tabs = [
    { id: 'syllabus', label: 'Syllabus Topics & Notes', estMinutes: 90, route: `/unit/${n}` },
    { id: 'yct', label: 'YCT Questions Practice', estMinutes: 120, route: `/unit/${n}?tab=yct` },
    { id: 'notes', label: 'YCT Capsule Notes', estMinutes: 60, route: `/unit/${n}?tab=notes` },
    { id: 'cheatsheet', label: '1-Page Cheat Sheet', estMinutes: 35, route: `/unit/${n}?tab=cheatsheet` }
  ];
  if (n === 6) {
    tabs.push(
      { id: 'powerlab', label: 'Power Lab (11 Labs + Mock)', estMinutes: 150, route: '/unit/6?tab=powerlab' },
      { id: 'aulinks', label: 'AU Notes & Links', estMinutes: 45, route: '/unit/6?tab=aulinks' }
    );
  } else {
    tabs.push(
      { id: 'unitlab', label: `Unit ${n} Lab (Drill & Calc)`, estMinutes: 75, route: `/unit/${n}?tab=unitlab` },
      { id: 'aulinks', label: 'AU Notes & Links', estMinutes: 40, route: `/unit/${n}?tab=aulinks` }
    );
  }
  return tabs;
}

export const DEFAULT_MONITOR_STATE = {
  activeSession: null, // { id, title, subtitle, route, unitNumber, subTab, topicSlug, targetMinutes, remainingSec, status: 'running'|'paused'|'done', startedAt, lastTickAt, lastReminderAt, completedAt }
  completedSessions: [], // recent 40 completed sessions
  unitSprints: {}, // { [unitNumber]: { unitNumber, totalDays, startedAt, deadlineAt, baseMinutesPerDay, subTabs: {}, topics: {}, lastReminderAt } }
  wellbeingByDate: {}, // { 'YYYY-MM-DD': { activeMinutes, focusMinutes, breakCount, lateNightMinutes, continuousFocusMin, hourlyMinutes: {}, lastBreakAt, lastEyeReminderAt, lastLateReminderAt, lastFatigueReminderAt, sessionsCompleted } }
  dailyGoalMinutes: 180,
  targetScore200: 155
};

function pruneDateMap(m = {}, keepDays = 21) {
  const keys = Object.keys(m).sort();
  if (keys.length <= keepDays) return m;
  const out = {};
  keys.slice(-keepDays).forEach((k) => { out[k] = m[k]; });
  return out;
}

export function emitMonitorUpdated({ sync = true } = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-monitor-updated', { detail: { at: Date.now() } }));
    if (sync) {
      window.dispatchEvent(new CustomEvent('ae-eee-state-changed', { detail: { kind: 'study_monitor', at: Date.now() } }));
    }
  }
}

export function loadStudyMonitor() {
  try {
    const raw = localStorage.getItem(MONITOR_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_MONITOR_STATE };
    return {
      ...DEFAULT_MONITOR_STATE,
      ...parsed,
      activeSession: parsed.activeSession && typeof parsed.activeSession === 'object' ? parsed.activeSession : null,
      completedSessions: Array.isArray(parsed.completedSessions) ? parsed.completedSessions.slice(0, 40) : [],
      unitSprints: parsed.unitSprints && typeof parsed.unitSprints === 'object' ? parsed.unitSprints : {},
      wellbeingByDate: parsed.wellbeingByDate && typeof parsed.wellbeingByDate === 'object' ? parsed.wellbeingByDate : {},
      dailyGoalMinutes: Math.max(30, Number(parsed.dailyGoalMinutes || 180)),
      targetScore200: Math.max(120, Math.min(190, Math.round(Number(parsed.targetScore200 || 155))))
    };
  } catch {
    return { ...DEFAULT_MONITOR_STATE };
  }
}

export function saveStudyMonitor(next, { sync = true } = {}) {
  const clean = {
    ...DEFAULT_MONITOR_STATE,
    ...next,
    completedSessions: Array.isArray(next?.completedSessions) ? next.completedSessions.slice(0, 40) : [],
    wellbeingByDate: pruneDateMap(next?.wellbeingByDate || {}, 21)
  };
  try {
    localStorage.setItem(MONITOR_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  emitMonitorUpdated({ sync });
  return clean;
}

export function formatCountdownMMSS(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec || 0)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatMinutesReadable(mins) {
  const m = Math.max(0, Math.round(Number(mins || 0)));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r > 0 ? `${h}h ${r}m` : `${h}h`;
}

// ---------------------------------------------------------------------------
// 1. Live Study Countdown Session (Dashboard blocks, Unit sub-tabs, Topics)
// ---------------------------------------------------------------------------

export function getLiveRemainingSec(session, nowMs = Date.now()) {
  if (!session) return 0;
  if (session.status !== 'running') return Math.max(0, Math.floor(Number(session.remainingSec || 0)));
  const lastMs = session.lastTickAt ? new Date(session.lastTickAt).getTime() : nowMs;
  const elapsed = Math.max(0, Math.floor((nowMs - lastMs) / 1000));
  return Math.max(0, Math.floor(Number(session.remainingSec || 0)) - elapsed);
}

export function startCountdownSession({
  id,
  title,
  subtitle = '',
  targetMinutes = 25,
  route = '/',
  unitNumber = null,
  subTab = '',
  topicSlug = ''
}) {
  const cur = loadStudyMonitor();
  const mins = Math.max(1, Math.min(240, Number(targetMinutes || 25)));
  const nowIso = new Date().toISOString();

  // Also stamp startedAt inside the unit sprint if tied to a unit sub-tab or topic
  const unitSprints = { ...(cur.unitSprints || {}) };
  if (unitNumber && unitSprints[unitNumber]) {
    const sp = { ...unitSprints[unitNumber] };
    if (subTab) {
      const prevSub = sp.subTabs?.[subTab] || {};
      sp.subTabs = {
        ...(sp.subTabs || {}),
        [subTab]: { ...prevSub, startedAt: prevSub.startedAt || nowIso }
      };
    }
    if (topicSlug) {
      const prevTop = sp.topics?.[topicSlug] || {};
      sp.topics = {
        ...(sp.topics || {}),
        [topicSlug]: { ...prevTop, startedAt: prevTop.startedAt || nowIso }
      };
    }
    unitSprints[unitNumber] = sp;
  }

  return saveStudyMonitor({
    ...cur,
    unitSprints,
    activeSession: {
      id: String(id || `ses_${Date.now()}`),
      title: String(title || 'Study Session'),
      subtitle: String(subtitle || ''),
      targetMinutes: mins,
      remainingSec: mins * 60,
      route: route && String(route).startsWith('/') ? route : '/',
      unitNumber: unitNumber ? Number(unitNumber) : null,
      subTab: String(subTab || ''),
      topicSlug: String(topicSlug || ''),
      status: 'running',
      startedAt: nowIso,
      lastTickAt: nowIso,
      lastReminderAt: nowIso
    }
  });
}

export function pauseCountdownSession() {
  const cur = loadStudyMonitor();
  if (!cur.activeSession) return cur;
  const rem = getLiveRemainingSec(cur.activeSession);
  return saveStudyMonitor({
    ...cur,
    activeSession: {
      ...cur.activeSession,
      remainingSec: rem,
      status: 'paused',
      lastTickAt: new Date().toISOString(),
      lastReminderAt: new Date().toISOString()
    }
  });
}

export function resumeCountdownSession() {
  const cur = loadStudyMonitor();
  if (!cur.activeSession) return cur;
  const nowIso = new Date().toISOString();
  return saveStudyMonitor({
    ...cur,
    activeSession: {
      ...cur.activeSession,
      status: 'running',
      lastTickAt: nowIso,
      lastReminderAt: nowIso
    }
  });
}

export function cancelCountdownSession() {
  const cur = loadStudyMonitor();
  return saveStudyMonitor({ ...cur, activeSession: null });
}

export function completeCountdownSession() {
  const cur = loadStudyMonitor();
  const ses = cur.activeSession;
  if (!ses) return cur;

  const rem = getLiveRemainingSec(ses);
  const spentMin = Math.max(1, Math.round((ses.targetMinutes * 60 - rem) / 60));
  const nowIso = new Date().toISOString();
  const todayKey = getLocalDateKey();

  // Credit minutes into today's wellbeing log
  const day = { ...(cur.wellbeingByDate?.[todayKey] || {}) };
  day.sessionsCompleted = Number(day.sessionsCompleted || 0) + 1;

  // Also credit into unit sprint if applicable
  const unitSprints = { ...(cur.unitSprints || {}) };
  if (ses.unitNumber && unitSprints[ses.unitNumber]) {
    const sp = { ...unitSprints[ses.unitNumber] };
    if (ses.subTab) {
      const prevSub = sp.subTabs?.[ses.subTab] || {};
      sp.subTabs = {
        ...(sp.subTabs || {}),
        [ses.subTab]: {
          ...prevSub,
          done: true,
          completedAt: nowIso,
          minutesSpent: Number(prevSub.minutesSpent || 0) + spentMin
        }
      };
    }
    if (ses.topicSlug) {
      const prevTop = sp.topics?.[ses.topicSlug] || {};
      sp.topics = {
        ...(sp.topics || {}),
        [ses.topicSlug]: {
          ...prevTop,
          done: true,
          completedAt: nowIso,
          minutesSpent: Number(prevTop.minutesSpent || 0) + spentMin
        }
      };
    }
    unitSprints[ses.unitNumber] = sp;
  }

  const finishedRecord = {
    id: ses.id,
    title: ses.title,
    route: ses.route,
    unitNumber: ses.unitNumber,
    subTab: ses.subTab,
    spentMinutes: spentMin,
    targetMinutes: ses.targetMinutes,
    completedAt: nowIso
  };

  return saveStudyMonitor({
    ...cur,
    activeSession: null,
    completedSessions: [finishedRecord, ...(cur.completedSessions || [])].slice(0, 40),
    unitSprints,
    wellbeingByDate: { ...(cur.wellbeingByDate || {}), [todayKey]: day }
  });
}

// ---------------------------------------------------------------------------
// 2. Persistent 4-Day Unit Sprints (Once started stays open, converts to Progress + Extend)
// ---------------------------------------------------------------------------

export function getRunningUnitSprint(monitorOverride = null) {
  const cur = monitorOverride || loadStudyMonitor();
  const list = Object.values(cur.unitSprints || {});
  return list.find((sp) => sp && sp.startedAt && (sp.status === 'running' || !sp.status)) || null;
}

export function getRunningUnitNumber(monitorOverride = null) {
  const sp = getRunningUnitSprint(monitorOverride);
  return sp ? Number(sp.unitNumber) : null;
}

export function formatShortDate(dateKeyOrIso) {
  if (!dateKeyOrIso) return '';
  try {
    const d = dateKeyOrIso.length === 10
      ? new Date(`${dateKeyOrIso}T00:00:00`)
      : new Date(dateKeyOrIso);
    if (Number.isNaN(d.getTime())) return String(dateKeyOrIso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return String(dateKeyOrIso);
  }
}

export function startUnitSprint(unitNumber, totalDaysOverride = null) {
  const n = Number(unitNumber);
  if (!n || n < 1 || n > 10) return loadStudyMonitor();
  const cur = loadStudyMonitor();
  const existing = cur.unitSprints?.[n];

  // Strict single active unit lock: block starting/resuming if another unit is currently running
  const running = getRunningUnitSprint(cur);
  if (running && Number(running.unitNumber) !== n) {
    return cur;
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Resume a previously stopped/paused unit from its exact frozen active day & elapsed time
  if (existing && existing.startedAt) {
    const isAlreadyRunning = existing.status === 'running' || !existing.status;
    if (isAlreadyRunning) return cur;

    const totalDays = Math.max(1, Number(existing.totalDays || totalDaysOverride || DEFAULT_UNIT_SPRINT_DAYS[n] || 4));
    const savedElapsedMs = Math.max(0, Number(existing.elapsedActiveMs || 0));
    const remainingMs = Math.max(0, totalDays * 86400000 - savedElapsedMs);
    const nextDeadlineIso = new Date(nowMs + remainingMs).toISOString();

    return saveStudyMonitor({
      ...cur,
      unitSprints: {
        ...(cur.unitSprints || {}),
        [n]: {
          ...existing,
          totalDays,
          status: 'running',
          activeStartedAt: nowIso,
          pausedAt: '',
          elapsedActiveMs: savedElapsedMs,
          deadlineAt: nextDeadlineIso,
          lastActionAt: nowIso,
          lastReminderAt: ''
        }
      }
    });
  }

  // Brand-new manual start
  const totalDays = Math.max(
    1,
    Math.min(14, Math.floor(Number(totalDaysOverride || DEFAULT_UNIT_SPRINT_DAYS[n] || 4)))
  );
  const defs = getUnitSubTabDefinitions(n);
  const totalEstMinutes = defs.reduce((sum, t) => sum + t.estMinutes, 0);
  const baseMinutesPerDay = Math.ceil(totalEstMinutes / totalDays);
  const deadlineIso = new Date(nowMs + totalDays * 86400000).toISOString();

  const subTabs = {};
  defs.forEach((d) => {
    subTabs[d.id] = { done: false, minutesSpent: 0, startedAt: '' };
  });

  return saveStudyMonitor({
    ...cur,
    unitSprints: {
      ...(cur.unitSprints || {}),
      [n]: {
        unitNumber: n,
        totalDays,
        extendedDays: 0,
        status: 'running',
        startedAt: nowIso,
        activeStartedAt: nowIso,
        elapsedActiveMs: 0,
        pausedAt: '',
        stoppedDateKey: '',
        lastActionAt: nowIso,
        deadlineAt: deadlineIso,
        baseMinutesPerDay,
        subTabs,
        topics: {},
        lastReminderAt: ''
      }
    }
  });
}

export function stopUnitSprint(unitNumber) {
  const n = Number(unitNumber);
  if (!n || n < 1 || n > 10) return loadStudyMonitor();
  const cur = loadStudyMonitor();
  const existing = cur.unitSprints?.[n];
  if (!existing || !existing.startedAt) return cur;
  if (existing.status === 'paused') return cur;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const totalDays = Math.max(1, Number(existing.totalDays || 4));
  const activeStartMs = new Date(existing.activeStartedAt || existing.startedAt).getTime();
  const deltaMs = Number.isFinite(activeStartMs) ? Math.max(0, nowMs - activeStartMs) : 0;
  const elapsedActiveMs = Math.max(0, Number(existing.elapsedActiveMs || 0) + deltaMs);
  const remainingMs = Math.max(0, totalDays * 86400000 - elapsedActiveMs);

  // Also pause any running countdown timer that belongs to this unit
  let activeSession = cur.activeSession;
  if (activeSession && Number(activeSession.unitNumber) === n && activeSession.status === 'running') {
    activeSession = {
      ...activeSession,
      remainingSec: getLiveRemainingSec(activeSession, nowMs),
      status: 'paused',
      lastTickAt: nowIso
    };
  }

  return saveStudyMonitor({
    ...cur,
    activeSession,
    unitSprints: {
      ...(cur.unitSprints || {}),
      [n]: {
        ...existing,
        status: 'paused',
        activeStartedAt: '',
        elapsedActiveMs,
        pausedAt: nowIso,
        stoppedDateKey: getLocalDateKey(new Date(nowMs)),
        deadlineAt: new Date(nowMs + remainingMs).toISOString(),
        lastActionAt: nowIso
      }
    }
  });
}

export function extendUnitSprintDays(unitNumber, addDays = 1) {
  const n = Number(unitNumber);
  if (!n || n < 1 || n > 10) return loadStudyMonitor();
  const cur = loadStudyMonitor();
  const existing = cur.unitSprints?.[n];
  if (!existing || !existing.startedAt) {
    // Manual-only start: never auto-start a unit sprint on extend
    return cur;
  }
  const add = Math.max(1, Math.min(7, Math.floor(Number(addDays || 1))));
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const nextTotalDays = Math.max(1, Number(existing.totalDays || 4)) + add;
  const nextExtendedDays = Number(existing.extendedDays || 0) + add;
  const isPaused = existing.status === 'paused';

  let nextDeadlineIso = existing.deadlineAt;
  if (!isPaused) {
    const baseDeadlineMs = existing.deadlineAt ? new Date(existing.deadlineAt).getTime() : nowMs;
    nextDeadlineIso = new Date(Math.max(nowMs, baseDeadlineMs) + add * 86400000).toISOString();
  }

  return saveStudyMonitor({
    ...cur,
    unitSprints: {
      ...(cur.unitSprints || {}),
      [n]: {
        ...existing,
        totalDays: nextTotalDays,
        extendedDays: nextExtendedDays,
        deadlineAt: nextDeadlineIso,
        lastActionAt: nowIso,
        lastReminderAt: ''
      }
    }
  });
}

export function toggleUnitSprintSubTab(unitNumber, subTabId) {
  const n = Number(unitNumber);
  const cur = loadStudyMonitor();
  const existing = cur.unitSprints?.[n];
  if (!existing || !existing.startedAt) {
    // Manual-only start: never auto-start a sprint when checking a sub-tab
    return cur;
  }
  const prevSub = existing.subTabs?.[subTabId] || {};
  const nextDone = !prevSub.done;
  const nextSub = {
    ...prevSub,
    done: nextDone,
    completedAt: nextDone ? new Date().toISOString() : ''
  };
  return saveStudyMonitor({
    ...cur,
    unitSprints: {
      ...(cur.unitSprints || {}),
      [n]: {
        ...existing,
        lastActionAt: new Date().toISOString(),
        subTabs: { ...(existing.subTabs || {}), [subTabId]: nextSub }
      }
    }
  });
}

export function resetUnitSprint(unitNumber) {
  // Kept for backwards API compatibility; active sprints stay open in UI
  const n = Number(unitNumber);
  const cur = loadStudyMonitor();
  const nextSprints = { ...(cur.unitSprints || {}) };
  delete nextSprints[n];
  return saveStudyMonitor({ ...cur, unitSprints: nextSprints });
}

export function computeUnitSprintStatus(sprint, nowMs = Date.now(), unitMeta = null) {
  if (!sprint || !sprint.unitNumber || !sprint.startedAt) return null;
  const defs = getUnitSubTabDefinitions(sprint.unitNumber);
  const totalDays = Math.max(1, Number(sprint.totalDays || 4));
  const extendedDays = Math.max(0, Number(sprint.extendedDays || 0));
  const isPaused = sprint.status === 'paused';
  const isRunning = !isPaused;
  const savedElapsedMs = Math.max(0, Number(sprint.elapsedActiveMs || 0));
  const activeStartMs = new Date(sprint.activeStartedAt || sprint.startedAt).getTime();
  const liveDeltaMs = isRunning && Number.isFinite(activeStartMs) ? Math.max(0, nowMs - activeStartMs) : 0;

  const elapsedMs = Math.max(0, savedElapsedMs + liveDeltaMs);
  const remainingMs = Math.max(0, totalDays * 86400000 - elapsedMs);
  const elapsedDays = Math.min(totalDays, elapsedMs / 86400000);
  const remainingDaysExact = remainingMs / 86400000;
  const remainingHours = Math.ceil(remainingMs / 3600000);
  const currentDayNum = Math.min(totalDays, Math.floor(elapsedDays) + 1);
  const stoppedDateKey = sprint.stoppedDateKey || '';
  const stoppedDateLabel = isPaused
    ? formatShortDate(stoppedDateKey || sprint.pausedAt)
    : '';

  const tabs = defs.map((d) => {
    const st = sprint.subTabs?.[d.id] || {};
    return {
      ...d,
      done: Boolean(st.done),
      startedAt: st.startedAt || '',
      minutesSpent: Number(st.minutesSpent || 0),
      completedAt: st.completedAt || ''
    };
  });

  const subTabsDone = tabs.filter((t) => t.done).length;
  const subTabsTotal = tabs.length;
  const remainingTabs = tabs.filter((t) => !t.done);
  const remainingEstMinutes = remainingTabs.reduce(
    (sum, t) => sum + Math.max(15, t.estMinutes - Math.min(t.estMinutes - 15, t.minutesSpent)),
    0
  );

  const subTabPct = subTabsTotal ? Math.round((subTabsDone / subTabsTotal) * 100) : 0;
  const hasTopicMeta = Boolean(unitMeta && Number(unitMeta.totalTopics) > 0);
  const topicPct = hasTopicMeta ? Math.max(0, Math.min(100, Number(unitMeta.completionPct || 0))) : 0;

  let studyPct = subTabPct;
  if (hasTopicMeta) {
    studyPct = remainingTabs.length === 0
      ? 100
      : Math.min(100, Math.round(subTabPct * 0.55 + topicPct * 0.45));
  }
  const remainingPct = Math.max(0, 100 - studyPct);
  const isCompleted = remainingTabs.length === 0 || studyPct >= 100;
  const completionPct = isCompleted ? 100 : studyPct;

  const effectiveDaysLeft = remainingMs > 0 ? Math.max(0.5, remainingDaysExact) : 0.5;
  const requiredMinutesPerDay = isCompleted
    ? 0
    : Math.ceil(remainingEstMinutes / effectiveDaysLeft);
  const baseMinutesPerDay = Math.max(
    30,
    Number(sprint.baseMinutesPerDay || Math.ceil(defs.reduce((s, d) => s + d.estMinutes, 0) / totalDays))
  );
  const extraMinutesPerDay = Math.max(0, requiredMinutesPerDay - baseMinutesPerDay);
  const isOverdue = !isCompleted && remainingMs <= 0;

  const daysRemainingCeil = isCompleted
    ? 0
    : isOverdue
    ? 0
    : remainingDaysExact >= 1
    ? Math.ceil(remainingDaysExact)
    : remainingMs > 0
    ? 1
    : 0;

  let remainingDaysLabel = 'Completed!';
  if (!isCompleted) {
    if (isOverdue) {
      remainingDaysLabel = 'Expired · Extend Days';
    } else if (remainingHours <= 12) {
      remainingDaysLabel = `${Math.max(1, remainingHours)}h left (Final Day)`;
    } else if (daysRemainingCeil === 1) {
      remainingDaysLabel = '1 day left';
    } else {
      remainingDaysLabel = `${daysRemainingCeil} days left`;
    }
  }

  const expectedPct = Math.min(100, Math.round((elapsedDays / totalDays) * 100));
  const needsStudyFast = isRunning && !isCompleted && (
    isOverdue ||
    remainingDaysExact <= 1.25 ||
    studyPct + 10 < expectedPct ||
    extraMinutesPerDay >= 15
  );
  const canExtend = !isCompleted && (
    isOverdue ||
    remainingDaysExact <= 1.5 ||
    currentDayNum >= totalDays
  );

  let urgency = 'on_track';
  let statusLabel = 'Running';
  let compressionMessage = `${studyPct}% studied · ${remainingPct}% left · ${remainingDaysLabel}. Target ${formatMinutesReadable(requiredMinutesPerDay)}/day inside ${totalDays} days.`;
  let studyFastMessage = `Keep steady: ${studyPct}% studied, ${remainingPct}% remaining (${remainingDaysLabel}).`;

  if (isCompleted) {
    urgency = 'completed';
    statusLabel = 'Completed (100% Studied)';
    compressionMessage = `All ${subTabsTotal} sub-tabs completed (${totalDays}d sprint${extendedDays > 0 ? `, extended +${extendedDays}d` : ''})!`;
    studyFastMessage = `Unit ${sprint.unitNumber} 100% studied inside your ${totalDays}-day plan!`;
  } else if (isPaused) {
    urgency = 'paused';
    const dayNote = `Day ${currentDayNum} of ${totalDays}`;
    const whenNote = stoppedDateLabel ? ` · Stopped on ${stoppedDateLabel}` : '';
    remainingDaysLabel = `Paused · ${dayNote}`;
    statusLabel = `Stopped on Day ${currentDayNum}${whenNote}`;
    compressionMessage = `Paused at ${dayNote}${whenNote}. Timer is frozen — tap Resume whenever you are ready to continue (${daysRemainingCeil || 1} day(s) left).`;
    studyFastMessage = `Paused at ${dayNote}${whenNote}. ${remainingPct}% remaining.`;
  } else if (isOverdue) {
    urgency = 'critical';
    statusLabel = `${totalDays}-Day Window Ended — Extend or Finish Fast`;
    compressionMessage = `${totalDays}-day limit reached with ${remainingPct}% still remaining (${studyPct}% studied). Study fast today or tap Extend Days (+1d / +2d).`;
    studyFastMessage = `Study Fast! ${totalDays} days finished with ${remainingPct}% left — complete now or extend deadline.`;
  } else if (remainingDaysExact <= 1.25 || extraMinutesPerDay >= 45) {
    urgency = 'critical';
    statusLabel = `Study Fast! (${remainingDaysLabel})`;
    compressionMessage = `Day ${currentDayNum}/${totalDays}: ${studyPct}% studied, ${remainingPct}% left! Push to ${formatMinutesReadable(requiredMinutesPerDay)}/day or extend if needed.`;
    studyFastMessage = `Study Fast! ${remainingDaysLabel} — ${remainingPct}% left (${formatMinutesReadable(requiredMinutesPerDay)}/day pace).`;
  } else if (needsStudyFast) {
    urgency = 'tight';
    statusLabel = `Behind Pace · Study Fast`;
    compressionMessage = `${studyPct}% studied vs ${expectedPct}% target pace (${remainingPct}% remaining). Increase to ${formatMinutesReadable(requiredMinutesPerDay)}/day to finish on time.`;
    studyFastMessage = `Study Fast! ${studyPct}% done (${expectedPct}% expected) with ${remainingDaysLabel}.`;
  }

  return {
    unitNumber: sprint.unitNumber,
    status: isPaused ? 'paused' : 'running',
    isRunning,
    isPaused,
    stoppedDateKey,
    stoppedDateLabel,
    elapsedActiveMs: elapsedMs,
    totalDays,
    extendedDays,
    currentDayNum,
    remainingHours,
    remainingDaysExact,
    daysRemainingCeil,
    remainingDaysLabel,
    baseMinutesPerDay,
    requiredMinutesPerDay,
    extraMinutesPerDay,
    remainingEstMinutes,
    completionPct,
    studyPct: isCompleted ? 100 : studyPct,
    remainingPct: isCompleted ? 0 : remainingPct,
    subTabPct,
    topicPct,
    expectedPct,
    subTabsDone,
    subTabsTotal,
    tabs,
    nextTab: remainingTabs[0] || null,
    isCompleted,
    isOverdue,
    needsStudyFast,
    canExtend,
    urgency,
    statusLabel,
    compressionMessage,
    studyFastMessage,
    deadlineAt: sprint.deadlineAt,
    startedAt: sprint.startedAt,
    pausedAt: sprint.pausedAt || ''
  };
}

// ---------------------------------------------------------------------------
// 3. Wellbeing & Usage Tracking + Automated Reminder Checks
// ---------------------------------------------------------------------------

export function recordActiveStudyMinute() {
  const cur = loadStudyMonitor();
  const todayKey = getLocalDateKey();
  const now = new Date();
  const hourKey = String(now.getHours());
  const isLateNight = now.getHours() >= 23 || now.getHours() < 5;

  const day = { ...(cur.wellbeingByDate?.[todayKey] || {}) };
  const hourly = { ...(day.hourlyMinutes || {}) };

  day.activeMinutes = Number(day.activeMinutes || 0) + 1;
  day.focusMinutes = Number(day.focusMinutes || 0) + 1;
  day.continuousFocusMin = Number(day.continuousFocusMin || 0) + 1;
  if (isLateNight) day.lateNightMinutes = Number(day.lateNightMinutes || 0) + 1;
  hourly[hourKey] = Number(hourly[hourKey] || 0) + 1;
  day.hourlyMinutes = hourly;

  // Keep running countdown remainingSec synced on disk
  let activeSession = cur.activeSession;
  if (activeSession && activeSession.status === 'running') {
    const rem = getLiveRemainingSec(activeSession);
    activeSession = {
      ...activeSession,
      remainingSec: rem,
      lastTickAt: now.toISOString()
    };
  }

  const shouldSyncNow = Number(day.activeMinutes || 0) % 5 === 0;
  return saveStudyMonitor(
    {
      ...cur,
      activeSession,
      wellbeingByDate: { ...(cur.wellbeingByDate || {}), [todayKey]: day }
    },
    { sync: shouldSyncNow }
  );
}

export function recordBreakTaken() {
  const cur = loadStudyMonitor();
  const todayKey = getLocalDateKey();
  const day = { ...(cur.wellbeingByDate?.[todayKey] || {}) };
  day.breakCount = Number(day.breakCount || 0) + 1;
  day.continuousFocusMin = 0;
  day.lastBreakAt = new Date().toISOString();
  return saveStudyMonitor({
    ...cur,
    wellbeingByDate: { ...(cur.wellbeingByDate || {}), [todayKey]: day }
  });
}

export function updateDailyGoalMinutes(mins) {
  const cur = loadStudyMonitor();
  return saveStudyMonitor({ ...cur, dailyGoalMinutes: Math.max(30, Math.min(720, Number(mins || 180))) });
}

export function updateTargetScore200(score) {
  const cur = loadStudyMonitor();
  return saveStudyMonitor({ ...cur, targetScore200: Math.max(120, Math.min(190, Math.round(Number(score || 155)))) });
}

/**
 * Called by StudyNotificationDaemon every 30s to fire:
 *  - Countdown finished / paused reminders
 *  - Fixed-deadline Unit Sprint compression reminders
 *  - Wellbeing eye-break, late-night & fatigue reminders
 */
export async function checkMonitorAndWellbeingAlerts() {
  const notifSt = loadNotifState();
  if (!notifSt.enabled) return null;

  const cur = loadStudyMonitor();
  const nowMs = Date.now();
  const now = new Date(nowMs);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayKey = getLocalDateKey();
  const day = { ...(cur.wellbeingByDate?.[todayKey] || {}) };

  // 1) Active Countdown Alerts
  if (notifSt.countdownAlerts !== false && cur.activeSession) {
    const ses = cur.activeSession;
    const rem = getLiveRemainingSec(ses, nowMs);
    const lastRemMs = ses.lastReminderAt ? new Date(ses.lastReminderAt).getTime() : 0;

    if (ses.status === 'running' && rem === 0 && nowMs - lastRemMs >= 5 * 60 * 1000) {
      if (canFireNotificationNow(notifSt, 'countdown_done', { nowMs })) {
        saveStudyMonitor({
          ...cur,
          activeSession: { ...ses, remainingSec: 0, status: 'paused', lastReminderAt: now.toISOString() }
        });
        await fireLocalNotification({
          id: `cd_done_${ses.id}`,
          kind: 'countdown',
          kindOverride: 'countdown_done',
          priority: 'high',
          title: `⏱ Timer Complete: ${ses.title}`,
          body: `Your ${ses.targetMinutes}-min countdown finished! Mark it complete or extend to keep momentum.`,
          route: ses.route || '/monitor',
          actionLabel: 'Review Session',
          tag: `ae-cd-done-${ses.id}`
        });
        return 'countdown_done';
      }
    }

    if (ses.status === 'paused' && nowMs - lastRemMs >= 60 * 60 * 1000) {
      if (canFireNotificationNow(notifSt, 'countdown', { nowMs })) {
        saveStudyMonitor({
          ...cur,
          activeSession: { ...ses, lastReminderAt: now.toISOString() }
        });
        await fireLocalNotification({
          id: `cd_pause_${ses.id}`,
          kind: 'countdown',
          priority: 'normal',
          title: `⏸ Session Paused: ${ses.title}`,
          body: `${formatCountdownMMSS(rem)} remaining! Resume when ready.`,
          route: ses.route || '/monitor',
          actionLabel: 'Resume Now',
          tag: `ae-cd-pause-${ses.id}`
        });
        return 'countdown_paused';
      }
    }
  }

  // 2) Unit Sprint Study-Fast & Extension Alerts (optional toggle + calm 6h/12h cooldown)
  if (notifSt.sprintAlerts === true && canFireNotificationNow(notifSt, 'sprint', { nowMs }) && nowMin >= 8 * 60 && nowMin <= 21 * 60 + 30) {
    for (const key of Object.keys(cur.unitSprints || {})) {
      const sp = cur.unitSprints[key];
      const status = computeUnitSprintStatus(sp, nowMs);
      if (!status || status.isPaused || status.isCompleted || !status.needsStudyFast) continue;
      const lastMs = sp.lastReminderAt ? new Date(sp.lastReminderAt).getTime() : 0;
      const intervalMs = (status.isOverdue || status.remainingDaysExact <= 1.25)
        ? 6 * 60 * 60 * 1000
        : 12 * 60 * 60 * 1000;
      if (nowMs - lastMs >= intervalMs) {
        saveStudyMonitor({
          ...cur,
          unitSprints: {
            ...cur.unitSprints,
            [key]: { ...sp, lastReminderAt: now.toISOString() }
          }
        });
        await fireLocalNotification({
          id: `sprint_${sp.unitNumber}`,
          kind: 'sprint',
          priority: 'normal',
          title: `⚡ Unit ${sp.unitNumber}: Study Fast (${status.remainingDaysLabel})`,
          body: `${status.studyPct}% studied · ${status.remainingPct}% left. ${status.canExtend ? 'Finish fast or extend days inside Unit Sprint!' : status.compressionMessage}`,
          route: status.nextTab?.route || `/unit/${sp.unitNumber}`,
          actionLabel: status.canExtend ? 'Study / Extend' : `Open Unit ${sp.unitNumber}`,
          tag: `ae-sprint-${todayKey}-u${sp.unitNumber}`
        });
        return 'sprint';
      }
    }
  }

  // 3) Wellbeing Alerts (eye-break, late-night) — respect daily cap & cooldown
  if (notifSt.wellbeingAlerts !== false && canFireNotificationNow(notifSt, 'wellbeing', { nowMs })) {
    const contMin = Number(day.continuousFocusMin || 0);
    const lastEyeMs = day.lastEyeReminderAt ? new Date(day.lastEyeReminderAt).getTime() : 0;
    if (contMin >= 60 && nowMs - lastEyeMs >= 90 * 60 * 1000) {
      day.lastEyeReminderAt = now.toISOString();
      saveStudyMonitor({ ...cur, wellbeingByDate: { ...(cur.wellbeingByDate || {}), [todayKey]: day } });
      await fireLocalNotification({
        id: 'wb_eye',
        kind: 'wellbeing',
        title: '🌿 60-Min Focus — Take a 2-Min Break',
        body: 'Rest your eyes (20-20-20 rule), stretch your shoulders & drink water.',
        route: '/monitor?tab=wellbeing',
        actionLabel: 'Log Break',
        tag: `ae-wb-eye-${todayKey}`
      });
      return 'wellbeing_eye';
    }

    const lastLateMs = day.lastLateReminderAt ? new Date(day.lastLateReminderAt).getTime() : 0;
    if (nowMin >= 22 * 60 + 45 && nowMs - lastLateMs >= 6 * 60 * 60 * 1000) {
      day.lastLateReminderAt = now.toISOString();
      saveStudyMonitor({ ...cur, wellbeingByDate: { ...(cur.wellbeingByDate || {}), [todayKey]: day } });
      await fireLocalNotification({
        id: 'wb_sleep',
        kind: 'wellbeing',
        title: '🌙 Wind Down for Quality Sleep',
        body: 'Sleep consolidates formulas better than late cramming. Wrap up and review mistakes fresh tomorrow!',
        route: '/monitor?tab=wellbeing',
        actionLabel: 'View Wellbeing',
        tag: `ae-wb-sleep-${todayKey}`
      });
      return 'wellbeing_sleep';
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// 4. Whole-App Diagrammatic Analytics & Personal Improvement Logic Engine
// ---------------------------------------------------------------------------

function readSafeJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function buildMonitorAnalytics({ units = [], recentMocks = [], attendance = null } = {}) {
  const monitor = loadStudyMonitor();
  const goals = loadStudyGoals();
  const notif = loadNotifState();
  const pyqProg = getPyqBatchProgress();
  const mistakeState = loadMistakesStore();
  const yctProg = readSafeJson('ae_eee_yct1_progress_v1', { answers: {}, bookmarks: {} });
  const yctNotes = readSafeJson('ae_eee_yct_notes_v1', { readPages: {}, bookmarks: {}, cheatMastery: {} });
  const v5 = readSafeJson('ae_eee_unit5_videos_v1', { watchedScenes: {}, completedLessons: {} });
  const vExtra = readSafeJson('ae_eee_extra_videos_v1', { watchedScenes: {}, completedLessons: {} });

  const todayKey = getLocalDateKey();
  const todayWb = monitor.wellbeingByDate?.[todayKey] || {};
  const todayMinutes = Number(todayWb.activeMinutes || 0);
  const goalMinutes = Number(monitor.dailyGoalMinutes || 180);

  // YCT stats
  const yctAnswers = Object.values(yctProg?.answers || {});
  const yctAttempted = yctAnswers.length;
  const yctCorrect = yctAnswers.filter((a) => a && a.isCorrect).length;
  const yctWrong = Math.max(0, yctAttempted - yctCorrect);

  // Mistakes notebook stats
  const mistakeItems = Object.values(mistakeState?.items || {});
  const unresolvedMistakes = mistakeItems.filter((m) => m && !isMistakeMastered(m)).length;
  const clearedMistakes = Math.max(0, mistakeItems.length - unresolvedMistakes);

  // Mock stats
  const mockAttempted = recentMocks.reduce((s, m) => s + Number(m.total_questions || m.totalQuestions || 0), 0);
  const mockCorrect = recentMocks.reduce((s, m) => s + Number(m.correct_count || m.correctCount || 0), 0);
  const mockWrong = recentMocks.reduce((s, m) => s + Number(m.wrong_count || m.wrongCount || 0), 0);

  const totalPracticed = yctAttempted + mockAttempted;
  const totalCorrect = yctCorrect + mockCorrect;
  const totalWrong = yctWrong + mockWrong;
  const accuracyPct = totalPracticed > 0 ? Math.round((totalCorrect / totalPracticed) * 100) : 0;

  // Mistake counts per unit
  const mistakesByUnit = {};
  mistakeItems.forEach((m) => {
    const u = Number(m?.unitNumber || 0);
    if (!u) return;
    if (!mistakesByUnit[u]) mistakesByUnit[u] = { total: 0, unresolved: 0 };
    mistakesByUnit[u].total++;
    if (!isMistakeMastered(m)) mistakesByUnit[u].unresolved++;
  });

  // Per-unit breakdown for all 10 units
  const unitRows = (units.length ? units : Array.from({ length: 10 }, (_, i) => ({
    unitNumber: i + 1,
    romanNumeral: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i],
    title: `Unit ${i + 1}`,
    completionPct: 0,
    completedTopics: 0,
    totalTopics: 0,
    questionWeightage: 20
  }))).map((u) => {
    const num = Number(u.unitNumber);
    const syllabusPct = Math.min(100, Math.round(Number(u.completionPct || 0)));
    const sp = monitor.unitSprints?.[num] ? computeUnitSprintStatus(monitor.unitSprints[num], Date.now(), u) : null;
    const mInfo = mistakesByUnit[num] || { total: 0, unresolved: 0 };
    const uYct = yctAnswers.filter((a) => Number(a?.unitNumber || 0) === num);
    const uYctCorrect = uYct.filter((a) => a?.isCorrect).length;
    const uAcc = uYct.length > 0 ? Math.round((uYctCorrect / uYct.length) * 100) : null;
    return {
      unitNumber: num,
      romanNumeral: u.romanNumeral || String(num),
      title: u.title || `Unit ${num}`,
      weightage: Number(u.questionWeightage || 20),
      syllabusPct,
      completedTopics: Number(u.completedTopics || 0),
      totalTopics: Number(u.totalTopics || 0),
      yctDone: uYct.length,
      accuracyPct: uAcc,
      wrongCount: mInfo.total,
      unresolvedMistakes: mInfo.unresolved,
      sprint: sp
    };
  });

  const avgSyllabusPct = unitRows.length
    ? Math.round(unitRows.reduce((s, r) => s + r.syllabusPct, 0) / unitRows.length)
    : 0;
  const notesReadCount = Object.keys(yctNotes?.readPages || {}).length;
  const cheatMasteredCount = Object.values(yctNotes?.cheatMastery || {}).filter(Boolean).length;
  const videosWatchedCount =
    Object.keys(v5?.watchedScenes || {}).length + Object.keys(vExtra?.watchedScenes || {}).length;

  // Weighted whole-app mastery percentage
  const yctScorePct = Math.min(100, Math.round((yctAttempted / 300) * 100));
  const notesScorePct = Math.min(100, Math.round((notesReadCount / 60) * 100));
  const videosScorePct = Math.min(100, Math.round((videosWatchedCount / 25) * 100));
  const mistakesClearedPct = mistakeItems.length > 0
    ? Math.round((clearedMistakes / mistakeItems.length) * 100)
    : 100;

  const overallAppPct = Math.min(
    100,
    Math.round(
      avgSyllabusPct * 0.40 +
      yctScorePct * 0.25 +
      notesScorePct * 0.15 +
      videosScorePct * 0.10 +
      mistakesClearedPct * 0.10
    )
  );

  // 7-day study time chart
  const last7Days = [];
  let streakDays = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dk = getLocalDateKey(d);
    const wb = monitor.wellbeingByDate?.[dk] || {};
    const mins = Number(wb.activeMinutes || 0);
    const goalLogCount = Number(goals.log?.[dk]?.answered ?? goals.log?.[dk] ?? 0);
    last7Days.push({
      dateKey: dk,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      minutes: mins,
      breaks: Number(wb.breakCount || 0),
      goalPct: Math.min(100, Math.round((mins / goalMinutes) * 100)),
      active: mins >= 10 || goalLogCount > 0
    });
  }
  for (let i = last7Days.length - 1; i >= 0; i--) {
    if (last7Days[i].active) streakDays++;
    else if (i < last7Days.length - 1) break;
  }

  // Peak study hour & 24-hour distribution (last 7 days aggregated)
  const hourlyTotals = Array(24).fill(0);
  last7Days.forEach((d) => {
    const hm = monitor.wellbeingByDate?.[d.dateKey]?.hourlyMinutes || {};
    for (let h = 0; h < 24; h++) hourlyTotals[h] += Number(hm[String(h)] || 0);
  });
  let peakHour = -1;
  let peakHourMins = 0;
  hourlyTotals.forEach((val, h) => {
    if (val > peakHourMins) { peakHourMins = val; peakHour = h; }
  });
  const peakHourLabel =
    peakHour >= 0
      ? `${peakHour % 12 === 0 ? 12 : peakHour % 12}:00 ${peakHour >= 12 ? 'PM' : 'AM'}`
      : 'Not enough data yet';

  // Daily routine completion
  const attDoneMap = attendance?.slotProgressByDate?.[todayKey] || {};
  const attDoneCount = Object.values(attDoneMap).filter(Boolean).length;
  const unreadNotifs = (notif.inbox || []).filter((n) => n && !n.read).length;

  // Wellbeing Score (0–100)
  let wellbeingScore = 82;
  const contFocus = Number(todayWb.continuousFocusMin || 0);
  const breaksToday = Number(todayWb.breakCount || 0);
  const lateMin = Number(todayWb.lateNightMinutes || 0);
  if (contFocus >= 60) wellbeingScore -= 18;
  else if (contFocus >= 45) wellbeingScore -= 8;
  if (todayMinutes >= 60 && breaksToday === 0) wellbeingScore -= 12;
  if (lateMin >= 30) wellbeingScore -= 20;
  else if (lateMin >= 10) wellbeingScore -= 10;
  if (todayMinutes >= 480) wellbeingScore -= 15;
  if (breaksToday >= 2 && todayMinutes >= 45) wellbeingScore += 8;
  if (todayMinutes >= 30 && todayMinutes <= 360) wellbeingScore += 6;
  wellbeingScore = Math.max(15, Math.min(100, Math.round(wellbeingScore)));

  const wellbeingStatus =
    wellbeingScore >= 80 ? 'Healthy & Balanced' : wellbeingScore >= 60 ? 'Needs a Short Break' : 'Fatigue Risk — Rest';

  // Active unit sprints sorted by urgency (using blended unit meta when available)
  const unitByNum = {};
  unitRows.forEach((r) => { unitByNum[r.unitNumber] = { completionPct: r.syllabusPct, totalTopics: r.totalTopics }; });
  const activeSprints = Object.values(monitor.unitSprints || {})
    .map((sp) => computeUnitSprintStatus(sp, Date.now(), unitByNum[Number(sp.unitNumber)] || null))
    .filter(Boolean)
    .sort((a, b) => {
      const rank = { critical: 0, tight: 1, on_track: 2, paused: 3, completed: 4 };
      return (rank[a.urgency] ?? 9) - (rank[b.urgency] ?? 9);
    });

  // Smart Personal Improvement Suggestions
  const suggestions = [];
  const criticalSprint = activeSprints.find((s) => s.urgency === 'critical' || s.urgency === 'tight');
  if (criticalSprint) {
    suggestions.push({
      id: 'sug_sprint',
      tone: 'danger',
      title: `Unit ${criticalSprint.unitNumber} · Study Fast (${criticalSprint.studyPct}% Done, ${criticalSprint.remainingPct}% Left)`,
      body: criticalSprint.studyFastMessage,
      ctaLabel: `Open ${criticalSprint.nextTab?.label || `Unit ${criticalSprint.unitNumber}`}`,
      route: criticalSprint.nextTab?.route || `/unit/${criticalSprint.unitNumber}`
    });
  }
  if (unresolvedMistakes > 0) {
    suggestions.push({
      id: 'sug_mistakes',
      tone: 'amber',
      title: `Clear ${unresolvedMistakes} Wrong Question${unresolvedMistakes === 1 ? '' : 's'} First`,
      body: 'Fixing repeated mistakes lifts Code 400 score faster than reading new topics. Do 10 mistake cards now!',
      ctaLabel: 'Fix Mistakes',
      route: '/revision?tab=mistakes&focus=1'
    });
  }
  if (pyqProg.pyqsDone < 25) {
    suggestions.push({
      id: 'sug_pyq',
      tone: 'primary',
      title: `Finish Today's Remaining ${25 - pyqProg.pyqsDone} PYQs`,
      body: `You completed ${pyqProg.doneCount}/5 batches (${pyqProg.pyqsDone}/25 PYQs). Knock out the next 5-PYQ batch!`,
      ctaLabel: 'Solve 5 PYQs',
      route: '/pyq-bank'
    });
  }
  const weakestUnit = [...unitRows]
    .filter((r) => r.accuracyPct !== null && r.yctDone >= 3)
    .sort((a, b) => a.accuracyPct - b.accuracyPct)[0];
  if (weakestUnit && weakestUnit.accuracyPct < 70) {
    suggestions.push({
      id: 'sug_weak_unit',
      tone: 'danger',
      title: `Boost Unit ${weakestUnit.romanNumeral} (${weakestUnit.accuracyPct}% Accuracy)`,
      body: `${weakestUnit.title} is currently your lowest-scoring practiced unit. Revise its 1-page cheat sheet + YCT drill.`,
      ctaLabel: `Revise Unit ${weakestUnit.romanNumeral}`,
      route: `/unit/${weakestUnit.unitNumber}?tab=cheatsheet`
    });
  }
  if (contFocus >= 45 || (todayMinutes >= 60 && breaksToday === 0)) {
    suggestions.push({
      id: 'sug_break',
      tone: 'success',
      title: 'Take a 2-Min Eye & Hydration Break',
      body: `You've studied ${contFocus || todayMinutes}m without logging a break. Rest briefly to improve retention & prevent eye strain.`,
      ctaLabel: 'Open Wellbeing',
      route: '/monitor?tab=wellbeing'
    });
  }
  if (lateMin >= 15) {
    suggestions.push({
      id: 'sug_sleep',
      tone: 'amber',
      title: 'Shift Late-Night Revision Earlier',
      body: `You logged ${lateMin}m late-night study today. Consistent sleep before 11 PM improves calculation accuracy.`,
      ctaLabel: 'Adjust Schedule',
      route: '/?attView=today#office-planner'
    });
  }
  if (suggestions.length === 0) {
    suggestions.push({
      id: 'sug_great',
      tone: 'success',
      title: 'Great Study Rhythm!',
      body: 'Start a fixed-day Unit Sprint (like Power Systems in 4 days) or take a timed 200-Q mock to test exam stamina.',
      ctaLabel: 'Start Mock Exam',
      route: '/practice'
    });
  }

  // Advanced 150+/200 Score Blueprint & Live Projection Engine
  const targetScore200 = Math.max(120, Math.min(190, Math.round(Number(monitor.targetScore200 || 155))));
  const rawWeightSum = unitRows.reduce((s, r) => s + Math.max(1, r.weightage), 0) || 200;
  const targetRatio = Math.min(0.95, targetScore200 / 200);

  // Assign higher target efficiency to traditionally high-ROI Code 400 units (Circuits, Machines, Power Systems, Control, Measurements)
  const UNIT_ROI_FACTOR = {
    1: 1.08, // Circuits — high scoring formulas
    2: 0.94, // EMF — tougher 3D concepts
    3: 0.95, // Signals / Analog basics
    4: 1.05, // Electrical Machines — huge weightage & predictable
    5: 1.07, // Measurements — very high accuracy ROI
    6: 1.06, // Power Systems — core AE weightage
    7: 1.04, // Control Systems — quick scoring diagrams
    8: 1.00, // Electronics — moderate
    9: 0.99, // Power Electronics — formulas + converters
    10: 0.96 // Misc / Utilization / Maths
  };

  const preTargets = unitRows.map((u) => {
    const scaledWeight = (Math.max(1, u.weightage) / rawWeightSum) * 200;
    const rawTarget = scaledWeight * Math.min(0.94, targetRatio * (UNIT_ROI_FACTOR[u.unitNumber] || 1));
    return { u, scaledWeight, rawTarget };
  });
  const preSum = preTargets.reduce((s, x) => s + x.rawTarget, 0) || 1;
  const normScale = targetScore200 / preSum;

  const blueprintUnits = preTargets.map(({ u, scaledWeight, rawTarget }) => {
    const weightQs = Math.max(1, Math.round(scaledWeight));
    const targetQs = Math.max(1, Math.min(weightQs, Math.round(rawTarget * normScale)));
    const targetAccPct = Math.round((targetQs / weightQs) * 100);

    // Real projected readiness blends actual practice accuracy (if tried) with syllabus coverage and mistake drag
    const syllabusFactor = (u.syllabusPct / 100) * 0.78; // reading alone caps around 78%
    const practiceFactor = u.accuracyPct !== null
      ? (u.accuracyPct / 100) * 0.92
      : syllabusFactor * 0.75;
    const practiceConfidence = Math.min(1, u.yctDone / 15);
    const mistakePenalty = Math.min(0.18, u.unresolvedMistakes * 0.015);

    const effectiveRate = Math.max(
      0.08,
      Math.min(
        0.95,
        (syllabusFactor * (1 - practiceConfidence) + practiceFactor * practiceConfidence) - mistakePenalty
      )
    );
    const projectedQs = Math.max(0, Math.min(weightQs, Math.round(weightQs * effectiveRate)));
    const gapQs = Math.max(0, targetQs - projectedQs);

    let priorityTier = 'On Track';
    if (gapQs >= 8 || (u.accuracyPct !== null && u.accuracyPct < 60)) priorityTier = 'Critical ROI';
    else if (gapQs >= 4) priorityTier = 'Push Harder';

    return {
      ...u,
      weightQs,
      targetQs,
      targetAccPct,
      projectedQs,
      projectedPct: Math.round((projectedQs / weightQs) * 100),
      gapQs,
      priorityTier
    };
  });

  const projectedScore200 = Math.min(
    200,
    blueprintUnits.reduce((s, r) => s + r.projectedQs, 0)
  );
  const scoreGap200 = Math.max(0, targetScore200 - projectedScore200);
  const projectedReadinessPct = Math.round((projectedScore200 / targetScore200) * 100);

  const bestMockScore200 = recentMocks.reduce((best, m) => {
    const tot = Number(m.total_questions || m.totalQuestions || 0);
    const cor = Number(m.correct_count || m.correctCount || 0);
    if (tot <= 0) return best;
    const scaled = Math.round((cor / tot) * 200);
    return Math.max(best, scaled);
  }, 0);

  const confidenceLabel =
    totalPracticed >= 250 ? 'High Confidence' : totalPracticed >= 80 ? 'Building Data' : 'Early Estimate';

  const quickGainUnits = [...blueprintUnits]
    .filter((u) => u.gapQs > 0)
    .sort((a, b) => (b.gapQs * Math.sqrt(b.weightQs)) - (a.gapQs * Math.sqrt(a.weightQs)))
    .slice(0, 3);

  const bestAnchor = Math.max(projectedScore200, bestMockScore200);
  const mockLadder = [
    { label: 'Foundation', target: 110, focus: 'Complete formula sheets + core concepts', done: bestAnchor >= 110 },
    { label: 'Competitive', target: 130, focus: 'Eliminate silly unit & √3/√2 sign errors', done: bestAnchor >= 130 },
    { label: 'Interview Zone', target: 145, focus: 'Timed 54s/Q pace across all 10 units', done: bestAnchor >= 145 },
    { label: '150+ Breakthrough', target: 155, focus: 'Clear mistake notebook + high-ROI drills', done: bestAnchor >= 155 },
    { label: 'Safe Top Rank', target: 165, focus: 'Full 200-Q mocks + zero unattempted Qs', done: bestAnchor >= 165 }
  ];

  // Add an elevated top suggestion when user is chasing 150+
  if (scoreGap200 > 0 && quickGainUnits.length > 0) {
    const topGain = quickGainUnits[0];
    suggestions.unshift({
      id: 'sug_150_push',
      tone: 'primary',
      title: `150+ Target: Gain +${topGain.gapQs} Qs in Unit ${topGain.romanNumeral} (${topGain.title})`,
      body: `Projected ${projectedScore200}/200 vs target ${targetScore200}/200 (gap: ${scoreGap200} Qs). Unit ${topGain.romanNumeral} carries ${topGain.weightQs} Qs — push it from ${topGain.projectedQs} → ${topGain.targetQs} Qs (${topGain.targetAccPct}%).`,
      ctaLabel: `Open 150+ Blueprint`,
      route: '/monitor?tab=target150'
    });
  }

  const scoreBlueprint = {
    targetScore200,
    projectedScore200,
    scoreGap200,
    projectedReadinessPct: Math.min(100, projectedReadinessPct),
    bestMockScore200,
    confidenceLabel,
    totalWeightQs: blueprintUnits.reduce((s, r) => s + r.weightQs, 0),
    blueprintUnits,
    quickGainUnits,
    mockLadder,
    currentStage: mockLadder.find((st) => !st.done) || mockLadder[mockLadder.length - 1]
  };

  return {
    overallAppPct,
    avgSyllabusPct,
    yctScorePct,
    notesScorePct,
    videosScorePct,
    mistakesClearedPct,
    totalPracticed,
    totalCorrect,
    totalWrong,
    accuracyPct,
    unresolvedMistakes,
    clearedMistakes,
    notesReadCount,
    cheatMasteredCount,
    videosWatchedCount,
    pyqProg,
    attDoneCount,
    unreadNotifs,
    todayMinutes,
    goalMinutes,
    goalPct: Math.min(100, Math.round((todayMinutes / goalMinutes) * 100)),
    continuousFocusMin: contFocus,
    breaksToday,
    lateNightMinutes: lateMin,
    sessionsCompletedToday: Number(todayWb.sessionsCompleted || 0),
    streakDays,
    peakHourLabel,
    hourlyTotals,
    last7Days,
    wellbeingScore,
    wellbeingStatus,
    unitRows,
    activeSprints,
    activeSession: monitor.activeSession,
    completedSessions: monitor.completedSessions || [],
    suggestions,
    scoreBlueprint,
    examDate: goals.examDate || ''
  };
}
