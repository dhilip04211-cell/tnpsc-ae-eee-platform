import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  HeartPulse,
  Lightbulb,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  XCircle
} from 'lucide-react';
import { api } from '../utils/api';
import { loadOfficeAttendance } from '../utils/officeAttendance';
import {
  buildMonitorAnalytics,
  completeCountdownSession,
  formatCountdownMMSS,
  formatMinutesReadable,
  getLiveRemainingSec,
  pauseCountdownSession,
  recordBreakTaken,
  resumeCountdownSession,
  startCountdownSession,
  updateDailyGoalMinutes
} from '../utils/studyMonitor';
import {
  clearReadNotifications,
  deleteNotification,
  formatRelativeTime,
  getNotificationInbox,
  markAllNotificationsRead,
  markNotificationRead,
  recordStudyHeartbeat
} from '../utils/studyNotifications';
import { notifKindMeta } from '../components/NotificationBellPopover';
import StudyNotificationCenter from '../components/StudyNotificationCenter';

function RadialGauge({ pct = 0, size = 148, stroke = 12, color = '#2563eb', label = '', sub = '' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="mon-gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="mon-gauge-center">
        <strong>{clamped}%</strong>
        {label && <span>{label}</span>}
        {sub && <small>{sub}</small>}
      </div>
    </div>
  );
}

export default function MonitorPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'overview';
  const activeTab = ['overview', 'progress', 'wellbeing', 'notifications'].includes(rawTab)
    ? rawTab
    : 'overview';

  const [units, setUnits] = useState([]);
  const [recentMocks, setRecentMocks] = useState([]);
  const [attendance, setAttendance] = useState(() => loadOfficeAttendance());
  const [inbox, setInbox] = useState(() => getNotificationInbox());
  const [notifFilter, setNotifFilter] = useState('all');
  const [tick, setTick] = useState(0);
  const [clockSec, setClockSec] = useState(0);

  const switchTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let alive = true;
    const loadData = () => {
      api.getUnits()
        .then((d) => { if (alive) setUnits(d?.units || []); })
        .catch(() => {});
      api.getDashboard()
        .then((d) => {
          if (!alive) return;
          if (Array.isArray(d?.recentAttempts)) setRecentMocks(d.recentAttempts);
          else if (Array.isArray(d?.recentMocks)) setRecentMocks(d.recentMocks);
        })
        .catch(() => {});
      setAttendance(loadOfficeAttendance());
      setInbox(getNotificationInbox());
    };
    loadData();
    const bump = () => {
      setTick((t) => t + 1);
      setAttendance(loadOfficeAttendance());
      setInbox(getNotificationInbox());
    };
    window.addEventListener('ae-eee-monitor-updated', bump);
    window.addEventListener('ae-eee-notif-updated', bump);
    window.addEventListener('ae-eee-account-switched', loadData);
    window.addEventListener('ae-eee-syllabus-changed', loadData);
    return () => {
      alive = false;
      window.removeEventListener('ae-eee-monitor-updated', bump);
      window.removeEventListener('ae-eee-notif-updated', bump);
      window.removeEventListener('ae-eee-account-switched', loadData);
      window.removeEventListener('ae-eee-syllabus-changed', loadData);
    };
  }, []);

  const analytics = useMemo(
    () => buildMonitorAnalytics({ units, recentMocks, attendance }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [units, recentMocks, attendance, tick]
  );

  // Live 1s countdown display if a session is running
  useEffect(() => {
    if (!analytics.activeSession || analytics.activeSession.status !== 'running') {
      setClockSec(getLiveRemainingSec(analytics.activeSession));
      return undefined;
    }
    setClockSec(getLiveRemainingSec(analytics.activeSession));
    const t = setInterval(() => setClockSec(getLiveRemainingSec(analytics.activeSession)), 1000);
    return () => clearInterval(t);
  }, [analytics.activeSession]);

  const maxWeekMin = Math.max(analytics.goalMinutes, ...analytics.last7Days.map((d) => d.minutes), 60);
  const maxHourMin = Math.max(...analytics.hourlyTotals, 10);

  const unreadCount = inbox.filter((i) => i && !i.read).length;
  const filteredInbox = inbox.filter((i) => {
    if (notifFilter === 'unread') return !i.read;
    if (notifFilter === 'alerts') return ['avoidance', 'sprint', 'countdown', 'wellbeing'].includes(i.kind);
    return true;
  });

  return (
    <div className="mon-page">
      <div className="mon-hero">
        <div>
          <div className="mon-eyebrow">
            <Activity size={13} /> STUDY MONITOR · ANALYTICS &amp; WELLBEING HUB
          </div>
          <h1>Progress, Study Logic &amp; Personal Coaching</h1>
          <p className="muted-text">
            Track practice counts, wrong questions, fixed-deadline unit sprints, live countdowns, wellbeing balance &amp; every saved notification in one place.
          </p>
        </div>
        <div className="mon-hero-ring">
          <RadialGauge
            pct={analytics.overallAppPct}
            size={96}
            stroke={9}
            color="#2563eb"
            label="Whole App"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="mon-tabs" role="tablist" aria-label="Monitor views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          className={`mon-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => switchTab('overview')}
        >
          <Activity size={15} /> Monitor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'progress'}
          className={`mon-tab ${activeTab === 'progress' ? 'active' : ''}`}
          onClick={() => switchTab('progress')}
        >
          <BarChart3 size={15} /> Whole-App Diagrams
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'wellbeing'}
          className={`mon-tab ${activeTab === 'wellbeing' ? 'active' : ''}`}
          onClick={() => switchTab('wellbeing')}
        >
          <HeartPulse size={15} /> Wellbeing ({analytics.wellbeingScore})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'notifications'}
          className={`mon-tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => switchTab('notifications')}
        >
          <Bell size={15} /> Notifications ({unreadCount})
        </button>
      </div>

      {/* TAB 1: MONITOR OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="mon-stack">
          {/* KPI Grid */}
          <div className="mon-kpi-grid">
            <div className="mon-kpi">
              <Target size={18} className="text-primary" />
              <div>
                <strong>{analytics.totalPracticed.toLocaleString()}</strong>
                <span>Questions Practiced</span>
                <small>{analytics.totalCorrect} right · {analytics.totalWrong} wrong</small>
              </div>
            </div>
            <div className="mon-kpi">
              <CheckCircle2 size={18} className="text-success" />
              <div>
                <strong>{analytics.accuracyPct}%</strong>
                <span>Overall Accuracy</span>
                <small>Target: 80%+ for AE rank</small>
              </div>
            </div>
            <Link to="/revision?tab=mistakes&focus=1" className="mon-kpi is-link is-danger">
              <XCircle size={18} />
              <div>
                <strong>{analytics.unresolvedMistakes}</strong>
                <span>Wrong / Failed Pending</span>
                <small>Tap to clear mistakes →</small>
              </div>
            </Link>
            <div className="mon-kpi">
              <Clock size={18} className="text-primary" />
              <div>
                <strong>{formatMinutesReadable(analytics.todayMinutes)}</strong>
                <span>Active Study Today</span>
                <small>Goal: {formatMinutesReadable(analytics.goalMinutes)} ({analytics.goalPct}%)</small>
              </div>
            </div>
            <div className="mon-kpi">
              <Flame size={18} className="text-amber" />
              <div>
                <strong>{analytics.streakDays}d</strong>
                <span>Active Streak</span>
                <small>{analytics.pyqProg.pyqsDone}/25 PYQs today</small>
              </div>
            </div>
            <button
              type="button"
              className="mon-kpi is-link"
              onClick={() => switchTab('wellbeing')}
            >
              <HeartPulse size={18} className="text-success" />
              <div>
                <strong>{analytics.wellbeingScore}/100</strong>
                <span>Wellbeing Score</span>
                <small>{analytics.wellbeingStatus}</small>
              </div>
            </button>
          </div>

          {/* Active Countdown Card */}
          {analytics.activeSession && (
            <section className="mon-card is-highlight">
              <div className="mon-card-head">
                <div>
                  <h3>Active Study Countdown</h3>
                  <p>{analytics.activeSession.title}</p>
                </div>
                <div className="mon-live-clock">{formatCountdownMMSS(clockSec)}</div>
              </div>
              <div className="mon-row-actions">
                {analytics.activeSession.status === 'running' ? (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => pauseCountdownSession()}>
                    <Pause size={14} /> Pause
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => { recordStudyHeartbeat(); resumeCountdownSession(); }}>
                    <Play size={14} /> Resume
                  </button>
                )}
                <button type="button" className="btn btn-primary btn-sm" onClick={() => completeCountdownSession()}>
                  <CheckCircle2 size={14} /> Mark Done &amp; Log
                </button>
                <Link to={analytics.activeSession.route || '/'} className="btn btn-secondary btn-sm">
                  Open Study Page <ArrowRight size={13} />
                </Link>
              </div>
            </section>
          )}

          {/* Smart Personal Suggestions */}
          <section className="mon-card">
            <div className="mon-card-head">
              <h3><Sparkles size={16} /> Smart Study Logic &amp; Personal Suggestions</h3>
              <span className="mon-peak-badge">Peak Focus: {analytics.peakHourLabel}</span>
            </div>
            <div className="mon-sug-grid">
              {analytics.suggestions.map((s) => (
                <article key={s.id} className={`mon-sug-card tone-${s.tone}`}>
                  <strong>{s.title}</strong>
                  <p>{s.body}</p>
                  <Link to={s.route} className="btn btn-sm btn-secondary">
                    {s.ctaLabel} <ArrowRight size={13} />
                  </Link>
                </article>
              ))}
            </div>
          </section>

          {/* Active Fixed-Deadline Unit Sprints */}
          <section className="mon-card">
            <div className="mon-card-head">
              <h3><Clock size={16} /> Active Fixed-Deadline Unit Sprints</h3>
              <span className="muted-text small">Days stay fixed — daily minutes auto-adjust if behind</span>
            </div>
            {analytics.activeSprints.length === 0 ? (
              <div className="mon-empty-inline">
                <p>No unit sprint started yet. Open any unit (e.g., <strong>Unit VI Power Systems</strong>) and click <strong>Start 4-Day Sprint</strong>!</p>
                <Link to="/unit/6" className="btn btn-primary btn-sm">
                  <Play size={14} /> Open Power Systems (4-Day Sprint)
                </Link>
              </div>
            ) : (
              <div className="mon-sprint-list">
                {analytics.activeSprints.map((sp) => (
                  <div key={sp.unitNumber} className={`mon-sprint-row is-${sp.urgency}`}>
                    <div className="mon-sprint-info">
                      <strong>Unit {sp.unitNumber} · Day {sp.currentDayNum}/{sp.totalDays} ({sp.remainingDaysLabel})</strong>
                      <p>{sp.compressionMessage}</p>
                      <div className="mon-bar-track">
                        <div className="mon-bar-fill" style={{ width: `${sp.completionPct}%` }} />
                      </div>
                    </div>
                    <div className="mon-sprint-right">
                      <span className="mon-pace-chip">{formatMinutesReadable(sp.requiredMinutesPerDay)}/day</span>
                      <Link to={sp.nextTab?.route || `/unit/${sp.unitNumber}`} className="btn btn-sm btn-primary">
                        {sp.nextTab ? 'Continue' : 'View'} <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Failed / Wrong Questions by Unit */}
          <section className="mon-card">
            <div className="mon-card-head">
              <h3><AlertTriangle size={16} /> Wrong Questions &amp; Daily Routine Check</h3>
              <Link to="/revision?tab=mistakes&focus=1" className="btn btn-secondary btn-sm">
                <RotateCcw size={13} /> Practice All Mistakes
              </Link>
            </div>
            <div className="mon-wrong-grid">
              {analytics.unitRows.map((u) => (
                <Link
                  key={u.unitNumber}
                  to={`/unit/${u.unitNumber}?tab=yct`}
                  className={`mon-wrong-chip ${u.unresolvedMistakes > 0 ? 'has-wrong' : ''}`}
                >
                  <span className="mon-w-unit">Unit {u.romanNumeral}</span>
                  <strong>{u.unresolvedMistakes} pending</strong>
                  <small>{u.accuracyPct !== null ? `${u.accuracyPct}% acc` : `${u.syllabusPct}% syl`}</small>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: WHOLE-APP DIAGRAMMATIC PROGRESS */}
      {activeTab === 'progress' && (
        <div className="mon-stack">
          {/* Top Radial Gauges */}
          <section className="mon-card">
            <h3>Whole-App Mastery Overview</h3>
            <div className="mon-gauges-row">
              <RadialGauge pct={analytics.overallAppPct} color="#2563eb" label="Overall App" sub="Weighted score" />
              <RadialGauge pct={analytics.avgSyllabusPct} color="#16a34a" label="Syllabus" sub="All 10 units" />
              <RadialGauge pct={analytics.yctScorePct} color="#7c3aed" label="YCT Practice" sub={`${analytics.totalPracticed} Qs`} />
              <RadialGauge pct={analytics.notesScorePct} color="#d97706" label="Notes & Caps" sub={`${analytics.notesReadCount} pages`} />
              <RadialGauge pct={analytics.mistakesClearedPct} color="#0891b2" label="Mistakes Clear" sub={`${analytics.clearedMistakes} fixed`} />
            </div>
          </section>

          {/* 10-Unit Stacked Diagrammatic Bars */}
          <section className="mon-card">
            <div className="mon-card-head">
              <h3>All 10 Units — Progress &amp; Accuracy Breakdown</h3>
              <span className="muted-text small">Click any unit bar to jump inside</span>
            </div>
            <div className="mon-unit-bars">
              {analytics.unitRows.map((u) => {
                const barCls = u.syllabusPct >= 75 ? 'is-good' : u.syllabusPct >= 40 ? 'is-mid' : 'is-low';
                return (
                  <Link key={u.unitNumber} to={`/unit/${u.unitNumber}`} className="mon-unit-bar-row">
                    <div className="mon-ub-label">
                      <strong>Unit {u.romanNumeral}</strong>
                      <span>{u.title}</span>
                    </div>
                    <div className="mon-ub-track">
                      <div className={`mon-ub-fill ${barCls}`} style={{ width: `${Math.max(2, u.syllabusPct)}%` }} />
                    </div>
                    <div className="mon-ub-stats">
                      <strong>{u.syllabusPct}%</strong>
                      <small>{u.accuracyPct !== null ? `${u.accuracyPct}% acc` : `${u.weightage} Qs`}</small>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 7-Day Study Minutes SVG Bar Chart */}
          <section className="mon-card">
            <div className="mon-card-head">
              <h3>Last 7 Days — Study Time vs Daily Goal ({formatMinutesReadable(analytics.goalMinutes)})</h3>
              <label className="mon-goal-ctrl">
                <span>Daily Goal (m)</span>
                <input
                  type="number"
                  min={30}
                  max={720}
                  step={15}
                  value={analytics.goalMinutes}
                  onChange={(e) => updateDailyGoalMinutes(e.target.value)}
                />
              </label>
            </div>
            <div className="mon-week-chart">
              <div
                className="mon-goal-line"
                style={{ bottom: `${Math.min(95, (analytics.goalMinutes / maxWeekMin) * 100)}%` }}
              >
                <span>Goal {formatMinutesReadable(analytics.goalMinutes)}</span>
              </div>
              {analytics.last7Days.map((d) => {
                const hPct = Math.round((d.minutes / maxWeekMin) * 100);
                return (
                  <div key={d.dateKey} className="mon-week-col">
                    <div className="mon-week-val">{d.minutes > 0 ? formatMinutesReadable(d.minutes) : '0m'}</div>
                    <div className="mon-week-bar-wrap">
                      <div
                        className={`mon-week-bar ${d.minutes >= analytics.goalMinutes ? 'met' : ''}`}
                        style={{ height: `${Math.max(3, hPct)}%` }}
                      />
                    </div>
                    <div className="mon-week-day">{d.label}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: WELLBEING & USAGE MONITOR */}
      {activeTab === 'wellbeing' && (
        <div className="mon-stack">
          <section className="mon-card">
            <div className="mon-wb-hero">
              <RadialGauge
                pct={analytics.wellbeingScore}
                color={analytics.wellbeingScore >= 80 ? '#16a34a' : analytics.wellbeingScore >= 60 ? '#d97706' : '#dc2626'}
                label="Wellbeing"
                sub={analytics.wellbeingStatus}
              />
              <div className="mon-wb-stats">
                <h3>Daily Wellbeing &amp; Screen-Usage Balance</h3>
                <div className="mon-wb-pills">
                  <span><Clock size={14} /> Active today: <strong>{formatMinutesReadable(analytics.todayMinutes)}</strong></span>
                  <span><Eye size={14} /> Continuous focus: <strong>{analytics.continuousFocusMin}m</strong></span>
                  <span><HeartPulse size={14} /> Breaks logged: <strong>{analytics.breaksToday}</strong></span>
                  <span><Moon size={14} /> Late-night: <strong>{analytics.lateNightMinutes}m</strong></span>
                  <span><Sparkles size={14} /> Peak hour: <strong>{analytics.peakHourLabel}</strong></span>
                </div>
                <div className="mon-row-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      recordBreakTaken();
                      startCountdownSession({
                        id: `break_${Date.now()}`,
                        title: '20-20-20 Eye & Water Break',
                        subtitle: 'Look 20 ft away, stretch shoulders, drink water',
                        targetMinutes: 3,
                        route: '/monitor?tab=wellbeing'
                      });
                    }}
                  >
                    <HeartPulse size={14} /> Start 3-Min Break &amp; Log Rest
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => recordBreakTaken()}
                  >
                    <CheckCircle2 size={14} /> Reset Focus Timer
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 24-Hour Study Rhythm Heatmap */}
          <section className="mon-card">
            <div className="mon-card-head">
              <h3>24-Hour Study Pattern (Last 7 Days)</h3>
              <span className="muted-text small">Best focus window: {analytics.peakHourLabel}</span>
            </div>
            <div className="mon-hour-chart">
              {analytics.hourlyTotals.map((mins, h) => {
                const hPct = Math.round((mins / maxHourMin) * 100);
                const isLate = h >= 23 || h < 5;
                return (
                  <div key={h} className="mon-hour-col" title={`${h}:00 — ${mins}m`}>
                    <div className="mon-hour-bar-wrap">
                      <div
                        className={`mon-hour-bar ${isLate ? 'is-late' : ''}`}
                        style={{ height: `${mins > 0 ? Math.max(8, hPct) : 2}%` }}
                      />
                    </div>
                    {h % 3 === 0 && <span>{h}h</span>}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Practical Wellbeing Coaching */}
          <section className="mon-card">
            <h3><Lightbulb size={16} /> Healthy Exam Prep Guidelines</h3>
            <div className="mon-sug-grid">
              <article className="mon-sug-card tone-success">
                <strong>20-20-20 Eye Protection</strong>
                <p>After 50 min of phone/screen study, look 20 ft away for 20 sec and blink slowly to avoid headaches during long numerical practice.</p>
              </article>
              <article className="mon-sug-card tone-primary">
                <strong>Office-Day Recovery (10 AM–5:45 PM)</strong>
                <p>Never jump into heavy numericals immediately after commuting. Take a 20m wash/tea break first, then do your peak 90m Power/Machines block.</p>
              </article>
              <article className="mon-sug-card tone-amber">
                <strong>Sleep Locks In Formulas</strong>
                <p>7 hours of sleep beats 2 extra hours of late-night cramming for Code 400 memory recall and sign-error prevention.</p>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: FULL NOTIFICATION INBOX & SCHEDULE SETTINGS */}
      {activeTab === 'notifications' && (
        <div className="mon-stack">
          <section className="mon-card">
            <div className="mon-card-head">
              <h3>Saved Notification History ({inbox.length} · {unreadCount} unread)</h3>
              <div className="mon-row-actions">
                {unreadCount > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => markAllNotificationsRead()}>
                    <CheckCheck size={14} /> Mark All Read
                  </button>
                )}
                {inbox.some((i) => i.read) && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => clearReadNotifications()}>
                    <Trash2 size={14} /> Clear Read
                  </button>
                )}
              </div>
            </div>
            <div className="nbell-filters">
              {[
                { id: 'all', label: `All (${inbox.length})` },
                { id: 'unread', label: `Unread (${unreadCount})` },
                { id: 'alerts', label: 'Urgent & Wellbeing' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`nbell-filter-btn ${notifFilter === f.id ? 'active' : ''}`}
                  onClick={() => setNotifFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="mon-inbox-list">
              {filteredInbox.length === 0 ? (
                <div className="mon-empty-inline">No notifications in this filter yet. Use the test buttons below or wait for your scheduled alerts!</div>
              ) : (
                filteredInbox.map((item) => {
                  const meta = notifKindMeta(item.kind);
                  const Icon = meta.icon;
                  return (
                    <div key={item.id} className={`nbell-item ${!item.read ? 'is-unread' : ''}`}>
                      <div className={`nbell-item-icon ${meta.cls}`}>
                        <Icon size={15} />
                      </div>
                      <button
                        type="button"
                        className="nbell-item-body"
                        onClick={() => {
                          markNotificationRead(item.id, true);
                          navigate(item.route || '/monitor');
                        }}
                      >
                        <div className="nbell-item-top">
                          <strong>{item.title}</strong>
                          {!item.read && <span className="nbell-dot" />}
                        </div>
                        <p>{item.body}</p>
                        <div className="nbell-item-meta">
                          <span>{formatRelativeTime(item.createdAt) || item.timeLabel} · {meta.label}</span>
                          <span className="nbell-item-cta">{item.actionLabel || 'Open'} <ArrowRight size={11} /></span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="nbell-del-btn"
                        onClick={() => deleteNotification(item.id)}
                        aria-label="Delete notification"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <StudyNotificationCenter />
        </div>
      )}
    </div>
  );
}
