import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderSearch,
  RefreshCw,
  Settings2,
  Sun,
  Coffee,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  ListChecks,
  BookOpen,
  Bell,
  ArrowRight,
  Circle,
  CalendarClock,
  Trash2,
  Play
} from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { getAccessToken } from '../utils/googleAuth';
import { useToast } from '../context/ToastContext';
import { getLocalDateKey } from '../utils/studyGoals';
import { startCountdownSession } from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';
import {
  loadOfficeAttendance,
  saveOfficeAttendance,
  updateAttendanceSettings,
  toggleAttendanceDayOverride,
  findNonInterviewFolder,
  listFolderAttendanceFiles,
  pickBestAttendanceFile,
  fetchAndParseDriveAttendance,
  buildOfficeStudyPlan,
  resolveDayStatus,
  formatDurationHrs,
  formatMinutes12h,
  parseTimeToMinutes,
  applyTnCourtCalendar2027,
  toggleTimetableSlotDone,
  rescheduleSlotsToDate,
  getTomorrowDateKey,
  autoCarryOverMissedSlots,
  toggleRescheduledSlotDone,
  dismissRescheduledSlot
} from '../utils/officeAttendance';
import { getPyqBatchProgress } from '../utils/studyNotifications';
import StudyNotificationCenter from './StudyNotificationCenter';
import {
  TN_COURT_CALENDAR_META,
  TN_COURT_HOLIDAYS_2027,
  TN_COURT_WORKING_SATURDAYS_2027,
  TN_COURT_LONG_WEEKENDS_2027
} from '../data/tnCourtCalendar2027';

const STATUS_CYCLE = ['working', 'leave', 'holiday', 'weekoff', 'halfday', null];

const STATUS_META = {
  working: { short: 'W', label: 'Working', cls: 'is-work' },
  leave: { short: 'L', label: 'Leave', cls: 'is-leave' },
  holiday: { short: 'H', label: 'Holiday', cls: 'is-holiday' },
  weekoff: { short: 'WO', label: 'Week Off', cls: 'is-weekoff' },
  halfday: { short: 'HD', label: 'Half Day', cls: 'is-half' }
};

export default function OfficeAttendanceStudyCard({ units = [], examDate = '', onExamDateChange }) {
  const workspace = useGoogleWorkspace();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();
  const validViews = ['today', 'reminders', 'schedule', 'calendar', 'holidays', 'units'];
  const rawAttView = searchParams.get('attView');
  const [attendance, setAttendance] = useState(() => loadOfficeAttendance());
  const [view, setView] = useState(() => (validViews.includes(rawAttView) ? rawAttView : 'today'));
  const [showSettings, setShowSettings] = useState(false);
  const [manualFolderInput, setManualFolderInput] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [syncErr, setSyncErr] = useState('');
  const [showAllDays, setShowAllDays] = useState(false);

  const [calCursor, setCalCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month0: d.getMonth() };
  });

  useEffect(() => {
    const v = searchParams.get('attView');
    if (v && validViews.includes(v)) {
      setView(v);
    }
  }, [searchParams]);

  const selectView = (nextView) => {
    setView(nextView);
    const next = new URLSearchParams(searchParams);
    if (nextView === 'today') next.delete('attView');
    else next.set('attView', nextView);
    setSearchParams(next, { replace: true });
  };

  // Auto-carry unfinished study slots from yesterday + reload on account/notification updates
  const [notifTick, setNotifTick] = useState(0);
  useEffect(() => {
    const carried = autoCarryOverMissedSlots(units);
    setAttendance(carried);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const reload = () => setAttendance(loadOfficeAttendance());
    const reloadNotif = () => setNotifTick((n) => n + 1);
    window.addEventListener('ae-eee-account-switched', reload);
    window.addEventListener('ae-eee-syllabus-changed', reload);
    window.addEventListener('ae-eee-notif-updated', reloadNotif);
    return () => {
      window.removeEventListener('ae-eee-account-switched', reload);
      window.removeEventListener('ae-eee-syllabus-changed', reload);
      window.removeEventListener('ae-eee-notif-updated', reloadNotif);
    };
  }, []);

  const plan = useMemo(
    () => buildOfficeStudyPlan({ attendance, units, examDate }),
    [attendance, units, examDate]
  );

  const parsedCount = Object.keys(attendance.days || {}).length;
  const overrideCount = Object.keys(attendance.overrides || {}).length;

  const handleSyncDrive = async ({ folderOverride = '', fileOverride = null } = {}) => {
    let token = workspace.accessToken;
    if (!workspace.isSignedIn) {
      setSyncErr('Please sign in with Google to read your "Non interview" Drive folder.');
      return;
    }
    if (!token) {
      const ok = await workspace.refreshDriveAuth();
      if (!ok) return;
      token = getAccessToken();
      if (!token) {
        setSyncMsg('Drive access refreshed — tap Sync again to load your attendance file.');
        return;
      }
    }

    setSyncing(true);
    setSyncErr('');
    setSyncMsg('Searching Google Drive for "Non interview" folder...');

    try {
      const folder = fileOverride
        ? { id: attendance.sourceFolderId, name: attendance.sourceFolderName }
        : await findNonInterviewFolder(token, workspace.store?.catalog, folderOverride || manualFolderInput);

      if (!folder?.id) {
        setShowFolderInput(true);
        setSyncMsg('');
        setSyncErr('Could not find a folder named "Non interview" in Drive. Paste its Google Drive folder link below.');
        return;
      }

      setSyncMsg(`Scanning "${folder.name}" for attendance files...`);
      const files = fileOverride
        ? attendance.availableFiles
        : await listFolderAttendanceFiles(token, folder.id);

      if (!files.length) {
        setSyncMsg('');
        setSyncErr(`Folder "${folder.name}" is empty. Upload your attendance Sheet, Excel, CSV, Doc, or PDF inside it.`);
        const saved = saveOfficeAttendance({
          ...attendance,
          sourceFolderId: folder.id,
          sourceFolderName: folder.name,
          availableFiles: [],
          lastSyncedAt: new Date().toISOString()
        });
        setAttendance(saved);
        return;
      }

      const targetFile = fileOverride || pickBestAttendanceFile(files);
      setSyncMsg(`Reading "${targetFile.name}"...`);
      const parsedDays = await fetchAndParseDriveAttendance(token, targetFile);
      const count = Object.keys(parsedDays).length;

      const saved = saveOfficeAttendance({
        ...attendance,
        sourceFolderId: folder.id,
        sourceFolderName: folder.name,
        sourceFileId: targetFile.id,
        sourceFileName: targetFile.name,
        sourceFileMime: targetFile.mimeType,
        sourceFileUrl: targetFile.webViewLink || `https://drive.google.com/file/d/${targetFile.id}/view`,
        lastSyncedAt: new Date().toISOString(),
        days: parsedDays,
        availableFiles: files.slice(0, 30)
      });
      setAttendance(saved);
      setShowFolderInput(false);

      if (count === 0) {
        setSyncMsg('');
        setSyncErr(
          `Loaded "${targetFile.name}", but no dated working/leave rows were detected. Try another file in the dropdown or click dates in Attendance Calendar to mark days.`
        );
      } else {
        setSyncMsg(`Synced ${count} dated attendance entries from "${targetFile.name}".`);
        showToast?.(`Synced ${count} attendance days from Drive`, 'success');
      }
    } catch (err) {
      if (err?.status === 401) {
        workspace.handleApiError?.(err, 'scan');
        setSyncErr('Google Drive session expired. Tap "Refresh Drive Access" and sync again.');
      } else {
        setSyncErr(err?.message || 'Failed to read attendance from Google Drive.');
      }
      setSyncMsg('');
    } finally {
      setSyncing(false);
    }
  };

  const handleSettingChange = (key, value) => {
    const next = updateAttendanceSettings({ [key]: value });
    setAttendance(next);
  };

  const handleCycleDay = (dateKey) => {
    const currentOv = attendance.overrides?.[dateKey] || null;
    const baseInfo = resolveDayStatus(dateKey, attendance);
    let nextVal;
    if (!currentOv) {
      const idx = STATUS_CYCLE.indexOf(baseInfo.status);
      nextVal = STATUS_CYCLE[(idx + 1) % (STATUS_CYCLE.length - 1)]; // cycle to next real status
    } else {
      const idx = STATUS_CYCLE.indexOf(currentOv);
      nextVal = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length]; // includes null to clear override
    }
    const next = toggleAttendanceDayOverride(dateKey, nextVal);
    setAttendance(next);
  };

  const calendarCells = useMemo(() => {
    const first = new Date(calCursor.year, calCursor.month0, 1);
    const startWeekday = first.getDay(); // 0=Sun
    const daysInMonth = new Date(calCursor.year, calCursor.month0 + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(calCursor.year, calCursor.month0, d);
      const key = getLocalDateKey(dt);
      cells.push({
        day: d,
        dateKey: key,
        isToday: key === plan.todayKey,
        isExam: Boolean(examDate && key === examDate),
        info: resolveDayStatus(key, attendance)
      });
    }
    return cells;
  }, [calCursor, attendance, plan.todayKey, examDate]);

  const monthTitle = new Date(calCursor.year, calCursor.month0, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  const todayMeta = STATUS_META[plan.today.status] || STATUS_META.working;
  const visibleSchedule = showAllDays ? plan.schedule : plan.schedule.slice(0, 14);

  return (
    <section id="office-planner" className="att-card" aria-label="Office Attendance and Exam-Date Study Plan">
      <div className="att-head">
        <div className="att-head-left">
          <div className="att-eyebrow">
            <Briefcase size={13} />
            <span>OFFICE ATTENDANCE · NON INTERVIEW DRIVE FOLDER</span>
          </div>
          <h3>
            Work-Hour Study Planner ({formatMinutes12h(parseTimeToMinutes(plan.settings.workStart, 600))} – {formatMinutes12h(parseTimeToMinutes(plan.settings.workEnd, 1065))})
          </h3>
          <p className="muted-text small">
            Today ({plan.todayKey}):{' '}
            <span className={`att-status-pill ${todayMeta.cls}`}>
              {plan.today.label}
            </span>{' '}
            · Study budget: <strong>{formatDurationHrs(plan.today.timetable.totalMinutes)}</strong> today
            {plan.examStatus === 'upcoming'
              ? ` · Tailored to ${plan.daysLeft} day${plan.daysLeft === 1 ? '' : 's'} left till exam`
              : ' · Set your Exam Date to build a full day-by-day schedule'}
          </p>
        </div>

        <div className="att-head-actions">
          {!workspace.isSignedIn ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => workspace.signIn()}
              disabled={workspace.isLoggingIn}
            >
              <FolderSearch size={15} />
              {workspace.isLoggingIn ? 'Connecting…' : 'Sign in to Sync Drive'}
            </button>
          ) : workspace.needsDriveRefresh ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => workspace.refreshDriveAuth()}
              disabled={workspace.isLoggingIn}
            >
              <RefreshCw size={14} />
              Refresh Drive Access
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleSyncDrive()}
              disabled={syncing}
            >
              <RefreshCw size={14} className={syncing ? 'att-spin' : ''} />
              {syncing ? 'Syncing…' : parsedCount > 0 ? 'Re-sync Attendance' : 'Sync Non interview'}
            </button>
          )}

          <button
            type="button"
            className={`btn btn-secondary btn-sm ${showSettings ? 'active' : ''}`}
            onClick={() => setShowSettings((s) => !s)}
            aria-label="Shift and study settings"
          >
            <Settings2 size={14} />
            Shift &amp; Pace
          </button>
        </div>
      </div>

      {/* Real Drive Source Status Bar */}
      <div className="att-source-bar">
        {attendance.sourceFileName ? (
          <div className="att-source-info">
            <CheckCircle2 size={14} className="text-success" />
            <span>
              <strong>{attendance.sourceFolderName || 'Non interview'}</strong> /{' '}
              <a href={attendance.sourceFileUrl} target="_blank" rel="noreferrer" className="att-file-link">
                {attendance.sourceFileName} <ExternalLink size={12} />
              </a>{' '}
              · {parsedCount} day{parsedCount === 1 ? '' : 's'} read
              {overrideCount > 0 ? ` · ${overrideCount} manual edit${overrideCount === 1 ? '' : 's'}` : ''}
              {attendance.lastSyncedAt
                ? ` · Synced ${new Date(attendance.lastSyncedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </span>
          </div>
        ) : (
          <div className="att-source-info">
            <AlertCircle size={14} />
            <span>
              {workspace.isSignedIn
                ? 'No attendance file synced yet — click "Sync Non interview" to import your working & leave days from Drive.'
                : 'Sign in with Google to read your attendance file from the "Non interview" Drive folder. (Assumes Sunday off & Mon–Sat 10:00 AM–5:45 PM until synced.)'}
            </span>
          </div>
        )}

        <div className="att-source-controls">
          {attendance.availableFiles?.length > 1 && workspace.isAuthenticated && (
            <select
              className="att-select"
              value={attendance.sourceFileId || ''}
              onChange={(e) => {
                const picked = attendance.availableFiles.find((f) => f.id === e.target.value);
                if (picked) handleSyncDrive({ fileOverride: picked });
              }}
              aria-label="Choose attendance file from Non interview folder"
            >
              {attendance.availableFiles.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}
          {attendance.sourceFileId !== TN_COURT_CALENDAR_META.sourceFileId && (
            <button
              type="button"
              className="att-link-btn"
              onClick={() => {
                const next = applyTnCourtCalendar2027(false);
                setAttendance(next);
                setSyncMsg('Loaded 2027 Court Holiday & Working Saturday Calendar (251 working · 29 holidays · 114 off days).');
                showToast?.('Applied 2027 Court Calendar', 'success');
              }}
            >
              Load 2027 Court PDF
            </button>
          )}
          {workspace.isAuthenticated && (
            <button
              type="button"
              className="att-link-btn"
              onClick={() => setShowFolderInput((v) => !v)}
            >
              {showFolderInput ? 'Hide folder URL' : 'Paste folder URL'}
            </button>
          )}
        </div>
      </div>

      {showFolderInput && workspace.isAuthenticated && (
        <div className="att-folder-form">
          <input
            type="text"
            className="att-input"
            placeholder="Paste Google Drive URL or ID for your 'Non interview' folder..."
            value={manualFolderInput}
            onChange={(e) => setManualFolderInput(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={syncing || !manualFolderInput.trim()}
            onClick={() => handleSyncDrive({ folderOverride: manualFolderInput.trim() })}
          >
            Load Folder
          </button>
        </div>
      )}

      {syncMsg && <div className="att-notice is-ok">{syncMsg}</div>}
      {syncErr && <div className="att-notice is-err">{syncErr}</div>}

      {/* Editable Shift & Study Pace Settings */}
      {showSettings && (
        <div className="att-settings-panel">
          <label className="att-field">
            <span>Office Start</span>
            <input
              type="time"
              className="att-input"
              value={plan.settings.workStart}
              onChange={(e) => handleSettingChange('workStart', e.target.value)}
            />
          </label>
          <label className="att-field">
            <span>Office End</span>
            <input
              type="time"
              className="att-input"
              value={plan.settings.workEnd}
              onChange={(e) => handleSettingChange('workEnd', e.target.value)}
            />
          </label>
          <label className="att-field">
            <span>Commute (1-way mins)</span>
            <input
              type="number"
              min={0}
              max={120}
              className="att-input"
              value={plan.settings.commuteMin}
              onChange={(e) => handleSettingChange('commuteMin', Number(e.target.value || 0))}
            />
          </label>
          <label className="att-field">
            <span>Wake Time</span>
            <input
              type="time"
              className="att-input"
              value={plan.settings.wakeTime}
              onChange={(e) => handleSettingChange('wakeTime', e.target.value)}
            />
          </label>
          <label className="att-field">
            <span>Sleep Time</span>
            <input
              type="time"
              className="att-input"
              value={plan.settings.sleepTime}
              onChange={(e) => handleSettingChange('sleepTime', e.target.value)}
            />
          </label>
          <label className="att-field">
            <span>Study Pace</span>
            <select
              className="att-select"
              value={plan.settings.intensity}
              onChange={(e) => handleSettingChange('intensity', e.target.value)}
            >
              <option value="light">Light (~2.5–3h work / 6h off)</option>
              <option value="balanced">Balanced (~4.5–4.75h work / 8h off)</option>
              <option value="intensive">Intensive (~5.5h+ work / 9.5h off)</option>
            </select>
          </label>
          <label className="att-field">
            <span>Unlisted Weekends</span>
            <select
              className="att-select"
              value={plan.settings.defaultWeekendOff}
              onChange={(e) => handleSettingChange('defaultWeekendOff', e.target.value)}
            >
              <option value="sunday">Sunday Off (Assumed)</option>
              <option value="sat_sun">Sat &amp; Sun Off (Assumed)</option>
              <option value="none">No Auto Off Day</option>
            </select>
          </label>
          {onExamDateChange && (
            <label className="att-field">
              <span>Target Exam Date</span>
              <input
                type="date"
                className="att-input"
                value={examDate || ''}
                onChange={(e) => onExamDateChange({ target: { value: e.target.value } })}
              />
            </label>
          )}
          <label className="att-checkbox-field">
            <input
              type="checkbox"
              checked={plan.settings.lunchRevision !== false}
              onChange={(e) => handleSettingChange('lunchRevision', e.target.checked)}
            />
            <span>Include 30m lunch micro-revision on office days</span>
          </label>
        </div>
      )}

      {/* Exam-Date Summary KPI Strip */}
      <div className="att-kpi-strip">
        <div className="att-kpi">
          <span className="att-kpi-label">
            {plan.examStatus === 'upcoming' ? `Working Days (${plan.daysLeft}d window)` : 'Working Days (Next 14d)'}
          </span>
          <strong>{plan.summary.workingDays}{plan.summary.halfDays > 0 ? ` + ${plan.summary.halfDays} HD` : ''}</strong>
          <span className="att-kpi-sub">{plan.summary.workDayHours}h study / office day</span>
        </div>

        <div className="att-kpi">
          <span className="att-kpi-label">Leave / Holiday / Week Off</span>
          <strong>{plan.summary.offTotalDays}</strong>
          <span className="att-kpi-sub">
            {plan.summary.leaveDays}L · {plan.summary.holidayDays}H · {plan.summary.weekOffDays}WO ({plan.summary.offDayHours}h/day)
          </span>
        </div>

        <div className="att-kpi">
          <span className="att-kpi-label">Total Study Hours Available</span>
          <strong>{plan.summary.totalHours} hrs</strong>
          <span className="att-kpi-sub">
            {plan.summary.driveCoveredDays > 0
              ? `${plan.summary.driveCoveredDays} synced · ${plan.summary.assumedDays} assumed`
              : 'Based on default Mon–Sat shift'}
          </span>
        </div>

        <div className="att-kpi">
          <span className="att-kpi-label">Syllabus Pace Needed</span>
          <strong>
            {plan.summary.totalRemainingTopics > 0 ? `${plan.summary.hrsPerTopic} h/topic` : 'Revision Mode'}
          </strong>
          <span className="att-kpi-sub">
            {plan.summary.totalRemainingTopics} topics left
            {plan.summary.revisionDaysCount > 0 ? ` · ${plan.summary.revisionDaysCount}d final rev` : ''}
          </span>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="att-tabs" role="tablist">
        <button
          type="button"
          className={`att-tab ${view === 'today' ? 'active' : ''}`}
          onClick={() => selectView('today')}
        >
          <Clock size={14} /> Today&apos;s Timetable
        </button>
        <button
          type="button"
          className={`att-tab ${view === 'reminders' ? 'active' : ''}`}
          onClick={() => selectView('reminders')}
        >
          <Bell size={14} /> Reminders &amp; 25 PYQs
        </button>
        <button
          type="button"
          className={`att-tab ${view === 'schedule' ? 'active' : ''}`}
          onClick={() => selectView('schedule')}
        >
          <ListChecks size={14} /> Exam-Date Plan ({plan.schedule.length}d)
        </button>
        <button
          type="button"
          className={`att-tab ${view === 'calendar' ? 'active' : ''}`}
          onClick={() => selectView('calendar')}
        >
          <CalendarDays size={14} /> Attendance Calendar
        </button>
        <button
          type="button"
          className={`att-tab ${view === 'holidays' ? 'active' : ''}`}
          onClick={() => selectView('holidays')}
        >
          <Sun size={14} /> 2027 Holidays ({TN_COURT_HOLIDAYS_2027.length})
        </button>
        <button
          type="button"
          className={`att-tab ${view === 'units' ? 'active' : ''}`}
          onClick={() => selectView('units')}
        >
          <BarChart3 size={14} /> Unit Hour Split
        </button>
      </div>

      {/* VIEW 1: Today's Clickable, Checkable Shift-Aware Timetable */}
      {view === 'today' && (() => {
        const todayDoneMap = attendance.slotProgressByDate?.[plan.todayKey] || {};
        const studySlots = plan.today.timetable.slots.filter((s) => s.kind !== 'office');
        const completedToday = studySlots.filter((s) => todayDoneMap[s.id]).length;
        const unfinishedCount = Math.max(0, studySlots.length - completedToday);
        const pyqProg = getPyqBatchProgress(plan.todayKey);
        const carriedToday = (attendance.rescheduledQueue || []).filter(
          (item) => item.targetDate <= plan.todayKey && !item.done
        );
        const tomorrowKey = getTomorrowDateKey(plan.todayKey);
        const scheduledTomorrowCount = (attendance.rescheduledQueue || []).filter(
          (item) => item.targetDate === tomorrowKey && !item.done
        ).length;

        return (
          <div className="att-timetable" data-notif-tick={notifTick}>
            {/* Quick Progress & Daily 25-PYQ Strip */}
            <div className="att-tt-meta-bar">
              <span>
                <strong>{completedToday}/{studySlots.length}</strong> blocks done today ·{' '}
                <button type="button" className="att-link-btn" onClick={() => setView('reminders')}>
                  {pyqProg.pyqsDone}/25 PYQs ({pyqProg.doneCount}/5 batches)
                </button>
              </span>
              {unfinishedCount > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const { attendance: nextAtt, added } = rescheduleSlotsToDate(
                      plan.todayKey,
                      tomorrowKey,
                      plan.today.timetable.slots
                    );
                    setAttendance(nextAtt);
                    showToast?.(
                      added > 0
                        ? `Rescheduled ${added} unfinished block(s) to tomorrow (${tomorrowKey}).`
                        : 'All unfinished blocks are already scheduled for tomorrow.',
                      'info'
                    );
                  }}
                >
                  <CalendarClock size={13} /> Move Unfinished → Tomorrow
                </button>
              )}
            </div>

            {scheduledTomorrowCount > 0 && (
              <div className="att-notice">
                <CalendarClock size={13} /> <strong>{scheduledTomorrowCount}</strong> unfinished block{scheduledTomorrowCount === 1 ? '' : 's'} queued for tomorrow ({tomorrowKey}).
              </div>
            )}

            {/* Carried-Over Missed Slots from Previous Day */}
            {carriedToday.length > 0 && (
              <div className="att-carry-wrap">
                <div className="att-carry-head">
                  <CalendarClock size={14} />
                  <span>Rescheduled from Previous Day — Finish These Today ({carriedToday.length})</span>
                </div>
                {carriedToday.map((item) => (
                  <div key={item.id} className="att-slot is-carry">
                    <button
                      type="button"
                      className="snc-check-btn"
                      onClick={() => setAttendance(toggleRescheduledSlotDone(item.id))}
                      aria-label={`Mark ${item.title} done`}
                    >
                      <Circle size={20} />
                    </button>
                    <Link to={item.route || '/'} className="att-slot-body att-slot-link">
                      <strong>{item.title}</strong>
                      <span>Missed on {item.fromDate} · {item.detail}</span>
                    </Link>
                    <div className="att-slot-actions">
                      <button
                        type="button"
                        className="att-start-pill"
                        onClick={() => {
                          recordStudyHeartbeat();
                          startCountdownSession({
                            id: `carry_${item.id}`,
                            title: item.title,
                            subtitle: `Catch-up block missed on ${item.fromDate}`,
                            targetMinutes: Math.max(15, Number(item.minutes || 30)),
                            route: item.route || '/'
                          });
                          navigate(item.route || '/');
                        }}
                      >
                        <Play size={11} /> Start
                      </button>
                      <button
                        type="button"
                        className="att-icon-btn"
                        aria-label="Dismiss carried over slot"
                        onClick={() => setAttendance(dismissRescheduledSlot(item.id))}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Today's Main Timetable Slots (Clickable + Checkable!) */}
            {plan.today.timetable.slots.map((slot) => {
              const isOffice = slot.kind === 'office';
              const isDone = !isOffice && Boolean(todayDoneMap[slot.id]);
              return (
                <div key={slot.id} className={`att-slot is-${slot.kind} ${isDone ? 'is-done' : ''}`}>
                  <div className="att-slot-time">
                    {!isOffice ? (
                      <button
                        type="button"
                        className="snc-check-btn"
                        onClick={() => setAttendance(toggleTimetableSlotDone(plan.todayKey, slot.id))}
                        aria-label={isDone ? `Mark ${slot.title} incomplete` : `Mark ${slot.title} complete`}
                      >
                        {isDone ? <CheckCircle2 size={19} className="text-success" /> : <Circle size={19} />}
                      </button>
                    ) : (
                      <Briefcase size={15} />
                    )}
                    <span>{slot.time}</span>
                  </div>

                  {isOffice || !slot.route ? (
                    <div className="att-slot-body">
                      <strong>{slot.title}</strong>
                      <span>{slot.detail}</span>
                    </div>
                  ) : (
                    <Link to={slot.route} className="att-slot-body att-slot-link">
                      <strong>{slot.title}</strong>
                      <span>{slot.detail}</span>
                    </Link>
                  )}

                  <div className="att-slot-actions">
                    <span className="att-slot-dur">
                      {slot.minutes > 0 ? formatDurationHrs(slot.minutes) : 'Office'}
                    </span>
                    {!isOffice && slot.route && (
                      <button
                        type="button"
                        className="att-start-pill"
                        onClick={() => {
                          recordStudyHeartbeat();
                          startCountdownSession({
                            id: `tt_${plan.todayKey}_${slot.id}`,
                            title: slot.title,
                            subtitle: slot.detail,
                            targetMinutes: Math.max(15, Number(slot.minutes || 30)),
                            route: slot.route
                          });
                          navigate(slot.route);
                        }}
                      >
                        <Play size={11} /> Start
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* VIEW: Local Notifications, 5× Daily Quizzes & 25 PYQs (5×5 Batches) */}
      {view === 'reminders' && (() => {
        const todayDoneMap = attendance.slotProgressByDate?.[plan.todayKey] || {};
        const studySlots = plan.today.timetable.slots.filter((s) => s.kind !== 'office');
        const completedToday = studySlots.filter((s) => todayDoneMap[s.id]).length;
        const unfinishedSlotsToday = Math.max(0, studySlots.length - completedToday);
        const pyqProg = getPyqBatchProgress(plan.todayKey);
        return (
          <StudyNotificationCenter
            progressText={`Today: ${completedToday}/${studySlots.length} blocks · ${pyqProg.pyqsDone}/25 PYQs`}
            examDaysLeft={plan.examStatus === 'upcoming' ? plan.daysLeft : null}
            unfinishedSlotsToday={unfinishedSlotsToday}
          />
        );
      })()}

      {/* VIEW 2: Day-by-Day Exam-Date Study Schedule */}
      {view === 'schedule' && (
        <div className="att-schedule-wrap">
          {plan.examStatus === 'unset' && (
            <div className="att-notice">
              Previewing next 14 days — set your <strong>Exam Date</strong> above (or in Shift &amp; Pace) to stretch the full unit-by-unit plan right up to exam day.
            </div>
          )}
          <div className="att-schedule-list">
            {visibleSchedule.map((day) => {
              const sm = STATUS_META[day.status] || STATUS_META.working;
              return (
                <div key={day.dateKey} className={`att-sched-row ${day.dateKey === plan.todayKey ? 'is-today' : ''}`}>
                  <div className="att-sched-date">
                    <strong>{day.dayLabel}</strong>
                    <span>{day.weekday}</span>
                  </div>
                  <div className="att-sched-status">
                    <span className={`att-status-pill ${sm.cls}`}>{day.label}</span>
                  </div>
                  <div className="att-sched-task">
                    {day.unitNumber ? (
                      <Link to={`/unit/${day.unitNumber}`} className="att-unit-link">
                        {day.taskTitle}
                      </Link>
                    ) : (
                      <span>{day.taskTitle}</span>
                    )}
                    <span className="att-source-tag">{day.source === 'drive' ? 'Drive' : day.source === 'override' ? 'Manual' : 'Assumed'}</span>
                  </div>
                  <div className="att-sched-hrs">{formatDurationHrs(day.studyMinutes)}</div>
                </div>
              );
            })}
          </div>
          {plan.schedule.length > 14 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm att-more-btn"
              onClick={() => setShowAllDays((v) => !v)}
            >
              {showAllDays ? 'Show Next 14 Days Only' : `Show All ${plan.schedule.length} Days Until Exam`}
            </button>
          )}
        </div>
      )}

      {/* VIEW 3: Monthly Attendance Calendar (Click any day to override) */}
      {view === 'calendar' && (
        <div className="att-cal-wrap">
          <div className="att-cal-head">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setCalCursor((c) => {
                  const d = new Date(c.year, c.month0 - 1, 1);
                  return { year: d.getFullYear(), month0: d.getMonth() };
                })
              }
            >
              <ChevronLeft size={15} />
            </button>
            <strong>{monthTitle}</strong>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setCalCursor((c) => {
                  const d = new Date(c.year, c.month0 + 1, 1);
                  return { year: d.getFullYear(), month0: d.getMonth() };
                })
              }
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="att-month-pills" role="group" aria-label="Jump to 2027 month">
            <button
              type="button"
              className="att-mpill"
              onClick={() => {
                const now = new Date();
                setCalCursor({ year: now.getFullYear(), month0: now.getMonth() });
              }}
            >
              Today
            </button>
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, idx) => (
              <button
                key={m}
                type="button"
                className={`att-mpill ${calCursor.year === 2027 && calCursor.month0 === idx ? 'active' : ''}`}
                onClick={() => setCalCursor({ year: 2027, month0: idx })}
              >
                {m} 27
              </button>
            ))}
          </div>

          <div className="att-cal-legend">
            <span className="att-status-pill is-work">W = Working</span>
            <span className="att-status-pill is-leave">L = Leave</span>
            <span className="att-status-pill is-holiday">H = Holiday</span>
            <span className="att-status-pill is-weekoff">WO = Week Off</span>
            <span className="att-status-pill is-half">HD = Half Day</span>
            <span className="muted-text small">Tap any date to change status</span>
          </div>

          <div className="att-cal-grid">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => (
              <div key={wd} className="att-cal-wd">{wd}</div>
            ))}
            {calendarCells.map((cell, i) => {
              if (!cell) return <div key={`empty-${i}`} className="att-cal-empty" />;
              const sm = STATUS_META[cell.info.status] || STATUS_META.working;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  className={`att-cal-cell ${sm.cls} ${cell.isToday ? 'is-today' : ''} ${cell.isExam ? 'is-exam' : ''} ${cell.info.source === 'assumed' ? 'is-assumed' : ''}`}
                  onClick={() => handleCycleDay(cell.dateKey)}
                  title={`${cell.dateKey}: ${cell.info.label} (${cell.info.source}) — click to change`}
                >
                  <span className="att-cal-num">{cell.day}</span>
                  <span className="att-cal-code">{cell.isExam ? 'EXAM' : sm.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW: 2027 Court Holidays, Long Study Weekends & Working Saturdays */}
      {view === 'holidays' && (
        <div className="att-hol-wrap">
          <div className="att-hol-summary">
            <span><strong>{TN_COURT_CALENDAR_META.workingDays}</strong> Working Days</span>
            <span><strong>{TN_COURT_CALENDAR_META.workingSaturdaysCount}</strong> Working Saturdays (W)</span>
            <span><strong>{TN_COURT_CALENDAR_META.holidaysCount}</strong> Holidays ({TN_COURT_CALENDAR_META.courtHolidaysCount} Court)</span>
            <span><strong>{TN_COURT_CALENDAR_META.weekOffDays}</strong> Sat/Sun Off</span>
            <span><strong>{TN_COURT_CALENDAR_META.totalOffDays}</strong> Total Full Study Days</span>
          </div>

          <div>
            <h4 className="att-subhead">Long Study Weekends (3–5 Consecutive Off Days)</h4>
            <div className="att-lw-grid">
              {TN_COURT_LONG_WEEKENDS_2027.map((lw) => {
                const isBeforeExam = Boolean(examDate && lw.start < examDate && lw.end >= plan.todayKey);
                const hrs = Math.round(lw.days * plan.summary.offDayHours * 10) / 10;
                const [yr, mo] = lw.start.split('-').map(Number);
                return (
                  <button
                    key={lw.start}
                    type="button"
                    className={`att-lw-card ${lw.days >= 4 ? 'is-mega' : ''} ${isBeforeExam ? 'is-exam-window' : ''}`}
                    onClick={() => {
                      setCalCursor({ year: yr, month0: mo - 1 });
                      setView('calendar');
                    }}
                  >
                    <div className="att-lw-top">
                      <strong>{lw.days}-Day Block</strong>
                      <span>{hrs} hrs study</span>
                    </div>
                    <div className="att-lw-title">{lw.title}</div>
                    <div className="att-lw-dates">{lw.start.slice(5)} to {lw.end.slice(5)} · 2027</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="att-subhead">All 29 Holidays (2027 Register)</h4>
            <div className="att-hol-list">
              {TN_COURT_HOLIDAYS_2027.map((h) => {
                const beforeExam = Boolean(examDate && h.date >= plan.todayKey && h.date < examDate);
                return (
                  <div key={h.date} className={`att-hol-row ${beforeExam ? 'is-before-exam' : ''}`}>
                    <span className="att-hol-date">{h.date} ({h.weekday})</span>
                    <span className="att-hol-name">{h.label}</span>
                    <span className={`att-status-pill ${h.kind === 'court' ? 'is-holiday' : 'is-leave'}`}>
                      {h.kind === 'court' ? 'Court Holiday' : 'Public Holiday'}
                    </span>
                    {beforeExam && <span className="att-bonus-tag">Before Exam</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="att-subhead">11 Working Saturdays (W) — Office Open (10:00 AM – 5:45 PM)</h4>
            <div className="att-wsat-grid">
              {TN_COURT_WORKING_SATURDAYS_2027.map((ws) => (
                <button
                  key={ws.date}
                  type="button"
                  className="att-wsat-chip"
                  onClick={() => {
                    const [yr, mo] = ws.date.split('-').map(Number);
                    setCalCursor({ year: yr, month0: mo - 1 });
                    setView('calendar');
                  }}
                >
                  {ws.date} (Sat · W)
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: Weighted Unit Hour Allocation */}
      {view === 'units' && (
        <div className="att-units-wrap">
          {plan.unitAllocations.length === 0 ? (
            <div className="att-notice is-ok">All 10 Code 400 syllabus units are completed! Dedicate all {plan.summary.totalHours} available hours to 200-Q Grand Mocks &amp; YCT revision.</div>
          ) : (
            plan.unitAllocations.map((u) => {
              const maxHrs = Math.max(1, ...plan.unitAllocations.map((x) => x.allocatedHours));
              const wPct = Math.max(6, Math.round((u.allocatedHours / maxHrs) * 100));
              return (
                <Link key={u.unitNumber} to={`/unit/${u.unitNumber}`} className="att-unit-bar-row">
                  <div className="att-unit-bar-name">
                    <strong>U{u.romanNumeral}</strong> · {u.title}
                    <span className="muted-text small"> ({u.remainingTopics} topics · {u.questionWeightage} Qs)</span>
                  </div>
                  <div className="att-unit-bar-track">
                    <div className="att-unit-bar-fill" style={{ width: `${wPct}%` }} />
                  </div>
                  <div className="att-unit-bar-val">{u.allocatedHours} hrs</div>
                </Link>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
