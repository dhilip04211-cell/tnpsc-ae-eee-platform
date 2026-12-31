import { getLocalDateKey } from './studyGoals';
import {
  DAILY_PYQ_BATCHES,
  DAILY_NOTIFICATION_SCHEDULE,
  QUIZ_NUDGES,
  EXAM_TIPS,
  EXAM_NOTES
} from '../data/studyNotificationsData';

export const NOTIF_STORAGE_KEY = 'ae_eee_study_notif_v1';
const MAX_INBOX_ITEMS = 120;

export const DEFAULT_NOTIF_STATE = {
  controlVersion: 2,
  preset: 'balanced', // 'minimal' | 'balanced' | 'full' | 'silent'
  enabled: true,
  maxPerDay: 5, // global daily cap across ALL automatic notifications
  minGapMinutes: 120, // minimum cooldown between ANY two automatic alerts
  quietHoursEnabled: true,
  quietStart: '22:00',
  quietEnd: '07:00',
  snoozedUntil: '', // ISO string while temporarily muted
  quizzes: false,
  pyqBatches: true,
  tips: false,
  notes: false,
  progressChecks: true,
  avoidanceAlerts: false,
  sprintAlerts: false,
  countdownAlerts: true,
  wellbeingAlerts: true,
  avoidanceMinutes: 180, // alert if avoiding study for 3+ hours after last activity
  lastActivityAt: '',
  lastAvoidanceAlertAt: '',
  lastFiredAt: '',
  sentCountByDate: {}, // { 'YYYY-MM-DD': count }
  pyqDoneByDate: {}, // { 'YYYY-MM-DD': { pyq_1: true, ... } }
  firedKeysByDate: {}, // { 'YYYY-MM-DD': { quiz_1: true, pyq_1: true, ... } }
  inbox: [] // [{ id, kind, title, body, answer, route, actionLabel, timeLabel, createdAt, read, priority, tag }]
};

export const NOTIF_PRESETS = {
  minimal: {
    label: 'Minimal (3/day)',
    enabled: true,
    maxPerDay: 3,
    minGapMinutes: 180,
    quietHoursEnabled: true,
    quietStart: '21:30',
    quietEnd: '07:30',
    quizzes: false,
    pyqBatches: true,
    tips: false,
    notes: false,
    progressChecks: false,
    avoidanceAlerts: false,
    sprintAlerts: false,
    countdownAlerts: true,
    wellbeingAlerts: false
  },
  balanced: {
    label: 'Balanced (5/day)',
    enabled: true,
    maxPerDay: 5,
    minGapMinutes: 120,
    quietHoursEnabled: true,
    quietStart: '22:00',
    quietEnd: '07:00',
    quizzes: false,
    pyqBatches: true,
    tips: false,
    notes: false,
    progressChecks: true,
    avoidanceAlerts: false,
    sprintAlerts: false,
    countdownAlerts: true,
    wellbeingAlerts: true
  },
  full: {
    label: 'Full (12/day)',
    enabled: true,
    maxPerDay: 12,
    minGapMinutes: 45,
    quietHoursEnabled: true,
    quietStart: '22:00',
    quietEnd: '07:00',
    quizzes: true,
    pyqBatches: true,
    tips: true,
    notes: true,
    progressChecks: true,
    avoidanceAlerts: true,
    sprintAlerts: true,
    countdownAlerts: true,
    wellbeingAlerts: true
  },
  silent: {
    label: 'Silent (Off)',
    enabled: false
  }
};

function normalizeRoute(route) {
  const r = String(route || '/').trim();
  if (!r.startsWith('/')) return '/';
  return r;
}

function actionLabelForKind(kind) {
  switch (kind) {
    case 'pyq': return 'Solve 5 PYQs';
    case 'quiz': return 'Check Answer & Revise';
    case 'tip': return 'Practice Now';
    case 'note': return 'Open Formula Sheet';
    case 'progress': return 'Open Monitor';
    case 'avoidance': return 'Start Studying Now';
    case 'sprint': return 'Open Unit Sprint';
    case 'countdown': return 'Resume Session';
    case 'wellbeing': return 'Open Wellbeing';
    default: return 'Open';
  }
}

function pruneMap(m = {}, maxDays = 14) {
  const keys = Object.keys(m).sort();
  if (keys.length <= maxDays) return m;
  const keep = {};
  keys.slice(-maxDays).forEach((k) => { keep[k] = m[k]; });
  return keep;
}

export function loadNotifState() {
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_NOTIF_STATE };
    let base = {
      ...DEFAULT_NOTIF_STATE,
      ...parsed,
      sentCountByDate: parsed.sentCountByDate && typeof parsed.sentCountByDate === 'object' ? parsed.sentCountByDate : {},
      pyqDoneByDate: parsed.pyqDoneByDate && typeof parsed.pyqDoneByDate === 'object' ? parsed.pyqDoneByDate : {},
      firedKeysByDate: parsed.firedKeysByDate && typeof parsed.firedKeysByDate === 'object' ? parsed.firedKeysByDate : {},
      inbox: Array.isArray(parsed.inbox) ? parsed.inbox.slice(0, MAX_INBOX_ITEMS) : []
    };
    // One-time calm migration so users previously flooded with 25+/day alerts get quiet defaults immediately
    if (Number(parsed.controlVersion || 0) < 2) {
      base = {
        ...base,
        controlVersion: 2,
        preset: parsed.enabled === false ? 'silent' : 'balanced',
        maxPerDay: 5,
        minGapMinutes: 120,
        quietHoursEnabled: true,
        quietStart: '22:00',
        quietEnd: '07:00',
        quizzes: false,
        tips: false,
        notes: false,
        avoidanceAlerts: false,
        sprintAlerts: false,
        avoidanceMinutes: Math.max(180, Number(parsed.avoidanceMinutes || 180))
      };
      try {
        localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(base));
      } catch {}
    }
    return base;
  } catch {
    return { ...DEFAULT_NOTIF_STATE };
  }
}

export function saveNotifState(next, { sync = true } = {}) {
  const clean = {
    ...DEFAULT_NOTIF_STATE,
    ...next,
    controlVersion: 2,
    sentCountByDate: pruneMap(next?.sentCountByDate || {}),
    pyqDoneByDate: pruneMap(next?.pyqDoneByDate || {}),
    firedKeysByDate: pruneMap(next?.firedKeysByDate || {}),
    inbox: Array.isArray(next?.inbox) ? next.inbox.slice(0, MAX_INBOX_ITEMS) : []
  };
  try {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-notif-updated', { detail: { at: Date.now() } }));
    if (sync) {
      window.dispatchEvent(new CustomEvent('ae-eee-state-changed', { detail: { kind: 'study_notif', at: Date.now() } }));
    }
  }
  return clean;
}

export function updateNotifPrefs(patch = {}) {
  const cur = loadNotifState();
  return saveNotifState({ ...cur, ...patch });
}

export function applyNotifPreset(presetKey) {
  const p = NOTIF_PRESETS[presetKey];
  if (!p) return loadNotifState();
  const { label: _label, ...settings } = p;
  const cur = loadNotifState();
  return saveNotifState({ ...cur, ...settings, preset: presetKey, snoozedUntil: '' });
}

export function snoozeNotifications(minutes = 120) {
  const cur = loadNotifState();
  const until = new Date(Date.now() + Math.max(5, Number(minutes || 120)) * 60 * 1000).toISOString();
  return saveNotifState({ ...cur, snoozedUntil: until });
}

export function snoozeUntilTomorrow() {
  const cur = loadNotifState();
  const [eh, em] = String(cur.quietEnd || '07:00').split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(Number.isFinite(eh) ? eh : 7, Number.isFinite(em) ? em : 0, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return saveNotifState({ ...cur, snoozedUntil: target.toISOString() });
}

export function clearNotificationSnooze() {
  const cur = loadNotifState();
  return saveNotifState({ ...cur, snoozedUntil: '' });
}

export function isNotificationsSnoozed(st = loadNotifState(), nowMs = Date.now()) {
  if (!st?.snoozedUntil) return false;
  const untilMs = new Date(st.snoozedUntil).getTime();
  return Number.isFinite(untilMs) && untilMs > nowMs;
}

export function isInQuietHours(st = loadNotifState(), now = new Date()) {
  if (st?.quietHoursEnabled === false) return false;
  const parseMin = (hhmm, fallback) => {
    const [h, m] = String(hhmm || '').split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return fallback;
    return h * 60 + m;
  };
  const start = parseMin(st?.quietStart, 22 * 60);
  const end = parseMin(st?.quietEnd, 7 * 60);
  const cur = now.getHours() * 60 + now.getMinutes();
  if (start === end) return false;
  if (start < end) return cur >= start && cur < end;
  // Overnight range (e.g. 22:00 -> 07:00)
  return cur >= start || cur < end;
}

export function getNotifControlStatus(st = loadNotifState(), nowMs = Date.now()) {
  const dateKey = getLocalDateKey(new Date(nowMs));
  const sentToday = Number(st?.sentCountByDate?.[dateKey] || 0);
  const maxPerDay = Math.max(1, Number(st?.maxPerDay || 5));
  const minGapMinutes = Math.max(15, Number(st?.minGapMinutes || 120));
  const lastFiredMs = st?.lastFiredAt ? new Date(st.lastFiredAt).getTime() : 0;
  const nextAllowedMs = lastFiredMs ? lastFiredMs + minGapMinutes * 60 * 1000 : 0;
  const snoozed = isNotificationsSnoozed(st, nowMs);
  const quiet = isInQuietHours(st, new Date(nowMs));
  const capReached = sentToday >= maxPerDay;
  const coolingDown = Boolean(nextAllowedMs && nowMs < nextAllowedMs);

  let reason = '';
  if (st?.enabled === false) reason = 'Paused';
  else if (snoozed) reason = 'Snoozed';
  else if (quiet) reason = 'Quiet hours';
  else if (capReached) reason = `Daily cap reached (${sentToday}/${maxPerDay})`;
  else if (coolingDown) reason = `Cooldown until ${formatHHMM12h(`${String(new Date(nextAllowedMs).getHours()).padStart(2, '0')}:${String(new Date(nextAllowedMs).getMinutes()).padStart(2, '0')}`)}`;

  return {
    sentToday,
    maxPerDay,
    minGapMinutes,
    snoozed,
    quiet,
    capReached,
    coolingDown,
    nextAllowedMs,
    reason,
    canSendNow: st?.enabled !== false && !snoozed && !quiet && !capReached && !coolingDown
  };
}

export function canFireNotificationNow(st = loadNotifState(), kind = 'info', { force = false, nowMs = Date.now() } = {}) {
  if (force) return true;
  if (st?.enabled === false) return false;
  if (isNotificationsSnoozed(st, nowMs)) return false;
  // Let a finished countdown ring even during quiet hours/cap if user explicitly enabled timer alerts
  if (kind === 'countdown_done') return st?.countdownAlerts !== false;
  if (isInQuietHours(st, new Date(nowMs))) return false;
  const status = getNotifControlStatus(st, nowMs);
  if (status.capReached) return false;
  if (kind !== 'countdown' && status.coolingDown) return false;
  return true;
}

export function recordStudyHeartbeat() {
  const cur = loadNotifState();
  return saveNotifState({ ...cur, lastActivityAt: new Date().toISOString() }, { sync: false });
}

export function getNotificationInbox() {
  return loadNotifState().inbox || [];
}

export function getUnreadNotificationCount() {
  const inbox = getNotificationInbox();
  return inbox.reduce((acc, item) => acc + (item && !item.read ? 1 : 0), 0);
}

export function addNotificationToInbox(payload) {
  if (!payload?.title) return null;
  const cur = loadNotifState();
  const nowIso = new Date().toISOString();
  const tag = String(payload.tag || payload.id || '');
  const nowMs = Date.now();

  // Deduplicate identical tags pushed within the last 10 minutes
  const existingIdx = cur.inbox.findIndex((item) => {
    if (!item || !tag || item.tag !== tag) return false;
    const itemMs = item.createdAt ? new Date(item.createdAt).getTime() : 0;
    return nowMs - itemMs < 10 * 60 * 1000;
  });
  if (existingIdx !== -1 && !payload.allowDuplicate) {
    return cur.inbox[existingIdx];
  }

  const entry = {
    id: `n_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
    kind: payload.kind || 'info',
    title: String(payload.title).trim(),
    body: String(payload.body || '').trim(),
    answer: payload.answer ? String(payload.answer).trim() : '',
    route: normalizeRoute(payload.route),
    actionLabel: payload.actionLabel || actionLabelForKind(payload.kind),
    timeLabel: payload.timeLabel || formatTimeNowLabel(),
    priority: payload.priority || (payload.kind === 'avoidance' || payload.kind === 'sprint' ? 'high' : 'normal'),
    tag,
    createdAt: nowIso,
    read: false
  };

  saveNotifState({
    ...cur,
    inbox: [entry, ...cur.inbox].slice(0, MAX_INBOX_ITEMS)
  });
  return entry;
}

export function markNotificationRead(id, read = true) {
  if (!id) return loadNotifState();
  const cur = loadNotifState();
  const nextInbox = cur.inbox.map((item) =>
    item.id === id ? { ...item, read: Boolean(read) } : item
  );
  return saveNotifState({ ...cur, inbox: nextInbox });
}

export function markAllNotificationsRead() {
  const cur = loadNotifState();
  const nextInbox = cur.inbox.map((item) => ({ ...item, read: true }));
  return saveNotifState({ ...cur, inbox: nextInbox });
}

export function deleteNotification(id) {
  if (!id) return loadNotifState();
  const cur = loadNotifState();
  return saveNotifState({
    ...cur,
    inbox: cur.inbox.filter((item) => item.id !== id)
  });
}

export function clearReadNotifications() {
  const cur = loadNotifState();
  return saveNotifState({
    ...cur,
    inbox: cur.inbox.filter((item) => !item.read)
  });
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

export function formatTimeNowLabel() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return formatHHMM12h(`${hh}:${mm}`);
}

export function formatRelativeTime(iso) {
  if (!iso) return '';
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

function daySeedNumber(dateKey = getLocalDateKey()) {
  return dateKey.split('-').reduce((acc, p) => acc * 31 + Number(p || 0), 7);
}

/**
 * Deterministic daily payload builder so every slot has real Code 400 content + verified app route.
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
      route: normalizeRoute(b.route),
      actionLabel: 'Solve 5 PYQs',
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
      route: normalizeRoute(q.route),
      actionLabel: `Open Unit ${q.unitNumber}`,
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
      route: normalizeRoute(t.route),
      actionLabel: 'Apply Tip Now',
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
      route: normalizeRoute(n.route),
      actionLabel: `Open Unit ${n.unitNumber} Notes`,
      tag: `ae-note-${dateKey}-${entry.id}`
    };
  }

  // Progress check notification → deep link straight into Study Monitor Progress tab!
  const daysPart = examDaysLeft !== null && examDaysLeft >= 0 ? ` · ${examDaysLeft}d left till exam` : '';
  return {
    id: entry.id,
    kind: 'progress',
    time: entry.time,
    timeLabel: formatHHMM12h(entry.time),
    title: '📊 Study Progress Check',
    body: progressText
      ? `${progressText}${daysPart}. Tap to review your Study Monitor & finish pending blocks.`
      : `Check today's timetable, wrong questions & 25-PYQ tracker${daysPart}.`,
    route: '/monitor?tab=progress',
    actionLabel: 'Open Monitor',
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
    priority: 'high',
    timeLabel: formatTimeNowLabel(),
    title: '⚠️ Don’t Skip — Please Study Now!',
    body: `If you don't start, it's hard to complete your syllabus — please study even 10 mins now! ${urgency}${taskHint}`,
    route: '/pyq-bank?status=unattempted',
    actionLabel: 'Start 10-Min Session',
    tag: `ae-avoid-${getLocalDateKey()}`
  };
}

export async function fireLocalNotification(payload) {
  if (!payload?.title) return false;
  const st = loadNotifState();
  const isTest = Boolean(payload.isTest);
  if (!isTest && !canFireNotificationNow(st, payload.kindOverride || payload.kind || 'info')) {
    return false;
  }

  if (!isTest) {
    const dateKey = getLocalDateKey();
    const nextCount = Number(st.sentCountByDate?.[dateKey] || 0) + 1;
    saveNotifState({
      ...st,
      lastFiredAt: new Date().toISOString(),
      sentCountByDate: { ...(st.sentCountByDate || {}), [dateKey]: nextCount }
    });
  }

  const saved = addNotificationToInbox(payload);
  const enriched = saved ? { ...payload, inboxId: saved.id, route: saved.route, actionLabel: saved.actionLabel } : payload;

  // Always dispatch in-app alert banner so clicking works even when OS popups are blocked
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ae-eee-study-alert', { detail: enriched }));
  }

  const perm = getNotificationPermission();
  if (perm !== 'granted') return false;

  const opts = {
    body: enriched.body || '',
    tag: enriched.tag || enriched.id || 'ae-study',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    data: { route: enriched.route || '/', inboxId: enriched.inboxId || '' },
    requireInteraction: false
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(enriched.title, opts);
        return true;
      }
    }
  } catch {
    // Fallback to Notification constructor
  }

  try {
    const n = new Notification(enriched.title, opts);
    n.onclick = () => {
      try {
        window.focus();
        if (enriched.inboxId) markNotificationRead(enriched.inboxId, true);
        if (enriched.route) {
          window.history.pushState({}, '', enriched.route);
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
  if (!canFireNotificationNow(st, 'info')) return null;

  const dateKey = getLocalDateKey();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const firedToday = { ...(st.firedKeysByDate?.[dateKey] || {}) };
  const pyqProg = getPyqBatchProgress(dateKey);

  const enabledKind = (kind) => {
    if (kind === 'quiz') return st.quizzes === true;
    if (kind === 'pyq') return st.pyqBatches !== false;
    if (kind === 'tip') return st.tips === true;
    if (kind === 'note') return st.notes === true;
    if (kind === 'progress') return st.progressChecks !== false;
    return true;
  };

  for (const entry of DAILY_NOTIFICATION_SCHEDULE) {
    if (firedToday[entry.id]) continue;
    if (!enabledKind(entry.kind)) continue;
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
      const sent = await fireLocalNotification(payload);
      return sent ? payload : null;
    }
  }

  // Continuous Avoidance Alert (strictly gated, only after real recorded activity, 3h+ default cooldown)
  if (st.avoidanceAlerts === true && st.lastActivityAt && nowMin >= 9 * 60 && nowMin <= 21 * 60) {
    const hasPending = unfinishedSlotsToday > 0 || pyqProg.pyqsDone < 25 || carriedOverCount > 0;
    if (hasPending) {
      const lastActMs = new Date(st.lastActivityAt).getTime();
      const lastWarnMs = st.lastAvoidanceAlertAt ? new Date(st.lastAvoidanceAlertAt).getTime() : 0;
      const minGapMs = Math.max(120, Number(st.avoidanceMinutes || 180)) * 60 * 1000;
      const nowMs = Date.now();
      const idleLongEnough = Number.isFinite(lastActMs) && lastActMs > 0 && nowMs - lastActMs >= minGapMs;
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
        const sent = await fireLocalNotification(warn);
        return sent ? warn : null;
      }
    }
  }

  return null;
}
