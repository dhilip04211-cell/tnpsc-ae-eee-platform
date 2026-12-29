import { SMART_PLAN_KEY } from './accountStorage';
import { getLocalDateKey } from './studyGoals';
import { extractDriveFolderId } from './googleDrive';
import { emitSyllabusStateChanged } from './studyStore';
import {
  TN_COURT_CALENDAR_META,
  buildTnCourt2027DaysMap
} from '../data/tnCourtCalendar2027';
import { recordStudyHeartbeat } from './studyNotifications';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const PDF_MIME = 'application/pdf';
const GDOC_MIME = 'application/vnd.google-apps.document';
const GSHEET_MIME = 'application/vnd.google-apps.spreadsheet';
const XLSX_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.oasis.opendocument.spreadsheet'
]);

const MONTH_MAP = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11
};

export const DEFAULT_ATTENDANCE_SETTINGS = {
  workStart: '10:00',
  workEnd: '17:45',
  commuteMin: 30,
  wakeTime: '06:00',
  sleepTime: '22:30',
  intensity: 'balanced', // light | balanced | intensive
  lunchRevision: true,
  defaultWeekendOff: 'sat_sun' // sunday | sat_sun | none (Court calendar: Sat & Sun off except 11 (W) Saturdays)
};

export function createBuiltIn2027Attendance(settingsOverride = null) {
  return {
    sourceFolderId: '',
    sourceFolderName: 'Non interview',
    sourceFileId: TN_COURT_CALENDAR_META.sourceFileId,
    sourceFileName: TN_COURT_CALENDAR_META.sourceFileName,
    sourceFileMime: 'application/pdf',
    sourceFileUrl: TN_COURT_CALENDAR_META.sourceFileUrl,
    lastSyncedAt: '2026-12-28T06:00:00.000Z',
    days: buildTnCourt2027DaysMap(),
    overrides: {},
    availableFiles: [],
    settings: {
      ...DEFAULT_ATTENDANCE_SETTINGS,
      ...(settingsOverride || {})
    }
  };
}

export const DEFAULT_OFFICE_ATTENDANCE = {
  sourceFolderId: '',
  sourceFolderName: '',
  sourceFileId: '',
  sourceFileName: '',
  sourceFileMime: '',
  sourceFileUrl: '',
  lastSyncedAt: '',
  days: {}, // 'YYYY-MM-DD' -> { status, label, raw }
  overrides: {}, // 'YYYY-MM-DD' -> status
  availableFiles: [], // [{ id, name, mimeType, size, webViewLink, modifiedTime, folderPath }]
  slotProgressByDate: {}, // { 'YYYY-MM-DD': { [slotId]: true } }
  rescheduledQueue: [], // [{ id, fromDate, targetDate, slotId, title, detail, route, ctaLabel, minutes, done }]
  lastAutoCarryDate: '',
  settings: { ...DEFAULT_ATTENDANCE_SETTINGS }
};

function readSmartPlanObj() {
  try {
    const raw = localStorage.getItem(SMART_PLAN_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : { durationMin: 20, completedByDate: {} };
  } catch {
    return { durationMin: 20, completedByDate: {} };
  }
}

export function loadOfficeAttendance() {
  const sp = readSmartPlanObj();
  const raw = sp?.officeAttendance;
  if (!raw || typeof raw !== 'object') {
    return createBuiltIn2027Attendance();
  }
  const hasSavedDays = raw.days && typeof raw.days === 'object' && Object.keys(raw.days).length > 0;
  if (!hasSavedDays && !raw.sourceFileId) {
    return {
      ...createBuiltIn2027Attendance(raw.settings),
      overrides: raw.overrides && typeof raw.overrides === 'object' ? raw.overrides : {}
    };
  }
  return {
    ...DEFAULT_OFFICE_ATTENDANCE,
    ...raw,
    days: raw.days && typeof raw.days === 'object' ? raw.days : {},
    overrides: raw.overrides && typeof raw.overrides === 'object' ? raw.overrides : {},
    availableFiles: Array.isArray(raw.availableFiles) ? raw.availableFiles : [],
    slotProgressByDate: raw.slotProgressByDate && typeof raw.slotProgressByDate === 'object' ? raw.slotProgressByDate : {},
    rescheduledQueue: Array.isArray(raw.rescheduledQueue) ? raw.rescheduledQueue : [],
    lastAutoCarryDate: String(raw.lastAutoCarryDate || ''),
    settings: {
      ...DEFAULT_ATTENDANCE_SETTINGS,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {})
    }
  };
}

export function saveOfficeAttendance(next) {
  const sp = readSmartPlanObj();
  const merged = {
    ...sp,
    durationMin: Number(sp?.durationMin || 20),
    completedByDate: sp?.completedByDate && typeof sp.completedByDate === 'object' ? sp.completedByDate : {},
    officeAttendance: {
      ...DEFAULT_OFFICE_ATTENDANCE,
      ...next,
      settings: {
        ...DEFAULT_ATTENDANCE_SETTINGS,
        ...(next?.settings || {})
      }
    }
  };
  try {
    localStorage.setItem(SMART_PLAN_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota limits
  }
  emitSyllabusStateChanged('attendance');
  return merged.officeAttendance;
}

export function updateAttendanceSettings(patch = {}) {
  const cur = loadOfficeAttendance();
  return saveOfficeAttendance({
    ...cur,
    settings: { ...cur.settings, ...patch }
  });
}

export function toggleAttendanceDayOverride(dateKey, statusOrNull) {
  const cur = loadOfficeAttendance();
  const overrides = { ...(cur.overrides || {}) };
  if (!statusOrNull) {
    delete overrides[dateKey];
  } else {
    overrides[dateKey] = statusOrNull;
  }
  return saveOfficeAttendance({ ...cur, overrides });
}

export function applyTnCourtCalendar2027(keepOverrides = true) {
  const cur = loadOfficeAttendance();
  const built = createBuiltIn2027Attendance({
    ...cur.settings,
    defaultWeekendOff: 'sat_sun'
  });
  return saveOfficeAttendance({
    ...built,
    overrides: keepOverrides ? { ...(cur.overrides || {}) } : {},
    availableFiles: cur.availableFiles || [],
    slotProgressByDate: cur.slotProgressByDate || {},
    rescheduledQueue: cur.rescheduledQueue || [],
    lastAutoCarryDate: cur.lastAutoCarryDate || ''
  });
}

function pruneDateMap(m = {}, keepDays = 21) {
  const keys = Object.keys(m).sort();
  if (keys.length <= keepDays) return m;
  const out = {};
  keys.slice(-keepDays).forEach((k) => { out[k] = m[k]; });
  return out;
}

export function getTomorrowDateKey(fromDateKey = getLocalDateKey()) {
  const d = new Date(`${fromDateKey}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return getLocalDateKey(d);
}

export function getYesterdayDateKey(fromDateKey = getLocalDateKey()) {
  const d = new Date(`${fromDateKey}T00:00:00`);
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function toggleTimetableSlotDone(dateKey, slotId) {
  const cur = loadOfficeAttendance();
  const dayMap = { ...(cur.slotProgressByDate?.[dateKey] || {}) };
  const nextVal = !dayMap[slotId];
  if (nextVal) {
    dayMap[slotId] = true;
    recordStudyHeartbeat();
  } else {
    delete dayMap[slotId];
  }
  const nextProg = pruneDateMap({ ...(cur.slotProgressByDate || {}), [dateKey]: dayMap });
  return saveOfficeAttendance({ ...cur, slotProgressByDate: nextProg });
}

export function rescheduleSlotsToDate(fromDateKey, targetDateKey, slots = []) {
  const cur = loadOfficeAttendance();
  const doneMap = cur.slotProgressByDate?.[fromDateKey] || {};
  const existing = Array.isArray(cur.rescheduledQueue) ? [...cur.rescheduledQueue] : [];
  let added = 0;

  for (const sl of slots) {
    if (!sl || sl.kind === 'office' || !sl.id) continue;
    if (doneMap[sl.id]) continue;
    const itemId = `${fromDateKey}__${sl.id}`;
    if (existing.some((x) => x.id === itemId)) continue;
    existing.push({
      id: itemId,
      fromDate: fromDateKey,
      targetDate: targetDateKey,
      slotId: sl.id,
      title: sl.title,
      detail: sl.detail,
      route: sl.route || '/',
      ctaLabel: sl.ctaLabel || 'Open Study',
      minutes: Number(sl.minutes || 30),
      done: false
    });
    added += 1;
  }

  // Keep queue tidy (max 15 items, newest last)
  const trimmed = existing.slice(-15);
  const saved = saveOfficeAttendance({ ...cur, rescheduledQueue: trimmed });
  return { attendance: saved, added };
}

/**
 * Automatically carries over unfinished study slots from yesterday to today
 * ONLY when yesterday actually had tracked progress (or user previously opened the app yesterday).
 */
export function autoCarryOverMissedSlots(units = []) {
  const cur = loadOfficeAttendance();
  const todayKey = getLocalDateKey();
  if (cur.lastAutoCarryDate === todayKey) return cur;

  const yKey = getYesterdayDateKey(todayKey);
  const yProgress = cur.slotProgressByDate?.[yKey];
  // Only auto-carry if yesterday was tracked OR has at least 1 saved date entry in progress/history
  const shouldCheckYesterday = Boolean(yProgress && typeof yProgress === 'object');

  if (shouldCheckYesterday) {
    const yInfo = resolveDayStatus(yKey, cur);
    const pendingUnits = (units || []).filter((u) => Number(u.remainingTopics ?? Math.max(0, Number(u.topicCount || 0) - Number(u.completedTopics || 0))) > 0);
    const topUnit = pendingUnits[0] || null;
    const focusLabel = topUnit ? `Unit ${topUnit.romanNumeral}: ${topUnit.title}` : 'High-Weight Revision';
    const yTable = buildDailyTimetable(yInfo.status, cur.settings, focusLabel, {
      unitNumber: topUnit?.unitNumber || 6,
      romanNumeral: topUnit?.romanNumeral || 'VI',
      unitTitle: topUnit?.title || 'Power Systems'
    });
    rescheduleSlotsToDate(yKey, todayKey, yTable.slots);
  }

  const fresh = loadOfficeAttendance();
  return saveOfficeAttendance({ ...fresh, lastAutoCarryDate: todayKey });
}

export function toggleRescheduledSlotDone(itemId) {
  const cur = loadOfficeAttendance();
  let becameDone = false;
  const nextQueue = (cur.rescheduledQueue || []).map((item) => {
    if (item.id !== itemId) return item;
    becameDone = !item.done;
    return { ...item, done: becameDone };
  });
  if (becameDone) recordStudyHeartbeat();
  return saveOfficeAttendance({ ...cur, rescheduledQueue: nextQueue });
}

export function dismissRescheduledSlot(itemId) {
  const cur = loadOfficeAttendance();
  const nextQueue = (cur.rescheduledQueue || []).filter((item) => item.id !== itemId);
  return saveOfficeAttendance({ ...cur, rescheduledQueue: nextQueue });
}

export function clearOfficeAttendance() {
  const cur = loadOfficeAttendance();
  return saveOfficeAttendance({
    ...DEFAULT_OFFICE_ATTENDANCE,
    settings: { ...cur.settings }
  });
}

/* ───────────────────── Date & Time Helpers ───────────────────── */

export function parseTimeToMinutes(hhmm = '10:00', fallback = 600) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallback;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) return fallback;
  return h * 60 + min;
}

export function formatMinutes12h(totalMin) {
  const clamped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDurationHrs(mins) {
  const r = Math.max(0, Math.round(mins));
  const h = Math.floor(r / 60);
  const m = r % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function makeDateKey(y, m0, d) {
  if (!Number.isInteger(y) || !Number.isInteger(m0) || !Number.isInteger(d)) return '';
  if (y < 2020 || y > 2035 || m0 < 0 || m0 > 11 || d < 1 || d > 31) return '';
  const dt = new Date(y, m0, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m0 || dt.getDate() !== d) return '';
  return getLocalDateKey(dt);
}

function excelSerialToDateKey(serial) {
  const n = Number(serial);
  if (!Number.isFinite(n) || n < 43831 || n > 55000) return ''; // ~2020 to ~2050
  const utcMs = Math.round((n - 25569) * 86400 * 1000);
  const dt = new Date(utcMs);
  return makeDateKey(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

export function parseFlexibleDate(raw, hintYear = new Date().getFullYear(), hintMonth0 = null) {
  if (raw === null || raw === undefined || raw === '') return '';
  if (raw instanceof Date && Number.isFinite(raw.getTime())) {
    return makeDateKey(raw.getFullYear(), raw.getMonth(), raw.getDate());
  }
  if (typeof raw === 'number') {
    return excelSerialToDateKey(raw);
  }
  const s = String(raw).trim();
  if (!s) return '';

  // Pure numeric Excel serial string
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const k = excelSerialToDateKey(Number(s));
    if (k) return k;
  }

  // YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (m) return makeDateKey(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  // DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY (Indian format default: DD/MM/YYYY)
  m = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
  if (m) {
    let a = Number(m[1]);
    let b = Number(m[2]);
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    // Swap only if second number cannot be a month
    if (b > 12 && a <= 12) {
      const tmp = a;
      a = b;
      b = tmp;
    }
    return makeDateKey(y, b - 1, a);
  }

  // DD MMM YYYY or DD-MMM-YY or DD MMM
  m = s.match(/\b(\d{1,2})[\s\-/,.]*(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/,.]*(20\d{2}|\d{2})?\b/i);
  if (m) {
    const d = Number(m[1]);
    const m0 = MONTH_MAP[m[2].toLowerCase()];
    let y = m[3] ? Number(m[3]) : hintYear;
    if (y < 100) y += 2000;
    return makeDateKey(y, m0, d);
  }

  // MMM DD, YYYY
  m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-/,.]+(\d{1,2})[\s\-/,.]*(20\d{2})?\b/i);
  if (m) {
    const m0 = MONTH_MAP[m[1].toLowerCase()];
    const d = Number(m[2]);
    const y = m[3] ? Number(m[3]) : hintYear;
    return makeDateKey(y, m0, d);
  }

  // Single day number when month/year hint exists
  if (hintMonth0 !== null && /^\d{1,2}$/.test(s)) {
    return makeDateKey(hintYear, hintMonth0, Number(s));
  }

  return '';
}

function detectMonthYearHint(text = '', fallbackYear = new Date().getFullYear()) {
  const s = String(text || '');
  const ym = s.match(/\b(20\d{2})[-/_ ](0?[1-9]|1[0-2])\b/);
  if (ym) return { year: Number(ym[1]), month0: Number(ym[2]) - 1 };

  const mm = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s\-_/',]*(20\d{2}|\d{2})?\b/i);
  if (mm) {
    let y = mm[2] ? Number(mm[2]) : fallbackYear;
    if (y < 100) y += 2000;
    return { year: y, month0: MONTH_MAP[mm[1].toLowerCase()] };
  }
  return { year: fallbackYear, month0: null };
}

export function classifyAttendanceStatus(rawText = '') {
  const s = String(rawText || '').trim();
  if (!s) return null;
  const low = s.toLowerCase();

  // Holiday checks
  if (
    /\b(public\s*holiday|govt\.?\s*holiday|holiday|festival|pongal|diwali|deepavali|christmas|new\s*year|republic\s*day|independence\s*day|gandhi\s*jayanti|may\s*day|tamil\s*new|ayudha|ph|rh|gh|nh|h)\b/.test(
      low
    )
  ) {
    return { status: 'holiday', label: s.length <= 22 ? s : 'Holiday' };
  }

  // Week-off checks
  if (
    /\b(week\s*off|weekoff|weekly\s*off|wo|w\/o|sun\s*off|sat\s*off|sunday|2nd\s*sat|4th\s*sat|second\s*sat|fourth\s*sat|comp\s*off|c-off|coff|off\s*day|non[\s-]*working|off)\b/.test(
      low
    )
  ) {
    return { status: 'weekoff', label: s.length <= 18 ? s : 'Week Off' };
  }

  // Half-day checks
  if (/\b(half\s*day|halfday|hd|fn\s*leave|an\s*leave|morning\s*leave|afternoon\s*leave|0\.5)\b/.test(low)) {
    return { status: 'halfday', label: 'Half Day' };
  }

  // Leave / Absent checks
  if (
    /\b(casual\s*leave|earned\s*leave|medical\s*leave|sick\s*leave|leave|cl|el|ml|sl|pl|dl|eol|lop|lwp|absent|abs|vacation|on\s*leave|od|l|a|ab|lv)\b/.test(
      low
    )
  ) {
    return { status: 'leave', label: s.length <= 18 ? s : 'Leave' };
  }

  // Working / Present checks
  if (
    /\b(working|work\s*day|workday|present|office|duty|full\s*day|fd|attended|shift|wfo|wfh|yes|p|w)\b/.test(low) ||
    /[✓✔☑]/.test(s)
  ) {
    return { status: 'working', label: s.length <= 18 ? s : 'Working' };
  }

  // Presence of office time range like "10:00 - 17:45" implies working day
  if (/\b\d{1,2}[:.]\d{2}\s*(am|pm)?\s*[-–to]+\s*\d{1,2}[:.]\d{2}/i.test(low)) {
    return { status: 'working', label: 'Working' };
  }

  return null;
}

/* ───────────────────── Multi-Layout Parsers ───────────────────── */

function parseMatrixRows(rows, sheetName = '') {
  const found = {};
  const fallbackYear = new Date().getFullYear();
  const sheetHint = detectMonthYearHint(sheetName, fallbackYear);

  // Find header row containing many day numbers (1..31)
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const row = rows[r] || [];
    const dayCols = [];
    for (let c = 0; c < row.length; c++) {
      const val = String(row[c] ?? '').trim();
      const numMatch = val.match(/^(\d{1,2})$/);
      if (numMatch) {
        const d = Number(numMatch[1]);
        if (d >= 1 && d <= 31) dayCols.push({ col: c, day: d });
      }
    }
    if (dayCols.length >= 10) {
      // Found a horizontal day-number header!
      for (let rr = r + 1; rr < rows.length; rr++) {
        const dataRow = rows[rr] || [];
        if (!dataRow.some((x) => x !== null && x !== undefined && String(x).trim() !== '')) continue;
        // Try detecting month/year from first 2 label columns
        const labelText = `${dataRow[0] ?? ''} ${dataRow[1] ?? ''}`.trim();
        const rowHint = detectMonthYearHint(labelText, sheetHint.year);
        const effYear = rowHint.month0 !== null ? rowHint.year : sheetHint.year;
        const effMonth0 = rowHint.month0 !== null ? rowHint.month0 : sheetHint.month0;
        if (effMonth0 === null) continue;

        for (const dc of dayCols) {
          const cell = String(dataRow[dc.col] ?? '').trim();
          const cls = classifyAttendanceStatus(cell);
          if (!cls) continue;
          const dateKey = makeDateKey(effYear, effMonth0, dc.day);
          if (dateKey) found[dateKey] = { ...cls, raw: cell };
        }
      }
      break;
    }
  }
  return found;
}

function parseTableRows(rows, sheetName = '') {
  const found = {};
  const fallbackYear = new Date().getFullYear();
  const sheetHint = detectMonthYearHint(sheetName, fallbackYear);

  let headerIdx = -1;
  let dateCol = -1;
  let statusCols = [];
  let inTimeCol = -1;

  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const row = (rows[r] || []).map((c) => String(c ?? '').trim().toLowerCase());
    const dIdx = row.findIndex((h) => /\b(date|day\s*date|attendance\s*date|dt)\b/.test(h));
    const sIdxs = [];
    row.forEach((h, i) => {
      if (/\b(status|attendance|type|remark|remarks|leave|category|state|note|notes|shift|work|present|absent|holiday)\b/.test(h)) {
        sIdxs.push(i);
      }
    });
    const inIdx = row.findIndex((h) => /\b(in\s*time|punch\s*in|check\s*in|login|time\s*in)\b/.test(h));
    if (dIdx >= 0 && (sIdxs.length > 0 || inIdx >= 0)) {
      headerIdx = r;
      dateCol = dIdx;
      statusCols = sIdxs;
      inTimeCol = inIdx;
      break;
    }
  }

  const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;

  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r] || [];
    if (!row.length) continue;

    let dateKey = '';
    let usedDateCol = dateCol;
    if (dateCol >= 0) {
      dateKey = parseFlexibleDate(row[dateCol], sheetHint.year, sheetHint.month0);
    } else {
      // Headerless table: scan first 2 columns for a date
      for (let c = 0; c < Math.min(row.length, 3); c++) {
        const k = parseFlexibleDate(row[c], sheetHint.year, sheetHint.month0);
        if (k) {
          dateKey = k;
          usedDateCol = c;
          break;
        }
      }
    }
    if (!dateKey) continue;

    // Combine candidate status cells
    let cls = null;
    let rawLabel = '';
    const candidateCols = statusCols.length > 0
      ? statusCols
      : row.map((_, i) => i).filter((i) => i !== usedDateCol);

    for (const c of candidateCols) {
      const cell = String(row[c] ?? '').trim();
      if (!cell) continue;
      const attempt = classifyAttendanceStatus(cell);
      if (attempt) {
        cls = attempt;
        rawLabel = cell;
        break;
      }
    }

    // Fallback: if row has an In-Time value (like 10:00) and no leave keyword
    if (!cls && inTimeCol >= 0) {
      const inVal = String(row[inTimeCol] ?? '').trim();
      if (/\d{1,2}[:.]\d{2}/.test(inVal)) {
        cls = { status: 'working', label: 'Working' };
        rawLabel = inVal;
      }
    }

    if (cls) {
      found[dateKey] = { ...cls, raw: rawLabel };
    }
  }

  return found;
}

export function parseAttendanceRows(rows, sheetName = '') {
  if (!Array.isArray(rows) || rows.length === 0) return {};
  const fromTable = parseTableRows(rows, sheetName);
  const fromMatrix = parseMatrixRows(rows, sheetName);
  return Object.keys(fromMatrix).length > Object.keys(fromTable).length
    ? { ...fromTable, ...fromMatrix }
    : { ...fromMatrix, ...fromTable };
}

export function parseAttendanceText(text = '', fileName = '') {
  const found = {};
  const fallbackYear = new Date().getFullYear();
  const fileHint = detectMonthYearHint(fileName, fallbackYear);
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let activeYear = fileHint.year;
  let activeMonth0 = fileHint.month0;

  for (const line of lines) {
    // Update active month context from section headings (e.g. "January 2027")
    if (line.length <= 28 && /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|20\d{2})/i.test(line)) {
      const h = detectMonthYearHint(line, activeYear);
      if (h.month0 !== null) {
        activeYear = h.year;
        activeMonth0 = h.month0;
      }
    }

    // Handle date ranges: "02/01/2027 to 04/01/2027 Leave" or "02 Jan - 04 Jan CL"
    const rangeMatch = line.match(
      /^(.+?)\s+(?:to|–|—|-)\s+(.+?)[\s:;,-]+(working|present|office|duty|leave|cl|el|ml|sl|holiday|govt holiday|week\s*off|wo|absent|half\s*day|hd|off)\b(.*)$/i
    );
    if (rangeMatch) {
      const d1 = parseFlexibleDate(rangeMatch[1], activeYear, activeMonth0);
      const d2 = parseFlexibleDate(rangeMatch[2], activeYear, activeMonth0);
      const cls = classifyAttendanceStatus(`${rangeMatch[3]} ${rangeMatch[4] || ''}`);
      if (d1 && d2 && cls) {
        let cur = new Date(`${d1}T00:00:00`);
        const end = new Date(`${d2}T00:00:00`);
        let guard = 0;
        while (cur <= end && guard < 120) {
          found[getLocalDateKey(cur)] = { ...cls, raw: line.slice(0, 40) };
          cur.setDate(cur.getDate() + 1);
          guard++;
        }
        continue;
      }
    }

    // Single line with date + status anywhere
    const dateKey = parseFlexibleDate(line, activeYear, activeMonth0);
    if (!dateKey) continue;
    const cls = classifyAttendanceStatus(line);
    if (cls) {
      found[dateKey] = { ...cls, raw: line.slice(0, 40) };
    }
  }
  return found;
}

/* ───────────────────── Google Drive Discovery & Reader ───────────────────── */

function createErr(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

async function driveJson(url, accessToken) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw createErr(res.status, body?.error?.message || `Google Drive request failed (${res.status})`);
  }
  return res.json();
}

function isNonInterviewName(name = '') {
  return /non[\s\-_]*interview/i.test(String(name || ''));
}

export async function findNonInterviewFolder(accessToken, existingCatalog = null, manualFolderUrlOrId = '') {
  if (manualFolderUrlOrId && String(manualFolderUrlOrId).trim()) {
    const id = extractDriveFolderId(manualFolderUrlOrId);
    const meta = await driveJson(
      `${DRIVE_API}/files/${encodeURIComponent(id)}?fields=id,name,mimeType,webViewLink&supportsAllDrives=true`,
      accessToken
    );
    if (meta.mimeType !== FOLDER_MIME) {
      throw createErr(400, 'The pasted Drive link is not a folder.');
    }
    return meta;
  }

  // 1. Search Google Drive directly for folder matching "non interview"
  const searches = [
    `mimeType = '${FOLDER_MIME}' and trashed = false and name contains 'Non'`,
    `mimeType = '${FOLDER_MIME}' and trashed = false and name contains 'interview'`,
    `mimeType = '${FOLDER_MIME}' and trashed = false and name contains 'attendance'`
  ];

  const candidates = [];
  for (const q of searches) {
    const qs = new URLSearchParams({
      q,
      fields: 'files(id,name,mimeType,webViewLink,modifiedTime)',
      pageSize: '20',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true'
    });
    try {
      const data = await driveJson(`${DRIVE_API}/files?${qs.toString()}`, accessToken);
      for (const f of data.files || []) {
        if (!candidates.some((c) => c.id === f.id)) candidates.push(f);
      }
    } catch (err) {
      if (err?.status === 401) throw err;
    }
    const exact = candidates.find((c) => isNonInterviewName(c.name));
    if (exact) return exact;
  }

  // 2. Fallback: look in existing catalog folder names if present
  if (existingCatalog?.subjects?.length) {
    const matched = existingCatalog.subjects.find((s) => isNonInterviewName(s.name));
    if (matched?.id) {
      return {
        id: matched.id,
        name: matched.name,
        mimeType: FOLDER_MIME,
        webViewLink: `https://drive.google.com/drive/folders/${matched.id}`
      };
    }
  }

  // 3. Fallback: folder explicitly named with "attendance"
  const att = candidates.find((c) => /attendance/i.test(c.name || ''));
  if (att) return att;

  return null;
}

export async function listFolderAttendanceFiles(accessToken, folderId, depth = 0, prefix = '') {
  if (depth > 2) return [];
  const qs = new URLSearchParams({
    q: `'${folderId}' in parents and trashed = false`,
    fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink,shortcutDetails)',
    pageSize: '100',
    orderBy: 'modifiedTime desc',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true'
  });
  const data = await driveJson(`${DRIVE_API}/files?${qs.toString()}`, accessToken);
  const items = data.files || [];
  const out = [];

  for (const item of items) {
    let effId = item.id;
    let effMime = item.mimeType;
    if (item.mimeType === 'application/vnd.google-apps.shortcut' && item.shortcutDetails) {
      effId = item.shortcutDetails.targetId;
      effMime = item.shortcutDetails.targetMimeType;
    }
    if (effMime === FOLDER_MIME) {
      const subPath = prefix ? `${prefix} / ${item.name}` : item.name;
      const sub = await listFolderAttendanceFiles(accessToken, effId, depth + 1, subPath);
      out.push(...sub);
    } else {
      out.push({
        id: effId,
        name: item.name,
        mimeType: effMime,
        size: Number(item.size || 0),
        modifiedTime: item.modifiedTime || '',
        webViewLink: item.webViewLink || `https://drive.google.com/file/d/${effId}/view`,
        folderPath: prefix
      });
    }
  }
  return out;
}

export function pickBestAttendanceFile(files = []) {
  if (!files.length) return null;
  const supported = files.filter((f) => {
    const n = (f.name || '').toLowerCase();
    return (
      f.mimeType === GSHEET_MIME ||
      XLSX_MIMES.has(f.mimeType) ||
      f.mimeType === GDOC_MIME ||
      f.mimeType === PDF_MIME ||
      f.mimeType === 'text/csv' ||
      f.mimeType === 'text/plain' ||
      f.mimeType === 'application/json' ||
      /\.(xlsx|xls|ods|csv|tsv|txt|json|pdf)$/.test(n)
    );
  });
  if (!supported.length) return files[0];

  const score = (f) => {
    const n = (f.name || '').toLowerCase();
    let s = 0;
    if (/(attend|working|leave|duty|office|shift|calendar|roster|schedule)/.test(n)) s += 100;
    if (f.mimeType === GSHEET_MIME || XLSX_MIMES.has(f.mimeType) || /\.xlsx?$/.test(n)) s += 40;
    if (f.mimeType === 'text/csv' || /\.csv$/.test(n)) s += 35;
    if (f.mimeType === 'application/json' || /\.json$/.test(n)) s += 25;
    if (f.mimeType === GDOC_MIME || f.mimeType === 'text/plain') s += 15;
    if (f.mimeType === PDF_MIME || /\.pdf$/.test(n)) s += 10;
    return s;
  };
  return [...supported].sort((a, b) => score(b) - score(a))[0];
}

export async function fetchAndParseDriveAttendance(accessToken, file) {
  if (!file?.id) throw createErr(400, 'No attendance file selected.');
  const id = encodeURIComponent(file.id);
  const mime = file.mimeType || '';
  const nameLow = (file.name || '').toLowerCase();
  const headers = { Authorization: `Bearer ${accessToken}` };

  // Google Sheets -> export CSV (or xlsx to capture ALL tabs/months!)
  if (mime === GSHEET_MIME) {
    const XLSX = await import('xlsx');
    const res = await fetch(
      `${DRIVE_API}/files/${id}/export?mimeType=application%2Fvnd.openxmlformats-officedocument.spreadsheetml.sheet`,
      { headers }
    );
    if (res.ok) {
      const buf = await res.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: false });
      const combined = {};
      for (const sName of wb.SheetNames) {
        const ws = wb.Sheets[sName];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
        Object.assign(combined, parseAttendanceRows(rows, sName));
      }
      return combined;
    }
    // Fallback CSV export
    const csvRes = await fetch(`${DRIVE_API}/files/${id}/export?mimeType=text%2Fcsv`, { headers });
    if (!csvRes.ok) throw createErr(csvRes.status, `Could not export Google Sheet (${csvRes.status})`);
    const csvText = await csvRes.text();
    const wb = XLSX.read(csvText, { type: 'string' });
    const first = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(first, { header: 1, raw: true, defval: '' });
    return parseAttendanceRows(rows, file.name);
  }

  // Excel (.xlsx / .xls / .ods)
  if (XLSX_MIMES.has(mime) || /\.(xlsx|xls|ods)$/.test(nameLow)) {
    const XLSX = await import('xlsx');
    const res = await fetch(`${DRIVE_API}/files/${id}?alt=media&supportsAllDrives=true`, { headers });
    if (!res.ok) throw createErr(res.status, `Could not download spreadsheet (${res.status})`);
    const buf = await res.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: false });
    const combined = {};
    for (const sName of wb.SheetNames) {
      const ws = wb.Sheets[sName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
      Object.assign(combined, parseAttendanceRows(rows, sName));
    }
    return combined;
  }

  // CSV / TSV
  if (mime === 'text/csv' || /\.(csv|tsv)$/.test(nameLow)) {
    const XLSX = await import('xlsx');
    const res = await fetch(`${DRIVE_API}/files/${id}?alt=media&supportsAllDrives=true`, { headers });
    if (!res.ok) throw createErr(res.status, `Could not download CSV (${res.status})`);
    const text = await res.text();
    const wb = XLSX.read(text, { type: 'string' });
    const first = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(first, { header: 1, raw: true, defval: '' });
    const fromRows = parseAttendanceRows(rows, file.name);
    return Object.keys(fromRows).length > 0 ? fromRows : parseAttendanceText(text, file.name);
  }

  // Google Doc
  if (mime === GDOC_MIME) {
    const res = await fetch(`${DRIVE_API}/files/${id}/export?mimeType=text%2Fplain`, { headers });
    if (!res.ok) throw createErr(res.status, `Could not export Google Doc (${res.status})`);
    const text = await res.text();
    return parseAttendanceText(text, file.name);
  }

  // JSON
  if (mime === 'application/json' || nameLow.endsWith('.json')) {
    const res = await fetch(`${DRIVE_API}/files/${id}?alt=media&supportsAllDrives=true`, { headers });
    if (!res.ok) throw createErr(res.status, `Could not download JSON (${res.status})`);
    const json = await res.json();
    const out = {};
    if (Array.isArray(json)) {
      for (const item of json) {
        const k = parseFlexibleDate(item?.date || item?.day || item?.Date);
        const cls = classifyAttendanceStatus(item?.status || item?.type || item?.Status || item?.remarks);
        if (k && cls) out[k] = { ...cls, raw: String(item?.status || item?.type || '') };
      }
    } else if (json && typeof json === 'object') {
      for (const [key, val] of Object.entries(json)) {
        const k = parseFlexibleDate(key);
        const txt = typeof val === 'string' ? val : val?.status || val?.type || '';
        const cls = classifyAttendanceStatus(txt);
        if (k && cls) out[k] = { ...cls, raw: String(txt) };
      }
    }
    return out;
  }

  // PDF text extraction (using existing pdfjs-dist!)
  if (mime === PDF_MIME || nameLow.endsWith('.pdf')) {
    const pdfjsLib = await import('pdfjs-dist');
    const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
    const res = await fetch(`${DRIVE_API}/files/${id}?alt=media&supportsAllDrives=true`, { headers });
    if (!res.ok) throw createErr(res.status, `Could not download PDF (${res.status})`);
    const buf = await res.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const maxPages = Math.min(doc.numPages || 1, 15);
    const lines = [];
    for (let p = 1; p <= maxPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      // Group text items by Y coordinate to rebuild table lines
      const byY = new Map();
      for (const item of tc.items || []) {
        const str = String(item.str || '').trim();
        if (!str) continue;
        const y = Math.round((item.transform?.[5] || 0) / 4) * 4;
        if (!byY.has(y)) byY.set(y, []);
        byY.get(y).push({ x: item.transform?.[4] || 0, str });
      }
      const sortedYs = [...byY.keys()].sort((a, b) => b - a);
      for (const y of sortedYs) {
        const rowText = byY.get(y).sort((a, b) => a.x - b.x).map((t) => t.str).join('  ');
        lines.push(rowText);
      }
    }
    return parseAttendanceText(lines.join('\n'), file.name);
  }

  // Plain text fallback
  const res = await fetch(`${DRIVE_API}/files/${id}?alt=media&supportsAllDrives=true`, { headers });
  if (!res.ok) throw createErr(res.status, `Could not download file (${res.status})`);
  const text = await res.text();
  return parseAttendanceText(text, file.name);
}

/* ───────────────────── Study Schedule & Exam-Date Planner ───────────────────── */

export function resolveDayStatus(dateKey, attendance) {
  const ov = attendance?.overrides?.[dateKey];
  if (ov) {
    return {
      status: ov,
      label:
        ov === 'working' ? 'Working (Manual)'
          : ov === 'halfday' ? 'Half Day (Manual)'
            : ov === 'leave' ? 'Leave (Manual)'
              : ov === 'holiday' ? 'Holiday (Manual)'
                : 'Week Off (Manual)',
      source: 'override'
    };
  }
  const fromDrive = attendance?.days?.[dateKey];
  if (fromDrive?.status) {
    return {
      status: fromDrive.status,
      label: fromDrive.label || fromDrive.status,
      source: 'drive'
    };
  }
  // Fallback ONLY for dates not covered by the Drive sheet
  const dt = new Date(`${dateKey}T00:00:00`);
  const dow = dt.getDay(); // 0=Sun, 6=Sat
  const rule = attendance?.settings?.defaultWeekendOff || 'sunday';
  if (rule === 'sunday' && dow === 0) {
    return { status: 'weekoff', label: 'Sunday (Assumed)', source: 'assumed' };
  }
  if (rule === 'sat_sun' && (dow === 0 || dow === 6)) {
    return { status: 'weekoff', label: dow === 0 ? 'Sunday (Assumed)' : 'Saturday (Assumed)', source: 'assumed' };
  }
  return { status: 'working', label: 'Office Day (Assumed)', source: 'assumed' };
}

export function buildDailyTimetable(
  dayStatus,
  settings = DEFAULT_ATTENDANCE_SETTINGS,
  focusLabel = 'High-Weight Unit',
  focusMeta = {}
) {
  const workStartMin = parseTimeToMinutes(settings.workStart, 10 * 60);
  const workEndMin = parseTimeToMinutes(settings.workEnd, 17 * 60 + 45);
  const commute = Math.max(0, Math.min(120, Number(settings.commuteMin ?? 30)));
  const wakeMin = parseTimeToMinutes(settings.wakeTime, 6 * 60);
  const sleepMin = parseTimeToMinutes(settings.sleepTime, 22 * 60 + 30);
  const intensity = settings.intensity || 'balanced';
  const lunchRev = settings.lunchRevision !== false;

  const uNum = focusMeta.unitNumber || 6;
  const uRoman = focusMeta.romanNumeral || 'VI';
  const theoryRoute = `/unit/${uNum}`;
  const cheatRoute = `/unit/${uNum}?tab=cheatsheet`;
  const numericalRoute = uNum === 6 ? '/unit/6?tab=powerlab' : `/unit/${uNum}`;

  const isOff = dayStatus === 'leave' || dayStatus === 'holiday' || dayStatus === 'weekoff';
  const isHalf = dayStatus === 'halfday';

  // Full Off / Leave / Holiday Day Schedule
  if (isOff) {
    const cap = intensity === 'light' ? 360 : intensity === 'intensive' ? 570 : 480; // 6h / 8h / 9.5h
    const slots = [
      {
        id: 'off_theory',
        time: `${formatMinutes12h(wakeMin + 60)} – ${formatMinutes12h(wakeMin + 210)}`,
        minutes: 150,
        kind: 'theory',
        title: `Deep Concept Study: ${focusLabel}`,
        detail: 'Complete syllabus notes, formulas & Tamil recall while mind is fresh.',
        route: theoryRoute,
        ctaLabel: `Open Unit ${uRoman}`
      },
      {
        id: 'off_numerical',
        time: `${formatMinutes12h(wakeMin + 240)} – ${formatMinutes12h(wakeMin + 390)}`,
        minutes: 150,
        kind: 'numerical',
        title: uNum === 6 ? `Unit ${uRoman} Power Lab & Numericals` : `Numericals & YCT Drill (Unit ${uRoman})`,
        detail: 'Timed 40–60 AE-model questions + step-by-step numerical practice.',
        route: numericalRoute,
        ctaLabel: uNum === 6 ? 'Open Power Lab' : 'Solve Numericals'
      },
      {
        id: 'off_mock',
        time: '02:30 PM – 04:00 PM',
        minutes: 90,
        kind: 'mock',
        title: 'Full / Sectional Mock Test',
        detail: 'Use leave day for uninterrupted exam-hall sitting stamina.',
        route: '/practice',
        ctaLabel: 'Start Mock'
      },
      {
        id: 'off_review',
        time: '05:00 PM – 06:30 PM',
        minutes: 90,
        kind: 'review',
        title: 'Mock Analysis & Mistake Notebook',
        detail: 'Tag weak traps, revisit cheat-sheet cards & plan tomorrow.',
        route: '/revision?tab=mistakes&focus=1',
        ctaLabel: 'Review Mistakes'
      }
    ];
    if (intensity === 'intensive') {
      slots.push({
        id: 'off_revision',
        time: '08:00 PM – 09:30 PM',
        minutes: 90,
        kind: 'revision',
        title: 'Rapid Formula & PYQ Revision',
        detail: 'Close the day with high-frequency 2024–2026 PYQ recall.',
        route: cheatRoute,
        ctaLabel: 'Cheat Sheet'
      });
    }
    const trimmed = [];
    let sum = 0;
    for (const sl of slots) {
      if (sum >= cap) break;
      trimmed.push(sl);
      sum += sl.minutes;
    }
    return {
      slots: trimmed,
      totalMinutes: trimmed.reduce((a, b) => a + b.minutes, 0)
    };
  }

  // Working Day (default 10:00 AM – 5:45 PM) or Half Day
  const slots = [];
  const morningEnd = Math.max(wakeMin + 30, workStartMin - commute - 30);
  const rawMorning = Math.max(0, morningEnd - wakeMin - 15); // 15m freshen up
  const morningDur =
    intensity === 'light' ? Math.min(rawMorning, 75) : intensity === 'intensive' ? Math.min(rawMorning, 180) : Math.min(rawMorning, 120);

  if (morningDur >= 30) {
    const start = morningEnd - morningDur;
    slots.push({
      id: 'morning_theory',
      time: `${formatMinutes12h(start)} – ${formatMinutes12h(morningEnd)}`,
      minutes: morningDur,
      kind: 'theory',
      title: `Morning Deep Study: ${focusLabel}`,
      detail: 'Fresh-brain block before office — formulas, concepts & numericals.',
      route: theoryRoute,
      ctaLabel: `Study Unit ${uRoman}`
    });
  }

  // Fixed Office Shift block (shown visually, 0 study mins)
  slots.push({
    id: 'office_shift',
    time: `${formatMinutes12h(workStartMin)} – ${formatMinutes12h(isHalf ? Math.round((workStartMin + workEndMin) / 2) : workEndMin)}`,
    minutes: 0,
    kind: 'office',
    title: isHalf ? 'Office Shift (Half Day)' : 'Office Working Hours',
    detail: commute > 0 ? `Includes ±${commute}m commute buffer around shift.` : 'Normal duty hours.',
    route: '',
    ctaLabel: ''
  });

  if (!isHalf && lunchRev && workEndMin - workStartMin >= 300) {
    slots.push({
      id: 'lunch_revision',
      time: '01:15 PM – 01:45 PM',
      minutes: 30,
      kind: 'revision',
      title: `Lunch Micro-Revision: Unit ${uRoman} Cheat Sheet`,
      detail: '1-page Cheat Sheet, Tamil shortcuts, or 2nd 5-PYQ phone batch.',
      route: cheatRoute,
      ctaLabel: 'Open Cheat Sheet'
    });
  }

  const effectiveEnd = isHalf ? Math.round((workStartMin + workEndMin) / 2) : workEndMin;
  const eveningStart = effectiveEnd + commute + 45; // unwind/dinner
  const rawEvening = Math.max(0, sleepMin - 15 - eveningStart);
  const eveningTarget = isHalf
    ? intensity === 'light' ? 180 : intensity === 'intensive' ? 270 : 225
    : intensity === 'light' ? 90 : intensity === 'intensive' ? 180 : 135;
  const eveningDur = Math.min(rawEvening, eveningTarget);

  if (eveningDur >= 30) {
    slots.push({
      id: isHalf ? 'half_evening_practice' : 'evening_practice',
      time: `${formatMinutes12h(eveningStart)} – ${formatMinutes12h(eveningStart + eveningDur)}`,
      minutes: eveningDur,
      kind: 'practice',
      title: isHalf ? `Extended Practice: ${focusLabel}` : 'Evening 25-PYQ Sprint & YCT Practice',
      detail: isHalf
        ? 'Extra afternoon/evening hours from half-day leave — tackle mocks & mistakes.'
        : 'Finish remaining 5-PYQ batches, review wrong options & update Mistake Notebook.',
      route: isHalf ? '/practice' : '/pyq-bank',
      ctaLabel: isHalf ? 'Start Practice' : 'Open PYQ Bank'
    });
  }

  return {
    slots,
    totalMinutes: slots.reduce((a, b) => a + b.minutes, 0)
  };
}

export function buildOfficeStudyPlan({ attendance, units = [], examDate = '' }) {
  const safeAtt = attendance || DEFAULT_OFFICE_ATTENDANCE;
  const settings = { ...DEFAULT_ATTENDANCE_SETTINGS, ...(safeAtt.settings || {}) };
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayKey = getLocalDateKey(todayStart);

  // Build sorted priority list of pending Code 400 units
  const pendingUnits = (units || [])
    .map((u) => {
      const total = Number(u.topicCount || u.totalTopics || 0);
      const done = Number(u.completedTopics || 0);
      const remaining = Math.max(0, total - done);
      const weight = Number(u.questionWeightage || 15);
      const pct = Number(u.completionPct || 0);
      const priority = remaining > 0 ? weight * (1 + (100 - pct) / 100) : 0;
      return {
        unitNumber: u.unitNumber,
        romanNumeral: u.romanNumeral,
        title: u.title,
        questionWeightage: weight,
        completionPct: pct,
        remainingTopics: remaining,
        priority
      };
    })
    .filter((u) => u.remainingTopics > 0)
    .sort((a, b) => b.priority - a.priority);

  const totalRemainingTopics = pendingUnits.reduce((s, u) => s + u.remainingTopics, 0);
  const todayInfo = resolveDayStatus(todayKey, safeAtt);
  const topUnit = pendingUnits[0] || null;
  const primaryFocus = topUnit ? `Unit ${topUnit.romanNumeral}: ${topUnit.title}` : 'Full Mock & Revision';
  const todayTable = buildDailyTimetable(todayInfo.status, settings, primaryFocus, {
    unitNumber: topUnit?.unitNumber || 6,
    romanNumeral: topUnit?.romanNumeral || 'VI',
    unitTitle: topUnit?.title || 'Power Systems'
  });

  const workTable = buildDailyTimetable('working', settings);
  const offTable = buildDailyTimetable('leave', settings);
  const halfTable = buildDailyTimetable('halfday', settings);

  // Compute day-by-day schedule to exam date (or next 14 days preview if no exam date set)
  let daysLeft = 0;
  let horizonDays = 14;
  let examStatus = 'unset';

  if (examDate) {
    const targetMs = new Date(`${examDate}T00:00:00`).getTime();
    if (Number.isFinite(targetMs)) {
      const diff = Math.ceil((targetMs - todayStart.getTime()) / (24 * 60 * 60 * 1000));
      if (diff < 0) {
        examStatus = 'past';
        daysLeft = 0;
        horizonDays = 14;
      } else if (diff === 0) {
        examStatus = 'today';
        daysLeft = 0;
        horizonDays = 1;
      } else {
        examStatus = 'upcoming';
        daysLeft = diff;
        horizonDays = Math.min(diff, 365);
      }
    }
  }

  let workingDays = 0;
  let halfDays = 0;
  let leaveDays = 0;
  let holidayDays = 0;
  let weekOffDays = 0;
  let driveCoveredDays = 0;
  let assumedDays = 0;
  let totalMinutes = 0;

  const calendarDays = [];
  for (let i = 0; i < horizonDays; i++) {
    const d = new Date(todayStart);
    d.setDate(todayStart.getDate() + i);
    const key = getLocalDateKey(d);
    const info = resolveDayStatus(key, safeAtt);
    const mins =
      info.status === 'working'
        ? workTable.totalMinutes
        : info.status === 'halfday'
          ? halfTable.totalMinutes
          : offTable.totalMinutes;

    if (info.status === 'working') workingDays++;
    else if (info.status === 'halfday') halfDays++;
    else if (info.status === 'leave') leaveDays++;
    else if (info.status === 'holiday') holidayDays++;
    else weekOffDays++;

    if (info.source === 'drive' || info.source === 'override') driveCoveredDays++;
    else assumedDays++;

    totalMinutes += mins;
    calendarDays.push({
      dateKey: key,
      dateObj: d,
      weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayLabel: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      ...info,
      studyMinutes: mins
    });
  }

  // Reserve final revision buffer if upcoming exam date has >= 10 days
  const revisionDaysCount = examStatus === 'upcoming' && horizonDays >= 10
    ? Math.max(2, Math.min(14, Math.round(horizonDays * 0.12)))
    : 0;
  const studyPhaseDays = calendarDays.slice(0, Math.max(1, calendarDays.length - revisionDaysCount));
  const studyPhaseMinutes = studyPhaseDays.reduce((s, d) => s + d.studyMinutes, 0);

  // Allocate minutes proportionally across pending units by remainingTopics * weightage
  const unitBuckets = pendingUnits.map((u) => ({
    ...u,
    weightScore: Math.max(1, u.remainingTopics * Math.sqrt(u.questionWeightage)),
    allocatedMinutes: 0
  }));
  const totalWeightScore = unitBuckets.reduce((s, u) => s + u.weightScore, 0) || 1;
  unitBuckets.forEach((b) => {
    b.allocatedMinutes = Math.round((b.weightScore / totalWeightScore) * studyPhaseMinutes);
  });

  // Assign each calendar day a real unit focus (or full revision/mock!)
  let bucketIdx = 0;
  let bucketUsed = 0;
  let offDayCount = 0;

  const schedule = calendarDays.map((day, idx) => {
    const isFinalRevision = revisionDaysCount > 0 && idx >= calendarDays.length - revisionDaysCount;
    const isOff = day.status === 'leave' || day.status === 'holiday' || day.status === 'weekoff';

    if (isFinalRevision) {
      return {
        ...day,
        phase: 'revision',
        unitNumber: null,
        unitLabel: 'Final Revision',
        taskTitle: idx === calendarDays.length - 1 ? 'Light Formula & Calm Confidence Day' : '200-Q Full Mock + Weak Traps Recap'
      };
    }

    if (unitBuckets.length === 0) {
      return {
        ...day,
        phase: 'mock',
        unitNumber: null,
        unitLabel: 'Mocks & YCT',
        taskTitle: isOff ? 'Full-Length 200-Q Mock & Deep Analysis' : '50-Q Mixed PYQ Sprint + Mistakes'
      };
    }

    const curBucket = unitBuckets[Math.min(bucketIdx, unitBuckets.length - 1)];
    bucketUsed += day.studyMinutes;
    if (bucketUsed >= curBucket.allocatedMinutes && bucketIdx < unitBuckets.length - 1) {
      bucketIdx++;
      bucketUsed = 0;
    }

    let taskTitle = `Unit ${curBucket.romanNumeral}: Concepts + PYQs`;
    if (isOff) {
      offDayCount++;
      taskTitle =
        offDayCount % 2 === 0
          ? `Off-Day Full Mock + Unit ${curBucket.romanNumeral} Review`
          : `Off-Day Deep Sprint: Unit ${curBucket.romanNumeral} (${curBucket.remainingTopics} left)`;
    } else if (day.status === 'halfday') {
      taskTitle = `Half-Day Boost: Unit ${curBucket.romanNumeral} Numericals`;
    }

    return {
      ...day,
      phase: 'study',
      unitNumber: curBucket.unitNumber,
      unitLabel: `Unit ${curBucket.romanNumeral}`,
      taskTitle
    };
  });

  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const hrsPerTopic = totalRemainingTopics > 0 ? Math.round((totalHours / totalRemainingTopics) * 10) / 10 : 0;

  return {
    todayKey,
    today: { ...todayInfo, timetable: todayTable },
    examStatus,
    examDate,
    daysLeft,
    settings,
    summary: {
      workingDays,
      halfDays,
      leaveDays,
      holidayDays,
      weekOffDays,
      offTotalDays: leaveDays + holidayDays + weekOffDays,
      driveCoveredDays,
      assumedDays,
      totalMinutes,
      totalHours,
      totalRemainingTopics,
      hrsPerTopic,
      revisionDaysCount,
      workDayHours: Math.round((workTable.totalMinutes / 60) * 10) / 10,
      offDayHours: Math.round((offTable.totalMinutes / 60) * 10) / 10
    },
    unitAllocations: unitBuckets.map((u) => ({
      ...u,
      allocatedHours: Math.round((u.allocatedMinutes / 60) * 10) / 10
    })),
    schedule
  };
}
