import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Circle,
  ArrowRight,
  Zap,
  AlertTriangle,
  Lightbulb,
  BookOpen,
  BarChart3,
  Target,
  Moon,
  VolumeX
} from 'lucide-react';
import { DAILY_PYQ_BATCHES } from '../data/studyNotificationsData';
import {
  NOTIF_PRESETS,
  loadNotifState,
  updateNotifPrefs,
  applyNotifPreset,
  snoozeNotifications,
  snoozeUntilTomorrow,
  clearNotificationSnooze,
  getNotifControlStatus,
  getNotificationPermission,
  requestNotificationPermission,
  getPyqBatchProgress,
  togglePyqBatchDone,
  getTodayNotificationTimeline,
  buildNotificationPayload,
  buildAvoidancePayload,
  fireLocalNotification
} from '../utils/studyNotifications';
import { getLocalDateKey } from '../utils/studyGoals';
import { useToast } from '../context/ToastContext';

function kindBadge(kind) {
  if (kind === 'pyq') return { label: '5 PYQs', cls: 'is-work' };
  if (kind === 'quiz') return { label: 'Quiz', cls: 'is-leave' };
  if (kind === 'tip') return { label: 'Tip', cls: 'is-holiday' };
  if (kind === 'note') return { label: 'Note', cls: 'is-half' };
  return { label: 'Progress', cls: 'is-weekoff' };
}

export default function StudyNotificationCenter({ progressText = '', examDaysLeft = null, unfinishedSlotsToday = 0 }) {
  const { showToast } = useToast();
  const [state, setState] = useState(() => loadNotifState());
  const [perm, setPerm] = useState(() => getNotificationPermission());

  useEffect(() => {
    const sync = () => {
      setState(loadNotifState());
      setPerm(getNotificationPermission());
    };
    window.addEventListener('ae-eee-notif-updated', sync);
    return () => window.removeEventListener('ae-eee-notif-updated', sync);
  }, []);

  const todayKey = getLocalDateKey();
  const controlStatus = useMemo(() => getNotifControlStatus(state), [state]);
  const pyqProg = useMemo(() => getPyqBatchProgress(todayKey), [todayKey, state]);
  const timeline = useMemo(
    () => getTodayNotificationTimeline(todayKey, { progressText, examDaysLeft }),
    [todayKey, state, progressText, examDaysLeft]
  );
  const isSlotEnabled = (kind) => {
    if (state.enabled === false) return false;
    if (kind === 'quiz') return state.quizzes === true;
    if (kind === 'pyq') return state.pyqBatches !== false;
    if (kind === 'tip') return state.tips === true;
    if (kind === 'note') return state.notes === true;
    if (kind === 'progress') return state.progressChecks !== false;
    return true;
  };
  const activeTimelineCount = timeline.filter((t) => isSlotEnabled(t.kind)).length;

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setPerm(result);
    if (result === 'granted') {
      updateNotifPrefs({ enabled: true });
      showToast?.('Local study notifications enabled!', 'success');
      await fireLocalNotification({
        id: 'welcome_notif',
        kind: 'progress',
        isTest: true,
        title: '🔔 Study Notifications Active',
        body: `Balanced mode is on: max ${state.maxPerDay || 5}/day with ${Math.round((state.minGapMinutes || 120) / 60)}h+ spacing and Quiet Hours.`,
        route: '/monitor?tab=notifications'
      });
    } else if (result === 'denied') {
      showToast?.('Browser blocked notifications — in-app alert banners will still show!', 'info');
    } else if (result === 'unsupported') {
      showToast?.('This browser uses in-app notification banners while the app is open.', 'info');
    }
  };

  const handlePref = (key, value) => {
    setState(updateNotifPrefs({ [key]: value, preset: 'custom' }));
  };

  const handlePreset = (presetKey) => {
    const next = applyNotifPreset(presetKey);
    setState(next);
    showToast?.(`Notification mode: ${NOTIF_PRESETS[presetKey]?.label || presetKey}`, 'success');
  };

  const handleSnooze = (minutes) => {
    if (minutes === 'tomorrow') {
      setState(snoozeUntilTomorrow());
      showToast?.('Notifications muted until tomorrow morning.', 'info');
    } else {
      setState(snoozeNotifications(minutes));
      showToast?.(`Notifications muted for ${minutes >= 60 ? `${minutes / 60}h` : `${minutes}m`}.`, 'info');
    }
  };

  const handleToggleBatch = (batchId) => {
    setState(togglePyqBatchDone(batchId, todayKey));
  };

  const handleTest = async (kind) => {
    let payload;
    if (kind === 'avoidance') {
      payload = buildAvoidancePayload({
        missedSlotsCount: Math.max(1, unfinishedSlotsToday),
        pyqsRemaining: Math.max(0, 25 - pyqProg.pyqsDone),
        daysLeft: examDaysLeft
      });
    } else if (kind === 'pyq') {
      payload = buildNotificationPayload({ id: 'test_pyq', kind: 'pyq', batchId: 'pyq_1', time: '07:15' }, { dateKey: todayKey });
    } else if (kind === 'quiz') {
      payload = buildNotificationPayload({ id: 'test_quiz', kind: 'quiz', slotIdx: 0, time: '07:35' }, { dateKey: todayKey });
    } else if (kind === 'tip') {
      payload = buildNotificationPayload({ id: 'test_tip', kind: 'tip', slotIdx: 0, time: '09:30' }, { dateKey: todayKey });
    } else if (kind === 'note') {
      payload = buildNotificationPayload({ id: 'test_note', kind: 'note', slotIdx: 0, time: '08:15' }, { dateKey: todayKey });
    } else {
      payload = buildNotificationPayload({ id: 'test_prog', kind: 'progress', slotIdx: 0, time: '14:30' }, { dateKey: todayKey, progressText, examDaysLeft });
    }
    await fireLocalNotification({ ...payload, isTest: true, tag: `test-${kind}-${Date.now()}` });
  };

  const pyqPct = Math.round((pyqProg.pyqsDone / 25) * 100);

  return (
    <div className="snc-wrap">
      {/* Permission Banner */}
      <div className={`snc-perm-bar ${perm === 'granted' ? 'is-granted' : perm === 'denied' ? 'is-warn' : ''}`}>
        <div className="snc-perm-left">
          {perm === 'granted' ? <BellRing size={18} /> : perm === 'denied' ? <BellOff size={18} /> : <Bell size={18} />}
          <div>
            <strong>
              {state.enabled === false
                ? 'Notifications Paused (Silent Mode)'
                : controlStatus.snoozed
                  ? 'Notifications Snoozed Temporarily'
                  : perm === 'granted'
                    ? `Smart Limits Active (${controlStatus.sentToday}/${controlStatus.maxPerDay} sent today)`
                    : perm === 'denied'
                      ? 'OS Popups Blocked — In-App Calm Alerts Active'
                      : 'Turn On Controlled Study Reminders'}
            </strong>
            <span>
              {controlStatus.reason
                ? `${controlStatus.reason} · Max ${controlStatus.maxPerDay}/day · Min ${controlStatus.minGapMinutes}m gap · Quiet ${state.quietStart || '22:00'}–${state.quietEnd || '07:00'}.`
                : `Max ${controlStatus.maxPerDay}/day · At least ${controlStatus.minGapMinutes}m apart · Quiet ${state.quietStart || '22:00'}–${state.quietEnd || '07:00'}.`}
            </span>
          </div>
        </div>
        <div className="snc-perm-actions">
          {perm !== 'granted' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleEnableNotifications}>
              <Bell size={14} /> Enable Alerts
            </button>
          )}
          <label className="snc-master-toggle">
            <input
              type="checkbox"
              checked={state.enabled !== false}
              onChange={(e) => handlePref('enabled', e.target.checked)}
            />
            <span>{state.enabled !== false ? 'On' : 'Paused'}</span>
          </label>
        </div>
      </div>

      {/* Daily 25 PYQs split into 5 × 5-PYQ Batches */}
      <div className="snc-section">
        <div className="snc-section-head">
          <div>
            <h4><Target size={15} /> Daily 25 PYQs — Split into 5 × 5-PYQ Batches</h4>
            <p className="muted-text small">
              <strong>{pyqProg.pyqsDone} / 25</strong> PYQs completed today ({pyqProg.doneCount}/5 batches done)
            </p>
          </div>
          <span className={`att-status-pill ${pyqProg.doneCount === 5 ? 'is-leave' : 'is-work'}`}>
            {pyqPct}% Done
          </span>
        </div>

        <div className="progress-bar-sm">
          <div className="progress-bar-fill" style={{ width: `${pyqPct}%` }} />
        </div>

        <div className="snc-batch-grid">
          {DAILY_PYQ_BATCHES.map((b) => {
            const done = Boolean(pyqProg.doneMap[b.id]);
            return (
              <div key={b.id} className={`snc-batch-card ${done ? 'is-done' : ''}`}>
                <button
                  type="button"
                  className="snc-check-btn"
                  onClick={() => handleToggleBatch(b.id)}
                  aria-label={done ? `Mark ${b.shortTitle} incomplete` : `Mark ${b.shortTitle} completed`}
                >
                  {done ? <CheckCircle2 size={20} className="text-success" /> : <Circle size={20} />}
                </button>
                <div className="snc-batch-body">
                  <strong>{b.shortTitle}</strong>
                  <span>{b.timeLabel} · {b.windowLabel}</span>
                </div>
                <Link to={b.route} className="snc-go-link">
                  Solve <ArrowRight size={12} />
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quiet Presets & Snooze Control Bar */}
      <div className="snc-section">
        <div className="snc-section-head">
          <div>
            <h4><Moon size={15} /> Notification Frequency &amp; Mute Controls</h4>
            <p className="muted-text small">
              Sent today: <strong>{controlStatus.sentToday} / {controlStatus.maxPerDay}</strong> · {activeTimelineCount} scheduled slot(s) enabled
            </p>
          </div>
          {controlStatus.snoozed && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setState(clearNotificationSnooze())}
            >
              Resume Alerts
            </button>
          )}
        </div>

        <div className="snc-preset-row" role="group" aria-label="Notification intensity preset">
          {[
            { key: 'silent', label: 'Silent (Off)' },
            { key: 'minimal', label: 'Minimal (3/day)' },
            { key: 'balanced', label: 'Balanced (5/day)' },
            { key: 'full', label: 'Full (12/day)' }
          ].map((p) => (
            <button
              key={p.key}
              type="button"
              className={`snc-preset-btn ${state.preset === p.key ? 'is-active' : ''}`}
              onClick={() => handlePreset(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="snc-snooze-row">
          <span className="muted-text small"><VolumeX size={13} /> Quick Mute:</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSnooze(60)}>1 hour</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSnooze(240)}>4 hours</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSnooze('tomorrow')}>Until Morning</button>
        </div>

        <div className="snc-limits-grid">
          <label className="att-field">
            <span>Max notifications per day</span>
            <select
              className="att-select"
              value={state.maxPerDay || 5}
              onChange={(e) => handlePref('maxPerDay', Number(e.target.value))}
            >
              <option value={2}>2 / day (Ultra Quiet)</option>
              <option value={3}>3 / day (Minimal)</option>
              <option value={5}>5 / day (Balanced)</option>
              <option value={8}>8 / day (Moderate)</option>
              <option value={12}>12 / day (Max)</option>
            </select>
          </label>
          <label className="att-field">
            <span>Minimum gap between alerts</span>
            <select
              className="att-select"
              value={state.minGapMinutes || 120}
              onChange={(e) => handlePref('minGapMinutes', Number(e.target.value))}
            >
              <option value={45}>45 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>1.5 hours</option>
              <option value={120}>2 hours (Recommended)</option>
              <option value={180}>3 hours</option>
              <option value={240}>4 hours</option>
            </select>
          </label>
          <label className="att-field">
            <span>Quiet Hours Start</span>
            <input
              type="time"
              className="att-select"
              value={state.quietStart || '22:00'}
              onChange={(e) => handlePref('quietStart', e.target.value)}
            />
          </label>
          <label className="att-field">
            <span>Quiet Hours End</span>
            <input
              type="time"
              className="att-select"
              value={state.quietEnd || '07:00'}
              onChange={(e) => handlePref('quietEnd', e.target.value)}
            />
          </label>
        </div>
        <label className="snc-quiet-check">
          <input
            type="checkbox"
            checked={state.quietHoursEnabled !== false}
            onChange={(e) => handlePref('quietHoursEnabled', e.target.checked)}
          />
          <span>Enforce Quiet Hours (block popups &amp; banners overnight)</span>
        </label>
      </div>

      {/* Preferences & Quick Test Buttons */}
      <div className="snc-grid-2">
        <div className="snc-section">
          <h4>Choose Which Alerts You Want</h4>
          <div className="snc-toggles">
            <label><input type="checkbox" checked={state.pyqBatches !== false} onChange={(e) => handlePref('pyqBatches', e.target.checked)} /> Daily PYQ Batches (capped by daily limit)</label>
            <label><input type="checkbox" checked={state.progressChecks !== false} onChange={(e) => handlePref('progressChecks', e.target.checked)} /> Progress Check Reminders</label>
            <label><input type="checkbox" checked={state.countdownAlerts !== false} onChange={(e) => handlePref('countdownAlerts', e.target.checked)} /> Timer Complete / Paused Alerts</label>
            <label><input type="checkbox" checked={state.wellbeingAlerts !== false} onChange={(e) => handlePref('wellbeingAlerts', e.target.checked)} /> Eye Break &amp; Sleep Reminders</label>
            <label><input type="checkbox" checked={state.sprintAlerts === true} onChange={(e) => handlePref('sprintAlerts', e.target.checked)} /> Unit Sprint Reminders (every 6–12h)</label>
            <label><input type="checkbox" checked={state.avoidanceAlerts === true} onChange={(e) => handlePref('avoidanceAlerts', e.target.checked)} /> Idle Avoidance Warnings</label>
            <label><input type="checkbox" checked={state.quizzes === true} onChange={(e) => handlePref('quizzes', e.target.checked)} /> Mini-Quizzes</label>
            <label><input type="checkbox" checked={state.tips === true} onChange={(e) => handlePref('tips', e.target.checked)} /> Exam Tips</label>
            <label><input type="checkbox" checked={state.notes === true} onChange={(e) => handlePref('notes', e.target.checked)} /> Exam Notes / Formulas</label>
          </div>
          {state.avoidanceAlerts === true && (
            <label className="att-field mt-8">
              <span>Warn me if idle after studying for</span>
              <select
                className="att-select"
                value={state.avoidanceMinutes || 180}
                onChange={(e) => handlePref('avoidanceMinutes', Number(e.target.value))}
              >
                <option value={120}>2 hours</option>
                <option value={180}>3 hours (Recommended)</option>
                <option value={240}>4 hours</option>
                <option value={360}>6 hours</option>
              </select>
            </label>
          )}
        </div>

        <div className="snc-section">
          <h4>Preview Any Alert (Ignores Cap)</h4>
          <p className="muted-text small">Test buttons bypass Quiet Hours &amp; daily cap only for manual preview.</p>
          <div className="snc-test-grid">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleTest('quiz')}>
              <Zap size={13} /> Mini Quiz
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleTest('pyq')}>
              <Target size={13} /> 5-PYQ Batch
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleTest('tip')}>
              <Lightbulb size={13} /> Exam Tip
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleTest('note')}>
              <BookOpen size={13} /> Exam Note
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleTest('progress')}>
              <BarChart3 size={13} /> Progress
            </button>
            <button type="button" className="btn btn-secondary btn-sm snc-warn-btn" onClick={() => handleTest('avoidance')}>
              <AlertTriangle size={13} /> Avoidance Alert
            </button>
          </div>
        </div>
      </div>

      {/* Full Daily Notification Schedule Timeline */}
      <div className="snc-section">
        <h4>Today&apos;s Notification Schedule ({activeTimelineCount} Active / {timeline.length} Total)</h4>
        <div className="snc-timeline">
          {timeline.map((item) => {
            const kb = kindBadge(item.kind);
            const active = isSlotEnabled(item.kind);
            return (
              <div key={item.id} className={`snc-tl-row ${item.isCompleted || !active ? 'is-done' : ''}`}>
                <span className="snc-tl-time">{item.timeLabel}</span>
                <span className={`att-status-pill ${active ? kb.cls : 'is-weekoff'}`}>
                  {active ? kb.label : 'Muted'}
                </span>
                <div className="snc-tl-body">
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                </div>
                <Link to={item.route || '/'} className="snc-go-link">
                  Open <ArrowRight size={12} />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
