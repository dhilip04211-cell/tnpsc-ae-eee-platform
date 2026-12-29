import { getLocalDateKey } from './studyGoals';
import {
  DAILY_PYQ_BATCHES,
  DAILY_NOTIFICATION_SCHEDULE,
  QUIZ_NUDGES,
  EXAM_TIPS,
  EXAM_NOTES
} from '../data/studyNotificationsData';

export const NOTIF_STORAGE_KEY = 'ae_eee_study_notif_v1';

export const DEFAULT_NOTIF_STATE = {
  enabled: true,
  quizzes: true,
  pyqBatches: true,
  tips: true,
  notes: true,
  progressChecks: true,
  avoidanceAlerts: true,
  avoidanceMinutes: 120, // alert if avoiding study for 2+ hours during active day
  lastActivityAt: '',
  lastAvoidanceAlertAt: '',
  pyqDoneByDate: {}, // { 'YYYY-MM-DD': { pyq_1: true, ... } }
  firedKeysByDate: {} // { 'YYYY-MM-DD': { quiz_1: true, pyq_1: true, ... } }
};

export function loadNotifState() {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_NOTIF_STATE };
    return {
      ...DEFAULT_NOTIF_STATE,
      ...parsed,
      pyqDoneByDate: parsed.pyqDoneByDate && typeof parsed.pyqDoneByDate === 'object' ? parsed.pyqDoneByDate : {},
      firedKeysByDate: parsed.firedKeysByDate && typeof parsed.firedKeysByDate === 'object' ? parsed.firedKeysByDate : {}
    };
  } catch {
    return { ...DEFAULT_NOTIF_STATE };
  }
}

export function saveNotifState(next) {
  // Keep only last 14 days of logs so localStorage stays tiny
  const pruneMap = (m = {}) => {
    const keys = Object.keys(m).sort();
    if (keys.length <= 14) return m;
    const keep = {};
    keys.slice(-14).forEach((k) => { keep[k] = m[k]; });
    return keep;
  };
  const clean = {
    ...DEFAULT_NOTIF_STATE,
    ...next,
    pyqDoneByDate: pruneMap(next?.pyqDoneByDate || {}),
    firedKeysByDate: pruneMap(next?.firedKeysByDate || {})
  };
  try {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-notif-updated', { detail: { at: Date.now() } }));
  }
  return clean;
}

export function updateNotifPrefs(patch = {}) {
  const cur = loadNotifState();
  return saveNotifState({ ...cur, ...patch });
}

export function recordStudyHeartbeat() {
  const cur = loadNotifState();
  return saveNotifState({ ...cur, lastActivityAt: new Date().toISOString() });
}

export function togglePyqBatchDone(batchId, dateKey = getLocalDateKey()) {
  const cur = loadNotifState();
  const dayMap = { ...(cur.pyqDoneByDate?.[dateKey] || {}) };
  const nextVal = !dayMap[batchId];
  if (nextVal) dayMap[batchId] = true;
  else delete dayMap[batchId];
  return saveNotifState({
    ...cur,
    lastActivityAt: nextVal ? new Date().toISOString() : cur.lastActivityAt,
    pyqDoneByDate: {
      ...(cur.pyqDoneByDate || {}),
      [dateKey]: dayMap
    }
  });
}

export function getPyqBatchProgress(dateKey = getLocalDateKey()) {
  const st = loadNotifState();
  const dayMap = st.pyqDoneByDate?.[dateKey] || {};
  const doneCount = DAILY_PYQ_BATCHES.filter((b) => dayMap[b.id]).length;
  return {
    doneMap: dayMap,
    doneCount,
    totalBatches: DAILY_PYQ_BATCHES.length,
    pyqsDone: doneCount * 5,
    pyqTarget: 25
  };
}

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'default';
  }
}

export function formatHHMM12h(hhmm = '07:15') {
  const [hStr, mStr] = String(hhmm).split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function daySeedNumber(dateKey = getLocalDateKey()) {
  return dateKey.split('-').reduce((acc, p) => acc * 31 + Number(p || 0), 7);
}

/**
 * Deterministic daily payload builder so every slot has real Code 400 content.
 */
export function buildNotificationPayload(entry, { dateKey = getLocalDateKey(), progressText = '', examDaysLeft = null } = {}) {
  const seed = daySeedNumber(dateKey);

  if (entry.kind === 'pyq') {
    const b = DAILY_PYQ_BATCHES.find((x) => x.id === entry.batchId) || DAILY_PYQ_BATCHES[0];
    return {
      id: entry.id,
      kind: 'pyq',
      time: entry.time,
      timeLabel: b.timeLabel,
      title: `🎯 ${b.title}`,
      body: b.body,
      route: b.route,
      tag: `ae-pyq-${dateKey}-${b.id}`
    };
  }

  if (entry.kind === 'quiz') {
    const idx = (seed + (entry.slotIdx || 0) * 3) % QUIZ_NUDGES.length;
    const q = QUIZ_NUDGES[idx];
    return {
      id: entry.id,
      kind: 'quiz',
      time: entry.time,
      timeLabel: formatHHMM12h(entry.time),
      title: `⚡ Mini Quiz #${(entry.slotIdx || 0) + 1}/5 (Unit ${q.unitNumber})`,
      body: `${q.question}  → Tap to view answer & revise!`,
      answer: q.answer,
      route: q.route,
      tag: `ae-quiz-${dateKey}-${entry.id}`
    };
  }

  if (entry.kind === 'tip') {
    const idx = (seed + (entry.slotIdx || 0) * 5) % EXAM_TIPS.length;
    const t = EXAM_TIPS[idx];
    return {
      id: entry.id,
      kind: 'tip',
      time: entry.time,
      timeLabel: formatHHMM12h(entry.time),
      title: `💡 Exam Tip: ${t.title}`,
      body: t.body,
      route: t.route,
      tag: `ae-tip-${dateKey}-${entry.id}`
    };
  }

  if (entry.kind === 'note') {
    const idx = (seed + (entry.slotIdx || 0) * 4) % EXAM_NOTES.length;
    const n = EXAM_NOTES[idx];
    return {
      id: entry.id,
      kind: 'note',
      time: entry.time,
      timeLabel: formatHHMM12h(entry.time),
      title: `📘 ${n.title}`,
      body: n.body,
      route: n.route,
      tag: `ae-note-${dateKey}-${entry.id}`
    };
  }

  // Progress check notification
  const daysPart = examDaysLeft !== null && examDaysLeft >= 0 ? ` · ${examDaysLeft}d left till exam` : '';
  return {
    id: entry.id,
    kind: 'progress',
    time: entry.time,
    timeLabel: formatHHMM12h(entry.time),
    title: '📊 Study Progress Check',
    body: progressText
      ? `${progressText}${daysPart}. Tap to open today's timetable & finish pending blocks.`
      : `Check today's timetable & 25-PYQ tracker${daysPart}. Keep steady momentum!`,
    route: '/',
    tag: `ae-prog-${dateKey}-${entry.id}`
  };
}

export function buildAvoidancePayload({ missedSlotsCount = 0, pyqsRemaining = 25, daysLeft = null } = {}) {
  const urgency =
    daysLeft !== null && daysLeft >= 0
      ? `Only ${daysLeft} day${daysLeft === 1 ? '' : 's'} left before your exam. `
      : '';
  const taskHint =
    missedSlotsCount > 0
      ? `${missedSlotsCount} scheduled block${missedSlotsCount === 1 ? '' : 's'} & ${pyqsRemaining} PYQs are still waiting today.`
      : `${pyqsRemaining} PYQs are still pending today.`;

  return {
    id: 'avoidance_alert',
    kind: 'avoidance',
    timeLabel: 'Now',
    title: '⚠️ Don’t Skip — Please Study Now!',
    body: `If you don't start, it's hard to complete your syllabus — please study even 10 mins now! ${urgency}${taskHint}`,
    route: '/pyq-bank',
    tag: `ae-avoid-${getLocalDateKey()}`
  };
}

export async function fireLocalNotification(payload) {
  if (!payload?.title) return false;

  // Always dispatch in-app alert banner so clicking works even when OS popups are blocked
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-study-alert', { detail: payload }));
  }

  const perm = getNotificationPermission();
  if (perm !== 'granted') return false;

  const opts = {
    body: payload.body || '',
    tag: payload.tag || payload.id || 'ae-study',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { route: payload.route || '/' },
    requireInteraction: payload.kind === 'avoidance'
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(payload.title, opts);
        return true;
      }
    }
  } catch {
    // Fallback to Notification constructor
  }

  try {
    const n = new Notification(payload.title, opts);
    n.onclick = () => {
      try {
        window.focus();
        if (payload.route) {
          window.history.pushState({}, '', payload.route);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      } catch {}
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function getTodayNotificationTimeline(dateKey = getLocalDateKey(), context = {}) {
  const st = loadNotifState();
  const fired = st.firedKeysByDate?.[dateKey] || {};
  const pyqDone = st.pyqDoneByDate?.[dateKey] || {};
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  return DAILY_NOTIFICATION_SCHEDULE.map((entry) => {
    const payload = buildNotificationPayload(entry, { dateKey, ...context });
    const [h, m] = entry.time.split(':').map(Number);
    const slotMin = h * 60 + m;
    return {
      ...payload,
      fired: Boolean(fired[entry.id]),
      isPast: nowMin >= slotMin,
      isCompleted: entry.kind === 'pyq' ? Boolean(pyqDone[entry.batchId]) : Boolean(fired[entry.id])
    };
  });
}

/**
 * Checks for ONE due notification right now (prevents bursts when reopening the app)
 * and checks for continuous study avoidance.
 */
export async function checkAndTriggerDueNotifications({
  progressText = '',
  examDaysLeft = null,
  unfinishedSlotsToday = 0,
  carriedOverCount = 0
} = {}) {
  const st = loadNotifState();
  if (!st.enabled) return null;

  const dateKey = getLocalDateKey();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const firedToday = { ...(st.firedKeysByDate?.[dateKey] || {}) };
  const pyqProg = getPyqBatchProgress(dateKey);

  // 1. Check scheduled notification slots within the last 45 minutes (no flood on late login!)
  const enabledKind = (kind) => {
    if (kind === 'quiz') return st.quizzes !== false;
    if (kind === 'pyq') return st.pyqBatches !== false;
    if (kind === 'tip') return st.tips !== false;
    if (kind === 'note') return st.notes !== false;
    if (kind === 'progress') return st.progressChecks !== false;
    return true;
  };

  for (const entry of DAILY_NOTIFICATION_SCHEDULE) {
    if (firedToday[entry.id]) continue;
    if (!enabledKind(entry.kind)) continue;
    // Skip PYQ batch alert if already checked off!
    if (entry.kind === 'pyq' && pyqProg.doneMap[entry.batchId]) continue;

    const [h, m] = entry.time.split(':').map(Number);
    const slotMin = h * 60 + m;
    if (nowMin >= slotMin && nowMin - slotMin <= 45) {
      firedToday[entry.id] = true;
      saveNotifState({
        ...st,
        firedKeysByDate: { ...(st.firedKeysByDate || {}), [dateKey]: firedToday }
      });
      const payload = buildNotificationPayload(entry, { dateKey, progressText, examDaysLeft });
      await fireLocalNotification(payload);
      return payload;
    }
  }

  // 2. Check Continuous Avoidance Alert (only during waking hours 8:30 AM – 10:00 PM)
  if (st.avoidanceAlerts !== false && nowMin >= 8 * 60 + 30 && nowMin <= 22 * 60) {
    const hasPending = unfinishedSlotsToday > 0 || pyqProg.pyqsDone < 25 || carriedOverCount > 0;
    if (hasPending) {
      const lastActMs = st.lastActivityAt ? new Date(st.lastActivityAt).getTime() : 0;
      const lastWarnMs = st.lastAvoidanceAlertAt ? new Date(st.lastAvoidanceAlertAt).getTime() : 0;
      const minGapMs = Math.max(45, Number(st.avoidanceMinutes || 120)) * 60 * 1000;
      const nowMs = Date.now();
      const idleLongEnough = !lastActMs || nowMs - lastActMs >= minGapMs;
      const cooledDown = !lastWarnMs || nowMs - lastWarnMs >= minGapMs;

      if (idleLongEnough && cooledDown) {
        saveNotifState({
          ...st,
          lastAvoidanceAlertAt: new Date(nowMs).toISOString()
        });
        const warn = buildAvoidancePayload({
          missedSlotsCount: unfinishedSlotsToday + carriedOverCount,
          pyqsRemaining: Math.max(0, 25 - pyqProg.pyqsDone),
          daysLeft: examDaysLeft
        });
        await fireLocalNotification(warn);
        return warn;
      }
    }
  }

  return null;
}
