import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CalendarPlus,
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
  Printer,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  Trash2,
  Trophy,
  XCircle,
  Zap
} from 'lucide-react';
import { api } from '../utils/api';
import { loadOfficeAttendance } from '../utils/officeAttendance';
import {
  buildMonitorAnalytics,
  completeCountdownSession,
  extendUnitSprintDays,
  formatCountdownMMSS,
  formatMinutesReadable,
  getLiveRemainingSec,
  getRunningUnitNumber,
  pauseCountdownSession,
  recordBreakTaken,
  resumeCountdownSession,
  startCountdownSession,
  startUnitSprint,
  stopUnitSprint,
  updateDailyGoalMinutes,
  updateTargetScore200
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
import MockPostMortemPanel from '../components/MockPostMortemPanel';
import TrapNotebookPanel from '../components/TrapNotebookPanel';
import FormulaFlashcardSprint from '../components/FormulaFlashcardSprint';
import Plan45DayPanel from '../components/Plan45DayPanel';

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
  const activeTab = ['overview', 'target150', 'extras', 'progress', 'wellbeing', 'notifications'].includes(rawTab)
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
    window.addEventListener('ae-eee-extras-updated', bump);
    window.addEventListener('ae-eee-account-switched', loadData);
    window.addEventListener('ae-eee-syllabus-changed', loadData);
    return () => {
      alive = false;
      window.removeEventListener('ae-eee-monitor-updated', bump);
      window.removeEventListener('ae-eee-notif-updated', bump);
      window.removeEventListener('ae-eee-extras-updated', bump);
      window.removeEventListener('ae-eee-account-switched', loadData);
      window.removeEventListener('ae-eee-syllabus-changed', loadData);
    };
  }, []);

  const analytics = useMemo(
    () => buildMonitorAnalytics({ units, recentMocks, attendance }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [units, recentMocks, attendance, tick]
  );

  // Scroll to active-sprints when ?section=sprints is visited
  useEffect(() => {
    if (searchParams.get('section') === 'sprints' && activeTab === 'overview') {
      const t = setTimeout(() => {
        document.getElementById('active-sprints')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [searchParams, activeTab]);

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
          <button
            type="button"
            className="btn btn-secondary btn-sm mon-print-btn"
            onClick={() => window.print()}
            title="Print or save weekly study report as PDF"
          >
            <Printer size={14} /> Weekly Report
          </button>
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
          aria-selected={activeTab === 'target150'}
          className={`mon-tab ${activeTab === 'target150' ? 'active' : ''}`}
          onClick={() => switchTab('target150')}
        >
          <Trophy size={15} /> 150+ Target ({analytics.scoreBlueprint.projectedScore200}/{analytics.scoreBlueprint.targetScore200})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'extras'}
          className={`mon-tab ${activeTab === 'extras' ? 'active' : ''}`}
          onClick={() => switchTab('extras')}
        >
          <Calendar size={15} /> 45-Day, Traps &amp; Cards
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
          {/* 150+/200 Quick Target Strip */}
          <section className="mon-target-strip">
            <div className="mon-target-strip-info">
              <div className="mon-eyebrow">
                <Trophy size={13} /> CODE 400 SCORE PROJECTION
              </div>
              <strong>
                Projected {analytics.scoreBlueprint.projectedScore200}/200 → Target {analytics.scoreBlueprint.targetScore200}/200
              </strong>
              <p>
                {analytics.scoreBlueprint.scoreGap200 > 0
                  ? `${analytics.scoreBlueprint.scoreGap200} more Qs needed for a safe 150+ score (${analytics.scoreBlueprint.confidenceLabel}).`
                  : `You are tracking inside your ${analytics.scoreBlueprint.targetScore200}/200 safe rank zone! Keep doing full mocks.`}
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => switchTab('target150')}>
              <Zap size={14} /> Open 150+ Blueprint <ArrowRight size={13} />
            </button>
          </section>

          {/* KPI Grid — all linked */}
          <div className="mon-kpi-grid">
            <Link to="/practice" className="mon-kpi is-link">
              <Target size={18} className="text-primary" />
              <div>
                <strong>{analytics.totalPracticed.toLocaleString()}</strong>
                <span>Questions Practiced</span>
                <small>{analytics.totalCorrect} right · {analytics.totalWrong} wrong →</small>
              </div>
            </Link>
            <button
              type="button"
              className="mon-kpi is-link"
              onClick={() => switchTab('target150')}
            >
              <CheckCircle2 size={18} className="text-success" />
              <div>
                <strong>{analytics.accuracyPct}%</strong>
                <span>Overall Accuracy</span>
                <small>Target: 80%+ Blueprint →</small>
              </div>
            </button>
            <Link to="/revision?tab=mistakes&focus=1" className="mon-kpi is-link is-danger">
              <XCircle size={18} />
              <div>
                <strong>{analytics.unresolvedMistakes}</strong>
                <span>Wrong / Failed Pending</span>
                <small>Tap to clear mistakes →</small>
              </div>
            </Link>
            <button
              type="button"
              className="mon-kpi is-link"
              onClick={() => switchTab('progress')}
            >
              <Clock size={18} className="text-primary" />
              <div>
                <strong>{formatMinutesReadable(analytics.todayMinutes)}</strong>
                <span>Active Study Today</span>
                <small>Goal: {formatMinutesReadable(analytics.goalMinutes)} ({analytics.goalPct}%) →</small>
              </div>
            </button>
            <Link to="/pyq-bank" className="mon-kpi is-link">
              <Flame size={18} className="text-amber" />
              <div>
                <strong>{analytics.streakDays}d</strong>
                <span>Active Streak</span>
                <small>{analytics.pyqProg.pyqsDone}/25 PYQs today →</small>
              </div>
            </Link>
            <button
              type="button"
              className="mon-kpi is-link"
              onClick={() => switchTab('wellbeing')}
            >
              <HeartPulse size={18} className="text-success" />
              <div>
                <strong>{analytics.wellbeingScore}/100</strong>
                <span>Wellbeing Score</span>
                <small>{analytics.wellbeingStatus} →</small>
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

          {/* Active 4-Day Unit Sprints (Strict One Active Unit · Manual Start/Stop/Resume) */}
          <section id="active-sprints" className="mon-card">
            <div className="mon-card-head">
              <h3><Clock size={16} /> Active 4-Day Unit Sprints</h3>
              <span className="muted-text small">Strict 1 unit running at a time · Stop anytime to freeze your day count &amp; resume later</span>
            </div>
            {(() => {
              const runningUnitNum = getRunningUnitNumber();
              return analytics.activeSprints.length === 0 ? (
                <div className="mon-empty-inline">
                  <p>No unit sprint started yet. Start any single unit manually below—you can Stop to freeze the day count and Resume days later!</p>
                  <div className="mon-row-actions">
                    {[6, 4, 1, 5].map((uNum) => (
                      <button
                        key={uNum}
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={runningUnitNum !== null && runningUnitNum !== uNum}
                        onClick={() => {
                          recordStudyHeartbeat();
                          startUnitSprint(uNum, 4);
                        }}
                      >
                        <Play size={13} /> Start Unit {uNum} (4d)
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mon-sprint-list">
                  {analytics.activeSprints.map((sp) => {
                    const blockedByOther = runningUnitNum !== null && runningUnitNum !== Number(sp.unitNumber);
                    return (
                      <div key={sp.unitNumber} className={`mon-sprint-row is-${sp.urgency}`}>
                        <div className="mon-sprint-info">
                          <strong>
                            Unit {sp.unitNumber} · {sp.studyPct}% Studied · {sp.remainingPct}% Left · {sp.remainingDaysLabel}
                          </strong>
                          <p>
                            {sp.isPaused
                              ? sp.compressionMessage
                              : sp.needsStudyFast
                                ? `⚡ Study Fast! ${sp.studyFastMessage}`
                                : sp.compressionMessage}
                          </p>
                          <div className="mon-bar-track">
                            <div className="mon-bar-fill" style={{ width: `${sp.studyPct}%` }} />
                          </div>
                        </div>
                        <div className="mon-sprint-right">
                          <span className="mon-pace-chip">
                            {sp.isPaused
                              ? (sp.stoppedDateLabel ? `Stopped ${sp.stoppedDateLabel}` : `Day ${sp.currentDayNum}`)
                              : `${formatMinutesReadable(sp.requiredMinutesPerDay)}/day`}
                          </span>
                          {!sp.isCompleted && (
                            sp.isPaused ? (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                disabled={blockedByOther}
                                onClick={() => {
                                  recordStudyHeartbeat();
                                  startUnitSprint(sp.unitNumber, 4);
                                }}
                                title={blockedByOther ? `Stop Unit ${runningUnitNum} first to resume` : 'Resume from frozen day'}
                              >
                                <Play size={12} /> {blockedByOther ? `Stop U${runningUnitNum} First` : `Resume D${sp.currentDayNum}`}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  onClick={() => {
                                    recordStudyHeartbeat();
                                    stopUnitSprint(sp.unitNumber);
                                  }}
                                  style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
                                  title="Stop this unit and freeze day count"
                                >
                                  <Square size={11} fill="currentColor" /> Stop
                                </button>
                                {(sp.canExtend || sp.isOverdue || sp.remainingDaysExact <= 2) && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-secondary"
                                      onClick={() => {
                                        recordStudyHeartbeat();
                                        extendUnitSprintDays(sp.unitNumber, 1);
                                      }}
                                      title="Extend sprint deadline by 1 day"
                                    >
                                      <CalendarPlus size={12} /> +1d
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-secondary"
                                      onClick={() => {
                                        recordStudyHeartbeat();
                                        extendUnitSprintDays(sp.unitNumber, 2);
                                      }}
                                      title="Extend sprint deadline by 2 days"
                                    >
                                      +2d
                                    </button>
                                  </>
                                )}
                              </>
                            )
                          )}
                          <Link to={sp.nextTab?.route || `/unit/${sp.unitNumber}`} className="btn btn-sm btn-secondary">
                            {sp.nextTab ? 'Open' : 'View'} <ArrowRight size={13} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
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

      {/* TAB 1B: 150+/200 ADVANCED SCORE BLUEPRINT */}
      {activeTab === 'target150' && (() => {
        const bp = analytics.scoreBlueprint;
        const ringColor = bp.projectedScore200 >= 150 ? '#16a34a' : bp.projectedScore200 >= 120 ? '#d97706' : '#2563eb';
        return (
          <div className="mon-stack">
            <section className="mon-card mon-bp-hero">
              <RadialGauge
                pct={bp.projectedReadinessPct}
                size={156}
                stroke={13}
                color={ringColor}
                label={`${bp.projectedScore200} / 200`}
                sub={`Goal ${bp.targetScore200}/200`}
              />
              <div className="mon-bp-hero-info">
                <div className="mon-eyebrow">
                  <Trophy size={13} /> ADVANCED 150+/200 STRATEGY ENGINE
                </div>
                <h2>
                  {bp.scoreGap200 > 0
                    ? `${bp.scoreGap200} Questions to Unlock ${bp.targetScore200}/200`
                    : `Target Zone Reached (${bp.projectedScore200}/200)`}
                </h2>
                <p className="muted-text">
                  Aim for <strong>155–160/200</strong> as a safety cushion above 150 so exam-day tough questions or silly sign errors cannot pull you below the cutoff. No negative marking in Code 400 means <strong>never leave any question blank</strong>.
                </p>
                <div className="mon-bp-controls">
                  <label className="mon-goal-ctrl">
                    <span>Target (/200)</span>
                    <input
                      type="number"
                      min={140}
                      max={185}
                      step={5}
                      value={bp.targetScore200}
                      onChange={(e) => updateTargetScore200(e.target.value)}
                    />
                  </label>
                  <span className="mon-peak-badge">{bp.confidenceLabel}</span>
                  {bp.bestMockScore200 > 0 && (
                    <span className="mon-peak-badge">Best Mock: {bp.bestMockScore200}/200</span>
                  )}
                  <Link to="/practice" className="btn btn-primary btn-sm">
                    <Play size={14} /> Start 200-Q Timed Mock
                  </Link>
                </div>
              </div>
            </section>

            {/* Top 3 Highest-ROI Actions */}
            <section className="mon-card">
              <div className="mon-card-head">
                <h3><Zap size={16} /> Top 3 Fastest Mark-Gain Units (Start Now)</h3>
                <span className="muted-text small">Sorted by (Gap × √Weightage) for maximum marks per hour</span>
              </div>
              {bp.quickGainUnits.length === 0 ? (
                <div className="mon-empty-inline">
                  All 10 units are tracking at or above your {bp.targetScore200}/200 target! Focus on full timed 200-Q mocks to lock in exam speed.
                </div>
              ) : (
                <div className="mon-sug-grid">
                  {bp.quickGainUnits.map((u, idx) => (
                    <article key={u.unitNumber} className={`mon-sug-card tone-${idx === 0 ? 'danger' : 'amber'}`}>
                      <div className="mon-bp-card-top">
                        <span className="mon-bp-rank">#{idx + 1} ROI</span>
                        <span className="mon-bp-gain">+{u.gapQs} Qs upside</span>
                      </div>
                      <strong>Unit {u.romanNumeral}: {u.title}</strong>
                      <p>
                        Projected <strong>{u.projectedQs}/{u.weightQs}</strong> → Target <strong>{u.targetQs}/{u.weightQs}</strong> ({u.targetAccPct}%).
                        {u.unresolvedMistakes > 0 ? ` Fix ${u.unresolvedMistakes} pending mistake(s) first.` : ` Master its 1-page cheat sheet + YCT drill.`}
                      </p>
                      <div className="mon-row-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            recordStudyHeartbeat();
                            startCountdownSession({
                              id: `roi_u${u.unitNumber}_${Date.now()}`,
                              title: `150+ Push: Unit ${u.romanNumeral} ${u.title}`,
                              subtitle: `Target ${u.targetQs}/${u.weightQs} Qs (+${u.gapQs} Qs gain)`,
                              targetMinutes: 35,
                              route: `/unit/${u.unitNumber}?tab=yct`,
                              unitNumber: u.unitNumber,
                              subTab: 'yct'
                            });
                            navigate(`/unit/${u.unitNumber}?tab=yct`);
                          }}
                        >
                          <Play size={13} /> Start 35m Drill
                        </button>
                        <Link to={`/unit/${u.unitNumber}?tab=cheatsheet`} className="btn btn-secondary btn-sm">
                          Cheat Sheet
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Unit-by-Unit 150+/200 Blueprint Bars */}
            <section className="mon-card">
              <div className="mon-card-head">
                <h3><Target size={16} /> Unit-by-Unit Target Blueprint (Total: {bp.targetScore200} / {bp.totalWeightQs} Qs)</h3>
                <span className="muted-text small">Dark marker = target Qs needed in that unit</span>
              </div>
              <div className="mon-unit-bars">
                {bp.blueprintUnits.map((u) => {
                  const barCls = u.gapQs === 0 ? 'is-good' : u.gapQs <= 4 ? 'is-mid' : 'is-low';
                  return (
                    <Link key={u.unitNumber} to={`/unit/${u.unitNumber}?tab=yct`} className="mon-bp-row">
                      <div className="mon-ub-label">
                        <strong>Unit {u.romanNumeral} <span className={`mon-tier-tag tier-${barCls}`}>{u.priorityTier}</span></strong>
                        <span>{u.title} ({u.weightQs} Qs)</span>
                      </div>
                      <div className="mon-bp-track">
                        <div className={`mon-ub-fill ${barCls}`} style={{ width: `${Math.max(2, u.projectedPct)}%` }} />
                        <div
                          className="mon-bp-marker"
                          style={{ left: `${Math.min(98, u.targetAccPct)}%` }}
                          title={`Target: ${u.targetQs}/${u.weightQs} Qs (${u.targetAccPct}%)`}
                        />
                      </div>
                      <div className="mon-bp-nums">
                        <strong>{u.projectedQs} / {u.targetQs} Qs</strong>
                        <small>{u.gapQs > 0 ? `Need +${u.gapQs} Qs` : 'Target met'}</small>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Mock Ladder to 150+ */}
            <section className="mon-card">
              <div className="mon-card-head">
                <h3><Flame size={16} /> Score Climb Ladder (110 → 165/200)</h3>
                <span className="muted-text small">Next milestone: <strong>{bp.currentStage.label} ({bp.currentStage.target}/200)</strong></span>
              </div>
              <div className="mon-ladder">
                {bp.mockLadder.map((st) => {
                  const ladderRoute =
                    st.target <= 110
                      ? '/revision?tab=formulas'
                      : st.target >= 165
                      ? '/practice'
                      : '/monitor?tab=extras';
                  return (
                    <Link
                      key={st.target}
                      to={ladderRoute}
                      className={`mon-ladder-step is-link ${st.done ? 'is-done' : bp.currentStage.target === st.target ? 'is-current' : ''}`}
                    >
                      <div className="mon-ladder-score">{st.target}</div>
                      <strong>{st.label}</strong>
                      <small>{st.focus}</small>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* 3-Hour 4-Pass Exam Strategy & Top 5 Traps */}
            <div className="mon-two-col">
              <section className="mon-card">
                <div className="mon-card-head">
                  <h3><Clock size={16} /> 3-Hour Exam Strategy (54 sec / Q)</h3>
                  <Link to="/practice" className="btn btn-secondary btn-sm">
                    Launch Mock <ArrowRight size={13} />
                  </Link>
                </div>
                <div className="mon-pass-list">
                  <div className="mon-pass-item">
                    <strong>Pass 1 · 0–75 min (Direct Theory &amp; Formulas)</strong>
                    <p>Solve ~100 one-step questions at 45s each. Bank 80+ guaranteed marks with zero stress.</p>
                  </div>
                  <div className="mon-pass-item">
                    <strong>Pass 2 · 75–145 min (Standard Numericals)</strong>
                    <p>Solve ~70 core numericals (Circuits, Machines, Power, Control). Skip any problem stuck past 90s.</p>
                  </div>
                  <div className="mon-pass-item">
                    <strong>Pass 3 · 145–170 min (Hard Qs + Smart Guessing)</strong>
                    <p>Attempt remaining ~30 tough Qs using dimensional analysis &amp; elimination. Never leave blanks (no negative marks!).</p>
                  </div>
                  <div className="mon-pass-item">
                    <strong>Pass 4 · 170–180 min (Sign &amp; Unit Sanity Check)</strong>
                    <p>Double-check 10 borderline Qs for kW/MW, line/phase √3, RMS/peak √2 &amp; bubble/click alignment.</p>
                  </div>
                </div>
              </section>

              <section className="mon-card">
                <div className="mon-card-head">
                  <h3><AlertTriangle size={16} /> Top 5 Code 400 Traps That Cost 15–20 Marks</h3>
                  <Link to="/monitor?tab=extras" className="btn btn-secondary btn-sm">
                    Trap Notebook <ArrowRight size={13} />
                  </Link>
                </div>
                <ul className="mon-trap-list">
                  <li><strong>Line vs Phase (√3):</strong> Always check if the 3-phase question asks for V<sub>L</sub> or V<sub>Ph</sub>, Star or Delta power.</li>
                  <li><strong>RMS vs Peak (√2):</strong> Confirm waveform type (sine, half-wave, full-wave) before plugging into power/voltage formulas.</li>
                  <li><strong>Per-Unit Base Change:</strong> Never forget the `(kV_old / kV_new)² × (MVA_new / MVA_old)` scaling step.</li>
                  <li><strong>Control Sign Errors:</strong> Check negative vs positive feedback, Type 0/1/2 error constants &amp; Routh first-column sign changes.</li>
                  <li><strong>Unit Conversions:</strong> Watch mH/µF, rpm vs rad/s (`2πN/60`), kVA vs kW (`cos φ`), and per-phase vs total 3-phase losses.</li>
                </ul>
              </section>
            </div>
          </div>
        );
      })()}

      {/* TAB 1C: 45-DAY TIMETABLE, MOCK POST-MORTEM, TRAP NOTEBOOK & FORMULA FLASHCARDS */}
      {activeTab === 'extras' && (
        <div className="mon-stack">
          <Plan45DayPanel unitRows={analytics.unitRows} examDate={analytics.examDate} />
          <MockPostMortemPanel recentMocks={recentMocks} revision={tick} />
          <TrapNotebookPanel revision={tick} />
          <FormulaFlashcardSprint revision={tick} />
        </div>
      )}

      {/* TAB 2: WHOLE-APP DIAGRAMMATIC PROGRESS */}
      {activeTab === 'progress' && (
        <div className="mon-stack">
          {/* Top Radial Gauges — clickable to each mastery destination */}
          <section className="mon-card">
            <h3>Whole-App Mastery Overview</h3>
            <div className="mon-gauges-row">
              <a href="#unit-breakdown" className="mon-gauge-link">
                <RadialGauge pct={analytics.overallAppPct} color="#2563eb" label="Overall App" sub="Weighted score" />
              </a>
              <Link to="/#units-section" className="mon-gauge-link">
                <RadialGauge pct={analytics.avgSyllabusPct} color="#16a34a" label="Syllabus" sub="All 10 units" />
              </Link>
              <Link to="/unit/6?tab=yct" className="mon-gauge-link">
                <RadialGauge pct={analytics.yctScorePct} color="#7c3aed" label="YCT Practice" sub={`${analytics.totalPracticed} Qs`} />
              </Link>
              <Link to="/revision?tab=yct-notes" className="mon-gauge-link">
                <RadialGauge pct={analytics.notesScorePct} color="#d97706" label="Notes & Caps" sub={`${analytics.notesReadCount} pages`} />
              </Link>
              <Link to="/revision?tab=mistakes&focus=1" className="mon-gauge-link">
                <RadialGauge pct={analytics.mistakesClearedPct} color="#0891b2" label="Mistakes Clear" sub={`${analytics.clearedMistakes} fixed`} />
              </Link>
            </div>
          </section>

          {/* 10-Unit Stacked Diagrammatic Bars */}
          <section id="unit-breakdown" className="mon-card">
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
                  <Link
                    key={d.dateKey}
                    to="/?attView=schedule#office-planner"
                    className="mon-week-col is-link"
                    title={`${d.dateKey}: ${formatMinutesReadable(d.minutes)} — Open schedule`}
                  >
                    <div className="mon-week-val">{d.minutes > 0 ? formatMinutesReadable(d.minutes) : '0m'}</div>
                    <div className="mon-week-bar-wrap">
                      <div
                        className={`mon-week-bar ${d.minutes >= analytics.goalMinutes ? 'met' : ''}`}
                        style={{ height: `${Math.max(3, hPct)}%` }}
                      />
                    </div>
                    <div className="mon-week-day">{d.label}</div>
                  </Link>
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
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    recordBreakTaken();
                    startCountdownSession({
                      id: `eye_break_${Date.now()}`,
                      title: '20-20-20 Eye & Hydration Break',
                      subtitle: 'Look 20 ft away, stretch & drink water',
                      targetMinutes: 3,
                      route: '/monitor?tab=wellbeing'
                    });
                  }}
                >
                  Start 3m Break <ArrowRight size={13} />
                </button>
              </article>
              <article className="mon-sug-card tone-primary">
                <strong>Office-Day Recovery (10 AM–5:45 PM)</strong>
                <p>Never jump into heavy numericals immediately after commuting. Take a 20m wash/tea break first, then do your peak 90m Power/Machines block.</p>
                <Link to="/?attView=today#office-planner" className="btn btn-sm btn-secondary">
                  Adjust Office Timetable <ArrowRight size={13} />
                </Link>
              </article>
              <article className="mon-sug-card tone-amber">
                <strong>Sleep Locks In Formulas</strong>
                <p>7 hours of sleep beats 2 extra hours of late-night cramming for Code 400 memory recall and sign-error prevention.</p>
                <Link to="/?attView=reminders#office-planner" className="btn btn-sm btn-secondary">
                  Notification Schedule <ArrowRight size={13} />
                </Link>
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
