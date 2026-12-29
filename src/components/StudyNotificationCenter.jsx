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
  Target
} from 'lucide-react';
import { DAILY_PYQ_BATCHES } from '../data/studyNotificationsData';
import {
  loadNotifState,
  updateNotifPrefs,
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
  const pyqProg = useMemo(() => getPyqBatchProgress(todayKey), [todayKey, state]);
  const timeline = useMemo(
    () => getTodayNotificationTimeline(todayKey, { progressText, examDaysLeft }),
    [todayKey, state, progressText, examDaysLeft]
  );

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setPerm(result);
    if (result === 'granted') {
      updateNotifPrefs({ enabled: true });
      showToast?.('Local study notifications enabled!', 'success');
      await fireLocalNotification({
        id: 'welcome_notif',
        kind: 'progress',
        title: '🔔 Study Notifications Active!',
        body: 'You will get 5× daily quizzes, 5×5 PYQ batches (25/day), exam tips, notes, progress checks & avoidance alerts.',
        route: '/pyq-bank'
      });
    } else if (result === 'denied') {
      showToast?.('Browser blocked notifications — in-app alert banners will still show!', 'info');
    } else if (result === 'unsupported') {
      showToast?.('This browser uses in-app notification banners while the app is open.', 'info');
    }
  };

  const handlePref = (key, value) => {
    setState(updateNotifPrefs({ [key]: value }));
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
    await fireLocalNotification({ ...payload, tag: `test-${kind}-${Date.now()}` });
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
              {perm === 'granted'
                ? 'Local Notifications Active (5× Quizzes · 5×5 PYQs · Tips · Notes · Avoidance Alert)'
                : perm === 'denied'
                  ? 'OS Popups Blocked — In-App Smart Alerts Still Active'
                  : 'Turn On Local Study Reminders'}
            </strong>
            <span>
              {perm === 'granted'
                ? 'Alerts appear automatically while you use or keep the app open, plus in-app clickable banners.'
                : perm === 'denied'
                  ? 'Allow notifications in your browser site settings for lock-screen popups; banners work inside the app right now.'
                  : 'Get 5 daily mini-quizzes, 25 PYQs split into 5×5 batches, exam tips, exam notes, progress updates & avoidance warnings.'}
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

      {/* Preferences & Quick Test Buttons */}
      <div className="snc-grid-2">
        <div className="snc-section">
          <h4>Notification Settings</h4>
          <div className="snc-toggles">
            <label><input type="checkbox" checked={state.quizzes !== false} onChange={(e) => handlePref('quizzes', e.target.checked)} /> Mini-Quizzes (5×/day)</label>
            <label><input type="checkbox" checked={state.pyqBatches !== false} onChange={(e) => handlePref('pyqBatches', e.target.checked)} /> 25 PYQs in 5×5 Batches</label>
            <label><input type="checkbox" checked={state.tips !== false} onChange={(e) => handlePref('tips', e.target.checked)} /> Exam Tips (3×/day)</label>
            <label><input type="checkbox" checked={state.notes !== false} onChange={(e) => handlePref('notes', e.target.checked)} /> Exam Notes / Formulas (2×/day)</label>
            <label><input type="checkbox" checked={state.progressChecks !== false} onChange={(e) => handlePref('progressChecks', e.target.checked)} /> Progress Check Reminders (2×/day)</label>
            <label><input type="checkbox" checked={state.avoidanceAlerts !== false} onChange={(e) => handlePref('avoidanceAlerts', e.target.checked)} /> Continuous Avoidance Warning</label>
          </div>
          <label className="att-field mt-8">
            <span>Warn me if I avoid studying for</span>
            <select
              className="att-select"
              value={state.avoidanceMinutes || 120}
              onChange={(e) => handlePref('avoidanceMinutes', Number(e.target.value))}
            >
              <option value={60}>1 hour</option>
              <option value={120}>2 hours (Recommended)</option>
              <option value={180}>3 hours</option>
              <option value={240}>4 hours</option>
            </select>
          </label>
        </div>

        <div className="snc-section">
          <h4>Test Any Notification Now</h4>
          <p className="muted-text small">Tap any button to preview a live clickable notification right now.</p>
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
        <h4>Today&apos;s Full Notification Timeline ({timeline.length} Alerts)</h4>
        <div className="snc-timeline">
          {timeline.map((item) => {
            const kb = kindBadge(item.kind);
            return (
              <div key={item.id} className={`snc-tl-row ${item.isCompleted ? 'is-done' : ''}`}>
                <span className="snc-tl-time">{item.timeLabel}</span>
                <span className={`att-status-pill ${kb.cls}`}>{kb.label}</span>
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
