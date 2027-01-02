import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  PlayCircle,
  CheckCircle2,
  BookOpen,
  FileQuestion,
  Target,
  TrendingUp,
  AlertCircle,
  Clock,
  ArrowRight,
  Layers,
  FolderOpen,
  Database,
  Flame,
  Calendar,
  Play,
  CalendarPlus,
  Square,
  Zap
} from 'lucide-react';
import { api } from '../utils/api';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { computeGoalStats, setDailyTarget, setExamDate, buildCountdownStudyPlan } from '../utils/studyGoals';
import { getMistakeSummary } from '../utils/mistakeNotebook';
import { loadExtraDrivePyqs } from '../utils/extraPyqLoader';
import { loadExtraPyqProgress } from '../utils/extraPyqProgress';
import {
  computeUnitSprintStatus,
  extendUnitSprintDays,
  getRunningUnitNumber,
  loadStudyMonitor,
  startUnitSprint,
  stopUnitSprint
} from '../utils/studyMonitor';
import { recordStudyHeartbeat } from '../utils/studyNotifications';
import SmartDailyPlannerCard from '../components/SmartDailyPlannerCard';
import OfficeAttendanceStudyCard from '../components/OfficeAttendanceStudyCard';
import MorningWakeupCard from '../components/MorningWakeupCard';
import PyqTrendHeatmapCard from '../components/PyqTrendHeatmapCard';
import { buildRepeatClusters, buildPyqTrendHeatmap } from '../utils/pyqAnalytics';

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [goalTick, setGoalTick] = useState(0);
  const [sprintTick, setSprintTick] = useState(0);
  const [driveStats, setDriveStats] = useState({ totalMatched: 0, attempted: 0, correct: 0, byUnit: {} });
  const [driveMatchedList, setDriveMatchedList] = useState([]);
  const [launchingWeakDrill, setLaunchingWeakDrill] = useState(false);
  const workspace = useGoogleWorkspace();

  useEffect(() => {
    let active = true;
    const load = () => {
      api.getDashboard()
        .then((res) => {
          if (active) setData(res);
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    const bumpSprint = () => setSprintTick((t) => t + 1);
    const computeDriveStats = () => {
      loadExtraDrivePyqs()
        .then((bank) => {
          if (!active) return;
          const matched = (bank?.questions || []).filter((q) => q && q.inSyllabus !== false);
          const prog = loadExtraPyqProgress();
          const attempts = prog.attempts || {};
          let attempted = 0;
          let correct = 0;
          const byUnit = {};
          for (const q of matched) {
            const u = Number(q.unitNumber || 0);
            if (!byUnit[u]) byUnit[u] = { total: 0, attempted: 0, correct: 0 };
            byUnit[u].total++;
            const att = attempts[q.id];
            if (att) {
              attempted++;
              byUnit[u].attempted++;
              if (att.isCorrect) {
                correct++;
                byUnit[u].correct++;
              }
            }
          }
          setDriveStats({ totalMatched: matched.length, attempted, correct, byUnit });
          setDriveMatchedList(matched);
        })
        .catch(() => {});
    };
    load();
    computeDriveStats();
    window.addEventListener('ae-eee-account-switched', load);
    window.addEventListener('ae-eee-account-switched', computeDriveStats);
    window.addEventListener('ae-eee-syllabus-changed', load);
    window.addEventListener('ae-eee-state-changed', computeDriveStats);
    window.addEventListener('ae-eee-monitor-updated', bumpSprint);
    return () => {
      active = false;
      window.removeEventListener('ae-eee-account-switched', load);
      window.removeEventListener('ae-eee-account-switched', computeDriveStats);
      window.removeEventListener('ae-eee-syllabus-changed', load);
      window.removeEventListener('ae-eee-state-changed', computeDriveStats);
      window.removeEventListener('ae-eee-monitor-updated', bumpSprint);
    };
  }, []);

  useEffect(() => {
    if (!loading && data && location.hash) {
      const targetId = location.hash.slice(1);
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [loading, data, location.hash, location.search]);

  const trendHeatmap = useMemo(() => {
    const unitsList = data?.units || [];
    if (!driveMatchedList.length) return null;
    const driveAttempts = loadExtraPyqProgress().attempts || {};
    const clusters = buildRepeatClusters(driveMatchedList, []);
    return buildPyqTrendHeatmap({
      units: unitsList,
      driveMatched: driveMatchedList,
      driveAttempts,
      repeatClusters: clusters
    });
  }, [data?.units, driveMatchedList, sprintTick, goalTick]);

  if (loading) return <div className="loading-state">Loading dashboard metrics and syllabus progress...</div>;
  if (error) return <div className="error-state">Error loading dashboard: {error}</div>;
  if (!data) return null;

  const { overview, units, strongUnits, weakUnits, recentTopics, continueTopic, dailyProgress, recentMocks } = data;
  const maxDailyQ = Math.max(1, ...dailyProgress.map(d => d.questions_answered || 0));

  const goalStats = computeGoalStats(dailyProgress);
  const mistakeInfo = getMistakeSummary();
  const countdownPlan = buildCountdownStudyPlan(units, goalStats.examDate);

  const submittedTrend = [...(recentMocks || [])]
    .filter((m) => m.status === 'submitted' && m.accuracy_pct !== null && m.accuracy_pct !== undefined)
    .reverse();

  const unitAccuracyRows = (units || []).filter((u) => u.accuracyPct !== null && u.accuracyPct !== undefined);

  const handleGoalChange = (e) => {
    setDailyTarget(Number(e.target.value));
    setGoalTick((t) => t + 1);
  };

  const handleExamDateChange = (e) => {
    setExamDate(e.target.value);
    setGoalTick((t) => t + 1);
  };

  const combinedAttempted = Number(overview.totalAttempted || 0) + driveStats.attempted;
  const combinedCorrect = Number(overview.totalCorrect || 0) + driveStats.correct;
  const combinedAccuracy = combinedAttempted > 0 ? Math.round((combinedCorrect / combinedAttempted) * 100) : null;
  const combinedPyqTotal = Number(overview.totalPaperOccurrences || 0) + driveStats.totalMatched;

  const launchSmartWeakDrill = async () => {
    setLaunchingWeakDrill(true);
    try {
      const targetUnits =
        weakUnits.length > 0
          ? weakUnits.slice(0, 3).map((u) => Number(u.unitNumber))
          : [1, 5, 6, 10]; // High-weightage Code 400 defaults
      const res = await api.createPracticeExam({
        mode: 'mixed',
        unitNumbers: targetUnits,
        count: 20,
        sourceMix: 'all_with_extra_pyq',
        negativeMarking: 0
      });
      navigate(`/exam/${res.attemptId}`);
    } catch {
      navigate('/practice');
    } finally {
      setLaunchingWeakDrill(false);
    }
  };

  return (
    <div className="dashboard-page">
      {/* Hero Banner */}
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-eyebrow">TNPSC / TNEB ASSISTANT ENGINEER • CODE 400 (DEGREE STANDARD)</div>
          <h1>Electrical & Electronics Engineering Preparation Platform</h1>
          <p>
            Master all 10 official Code 400 units ({overview.totalTopics} topics across 200 exam questions) with
            fundamental-to-AE explanations, formula sheets, and {overview.totalPaperOccurrences} verified PYQs from 2024, 2025 & 2026.
          </p>
          <div className="hero-actions">
            {continueTopic ? (
              <Link to={`/topic/${continueTopic.slug}`} className="btn btn-primary btn-lg">
                <PlayCircle size={19} />
                Continue Learning: {continueTopic.title}
              </Link>
            ) : (
              <Link to="/unit/1" className="btn btn-primary btn-lg">
                <PlayCircle size={19} />
                Start Unit I: Electrical Circuits
              </Link>
            )}
            <Link to="/pyq-bank" className="btn btn-secondary btn-lg">
              <FileQuestion size={18} />
              Browse PYQ Bank ({overview.totalPaperOccurrences})
            </Link>
          </div>
        </div>

        <Link to="/monitor?tab=progress" className="hero-progress-card is-link">
          <div className="progress-ring-header">
            <span>Overall Syllabus Completion</span>
            <strong>{overview.completionPct}%</strong>
          </div>
          <div className="progress-bar-lg">
            <div className="progress-bar-fill" style={{ width: `${overview.completionPct}%` }} />
          </div>
          <div className="hero-progress-meta">
            <span><strong>{overview.completedTopics}</strong> Completed</span>
            <span><strong>{overview.remainingTopics}</strong> Remaining</span>
            <span><strong>{overview.totalTopics}</strong> Total Topics</span>
          </div>
        </Link>
      </section>

      {/* Morning 5-Min Wake-Up Drill */}
      <MorningWakeupCard />

      {/* Daily Study Goal & Streak Card */}
      <section id="goal-streak" className="goal-streak-card" data-goal-tick={goalTick}>
        <div className="goal-streak-left">
          <Link to="/pyq-bank?status=unattempted" className={`goal-streak-badge is-link ${goalStats.streak > 0 ? 'lit' : ''}`}>
            <Flame size={20} />
            <div>
              <div className="goal-streak-num">{goalStats.streak} Day{goalStats.streak === 1 ? '' : 's'}</div>
              <div className="goal-streak-sub">Study Streak</div>
            </div>
          </Link>
          <div className="goal-progress-wrap">
            <div className="goal-progress-top">
              <span>
                <strong>{goalStats.todayCount}</strong> / {goalStats.dailyTarget} questions today
                {goalStats.goalMet && <span className="badge badge-green ml-8">Goal Hit</span>}
              </span>
              <select
                className="goal-target-select"
                value={goalStats.dailyTarget}
                onChange={handleGoalChange}
                aria-label="Daily question goal"
              >
                <option value={10}>Target: 10 Qs</option>
                <option value={20}>Target: 20 Qs</option>
                <option value={25}>Target: 25 Qs</option>
                <option value={50}>Target: 50 Qs</option>
                <option value={100}>Target: 100 Qs</option>
              </select>
            </div>
            <div className="progress-bar-lg">
              <div className="progress-bar-fill" style={{ width: `${goalStats.pct}%` }} />
            </div>
          </div>
        </div>

        <div className="goal-streak-right">
          <div className="goal-week-bars" aria-label="Last 7 days activity">
            {goalStats.last7.map((d) => (
              <Link key={d.date} to="/monitor?tab=progress" className="goal-day-col" title={`${d.date}: ${d.answered} Qs`}>
                <div className={`goal-day-dot ${d.goalMet ? 'met' : d.answered > 0 ? 'part' : ''}`} />
                <span>{d.label}</span>
              </Link>
            ))}
          </div>
          <Link to="/revision?tab=mistakes&focus=1" className="btn btn-sm btn-secondary">
            <AlertCircle size={15} />
            {mistakeInfo.due > 0 ? `Review ${mistakeInfo.due} Mistake(s)` : 'Mistake Notebook'}
          </Link>
        </div>
      </section>

      {/* Smart Daily 15-30 Min Revision Planner (Phone-First, Offline-Ready) */}
      <SmartDailyPlannerCard units={units} recentMocks={recentMocks} />

      {/* One-Tap Smart Daily Weak-Area Drill */}
      <section className="dashboard-drive-card" style={{ borderLeft: '4px solid var(--primary)' }}>
        <div className="dashboard-drive-left">
          <div className="dashboard-drive-icons">
            <span className="drive-mini-icon bg-amber"><Zap size={19} /></span>
          </div>
          <div>
            <h3>Smart Daily Weak-Area Drill (20 Qs · Core + 7 Drive PYQs)</h3>
            <p>
              {weakUnits.length > 0
                ? `Targets your lowest-accuracy unit(s): ${weakUnits.slice(0, 3).map((u) => `Unit ${u.romanNumeral} (${u.accuracyPct}%)`).join(', ')}.`
                : 'Targets high-weightage Code 400 units (I, V, VI, X) mixing Core 2024–26 & 7 Drive matched PYQs.'}
              {mistakeInfo.due > 0 ? ` • ${mistakeInfo.due} mistake(s) due in Revision.` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm dashboard-drive-btn"
          disabled={launchingWeakDrill}
          onClick={launchSmartWeakDrill}
        >
          <Play size={14} /> {launchingWeakDrill ? 'Starting...' : 'Start 20-Q Drill'}
        </button>
      </section>

      {/* TNPSC Exam Countdown & Weighted Study Plan */}
      <section className="countdown-card">
        <div className="countdown-head">
          <div className="countdown-head-left">
            <div className="kpi-icon bg-indigo"><Calendar size={20} /></div>
            <div>
              <h3>TNPSC / TNEB AE Exam Countdown &amp; Auto Study Plan</h3>
              <p className="muted-text small">
                {countdownPlan
                  ? countdownPlan.status === 'past'
                    ? 'Selected exam date has passed — update your target date below.'
                    : countdownPlan.totalRemainingTopics > 0
                      ? `${countdownPlan.totalRemainingTopics} syllabus topics left · Target ~${countdownPlan.dailyTopics} topic(s)/day weighted by Code 400 marks.`
                      : 'All syllabus topics completed! Focus on full-length mocks & YCT revision.'
                  : 'Set your target exam date to generate a Code 400 marks-weighted priority schedule.'}
              </p>
            </div>
          </div>
          <div className="countdown-head-right">
            {countdownPlan && countdownPlan.status !== 'past' && (
              <div className="countdown-badge">
                <strong>{countdownPlan.daysLeft}</strong>
                <span>{countdownPlan.daysLeft === 1 ? 'Day Left' : 'Days Left'}</span>
              </div>
            )}
            <label className="countdown-date-label">
              <span>Exam Date</span>
              <input
                type="date"
                className="countdown-input"
                value={goalStats.examDate || ''}
                onChange={handleExamDateChange}
                aria-label="Target exam date"
              />
            </label>
            <Link to="/monitor?tab=extras" className="btn btn-secondary btn-sm">
              45-Day Plan <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {countdownPlan && countdownPlan.plan && countdownPlan.plan.length > 0 && (
          <div className="countdown-plan-grid">
            {countdownPlan.plan.map((item) => (
              <Link
                key={item.unitNumber}
                to={`/unit/${item.unitNumber}`}
                className="countdown-plan-item"
              >
                <div className="countdown-plan-top">
                  <span className="badge badge-blue">Unit {item.romanNumeral}</span>
                  <span className="badge badge-amber">{item.questionWeightage} Qs</span>
                </div>
                <div className="countdown-plan-title">{item.title}</div>
                <div className="countdown-plan-meta">
                  <span>{item.remainingTopics} topics left</span>
                  <strong>~{item.allocatedDays} day{item.allocatedDays === 1 ? '' : 's'}</strong>
                </div>
                <div className="progress-bar-sm">
                  <div className="progress-bar-fill" style={{ width: `${item.completionPct}%` }} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Office Attendance (Non interview Drive folder) & Shift-Smart Study Plan */}
      <OfficeAttendanceStudyCard
        units={units}
        examDate={goalStats.examDate || ''}
        onExamDateChange={handleExamDateChange}
      />

      {/* Primary KPI Grid — all linked to their live destinations */}
      <section className="kpi-grid">
        <a href="#units-section" className="kpi-card is-link">
          <div className="kpi-icon bg-blue"><Layers size={20} /></div>
          <div>
            <div className="kpi-label">Official Syllabus</div>
            <div className="kpi-value">{overview.totalUnits} Units • {overview.totalSyllabusQuestions} Qs</div>
            <div className="kpi-sub">{overview.totalTopics} structured topic pages →</div>
          </div>
        </a>

        <Link to={continueTopic ? `/topic/${continueTopic.slug}` : '/revision?tab=topics'} className="kpi-card is-link">
          <div className="kpi-icon bg-green"><CheckCircle2 size={20} /></div>
          <div>
            <div className="kpi-label">Topic Completion</div>
            <div className="kpi-value">{overview.completedTopics} / {overview.totalTopics}</div>
            <div className="kpi-sub">{overview.remainingTopics} topics remaining →</div>
          </div>
        </Link>

        <Link to="/pyq-bank" className="kpi-card is-link">
          <div className="kpi-icon bg-indigo"><FileQuestion size={20} /></div>
          <div>
            <div className="kpi-label">All Matched PYQs (10 Papers)</div>
            <div className="kpi-value">{combinedPyqTotal.toLocaleString()} Qs</div>
            <div className="kpi-sub">
              Core {overview.totalPaperOccurrences} + 7 Drive {driveStats.totalMatched.toLocaleString()} matched →
            </div>
          </div>
        </Link>

        <Link to="/practice" className="kpi-card is-link">
          <div className="kpi-icon bg-amber"><Target size={20} /></div>
          <div>
            <div className="kpi-label">Combined Attempted &amp; Accuracy</div>
            <div className="kpi-value">
              {combinedAttempted} Qs • {combinedAccuracy !== null ? `${combinedAccuracy}%` : '—'}
            </div>
            <div className="kpi-sub">
              Core {overview.totalAttempted} + Drive {driveStats.attempted} • {combinedCorrect} correct →
            </div>
          </div>
        </Link>
      </section>

      {/* Google Drive Library & Firebase Backup Banner */}
      <section className="dashboard-drive-card">
        <div className="dashboard-drive-left">
          <div className="dashboard-drive-icons">
            <span className="drive-mini-icon bg-blue"><FolderOpen size={19} /></span>
            <span className="drive-mini-icon bg-green"><Database size={19} /></span>
          </div>
          <div>
            <h3>Drive Study Library &amp; Firebase Backup</h3>
            {workspace.isSignedIn ? (
              <p>
                {workspace.store.catalog?.files?.length
                  ? `${workspace.store.catalog.files.length} Drive files · ${(workspace.store.notes || []).length} notes · ${Object.values(workspace.store.readingProgress || {}).filter(p => p.status === 'completed').length} read`
                  : 'Signed in — open the library to scan Drive PDFs or manage backups.'}
                {workspace.backedUpToday
                  ? ' · Backed up to Firebase today'
                  : ' · Firebase backup ready (1× daily auto + manual)'}
              </p>
            ) : (
              <p>
                Connect your Google account to read Drive subject PDFs and keep a daily automatic + manual Firebase backup.
              </p>
            )}
          </div>
        </div>
        <Link to="/library" className="btn btn-primary btn-sm dashboard-drive-btn">
          {workspace.isSignedIn ? 'Open Backup & Library' : 'Connect Google'}
          <ArrowRight size={15} />
        </Link>
      </section>

      {/* Insights Row: Strong/Weak Units, Recently Studied, Daily Progress */}
      <section className="insights-grid">
        {/* Strong & Weak Units */}
        <div className="panel-card">
          <div className="panel-header">
            <h3><TrendingUp size={18} /> Strong &amp; Weak Units</h3>
            <Link to="/monitor?tab=target150" className="btn-link">150+ Blueprint <ArrowRight size={13} /></Link>
          </div>
          {strongUnits.length === 0 && weakUnits.length === 0 ? (
            <div className="empty-mini">
              Attempt PYQs or topic practice questions to unlock unit-wise strength & weakness diagnostics.
            </div>
          ) : (
            <div className="sw-columns">
              <div>
                <div className="sw-heading text-success">Strong Units (≥ 65%)</div>
                {strongUnits.length === 0 ? (
                  <p className="muted-text small">None yet — keep practicing!</p>
                ) : strongUnits.map(u => (
                  <Link key={u.unitNumber} to={`/unit/${u.unitNumber}`} className="sw-item sw-strong">
                    <span>Unit {u.romanNumeral}: {u.title}</span>
                    <strong>{u.accuracyPct}%</strong>
                  </Link>
                ))}
              </div>
              <div>
                <div className="sw-heading text-danger">Needs Attention (&lt; 65%)</div>
                {weakUnits.length === 0 ? (
                  <p className="muted-text small">No weak units detected yet.</p>
                ) : weakUnits.map(u => (
                  <Link key={u.unitNumber} to={`/unit/${u.unitNumber}`} className="sw-item sw-weak">
                    <span>Unit {u.romanNumeral}: {u.title}</span>
                    <strong>{u.accuracyPct}%</strong>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recently Studied Topics */}
        <div className="panel-card">
          <div className="panel-header">
            <h3><Clock size={18} /> Recently Studied Topics</h3>
            <Link to="/revision" className="btn-link">Revision Queue</Link>
          </div>
          {recentTopics.length === 0 ? (
            <div className="empty-mini">
              No topics opened yet. Select any unit below to begin studying Code 400 topics.
            </div>
          ) : (
            <div className="recent-list">
              {recentTopics.map(t => (
                <Link key={t.id} to={`/topic/${t.slug}`} className="recent-item">
                  <div>
                    <div className="recent-unit">Unit {t.romanNumeral} • {t.unit_title}</div>
                    <div className="recent-title">{t.title}</div>
                  </div>
                  <div className="recent-right">
                    {t.completed ? (
                      <span className="badge badge-green">Completed</span>
                    ) : (
                      <span className="badge badge-blue">In Progress</span>
                    )}
                    <ArrowRight size={15} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Daily Study Progress */}
        <div id="daily-progress" className="panel-card">
          <div className="panel-header">
            <h3><BookOpen size={18} /> Daily Study Progress</h3>
            <Link to="/monitor?tab=progress" className="btn-link">Full Analytics <ArrowRight size={13} /></Link>
          </div>
          {dailyProgress.length === 0 ? (
            <div className="empty-mini">
              Your daily questions solved and topics completed will chart here automatically.
            </div>
          ) : (
            <div className="daily-chart">
              {dailyProgress.map(d => {
                const pct = Math.max(8, Math.round(((d.questions_answered || 0) / maxDailyQ) * 100));
                const acc = d.questions_answered > 0 ? Math.round((d.correct_answers / d.questions_answered) * 100) : 0;
                return (
                  <Link
                    key={d.study_date}
                    to="/monitor?tab=progress"
                    className="daily-bar-col"
                    title={`${d.study_date}: ${d.questions_answered} Qs (${acc}% acc), ${d.topics_studied} topics completed`}
                  >
                    <div className="daily-bar-count">{d.questions_answered}</div>
                    <div className="daily-bar-track">
                      <div className="daily-bar-fill" style={{ height: `${pct}%` }} />
                    </div>
                    <div className="daily-bar-date">{d.study_date.slice(5)}</div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 10 Separate Unit Cards — Persistent Start -> Progress + Days Left + Study Fast + Extend */}
      <section id="units-section" className="units-section" data-sprint-tick={sprintTick}>
        <div className="section-header-row">
          <div>
            <h2>Official Code 400 Syllabus — 10 Units (200 Questions)</h2>
            <p className="muted-text">
              Start any 4-day unit sprint—once started it stays open as live Progress with remaining days, study/remaining %, Study Fast pushes, and day extensions if incomplete.
            </p>
          </div>
          <Link to="/monitor?section=sprints" className="btn btn-secondary btn-sm">
            View All Active Sprints <ArrowRight size={13} />
          </Link>
        </div>

        {(() => {
          const monHead = loadStudyMonitor();
          const activeNum = getRunningUnitNumber(monHead);
          const activeSp = activeNum ? computeUnitSprintStatus(monHead.unitSprints?.[activeNum], Date.now()) : null;
          if (!activeNum || !activeSp) return null;
          return (
            <div className="panel-card" style={{ marginBottom: 12, padding: '10px 14px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', borderLeft: '4px solid #2563eb' }}>
              <span style={{ fontSize: 13 }}>
                <strong>Currently Reading: Unit {activeNum}</strong> · Day {activeSp.currentDayNum}/{activeSp.totalDays} ({activeSp.studyPct}% studied). Stop Unit {activeNum} first to start another unit.
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  recordStudyHeartbeat();
                  stopUnitSprint(activeNum);
                }}
                style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
              >
                <Square size={12} fill="currentColor" /> Stop Unit {activeNum}
              </button>
            </div>
          );
        })()}

        <div className="unit-cards-grid">
          {(() => {
            const mon = loadStudyMonitor();
            const runningUnitNum = getRunningUnitNumber(mon);
            return units.map(u => {
              const rawSp = mon.unitSprints?.[u.unitNumber];
              const sp = rawSp ? computeUnitSprintStatus(rawSp, Date.now(), u) : null;
              const blockedByOther = runningUnitNum !== null && runningUnitNum !== Number(u.unitNumber);
              return (
                <article
                  key={u.unitNumber}
                  className={`unit-card ${sp ? `has-sprint is-${sp.urgency}` : ''}`}
                >
                  <Link to={`/unit/${u.unitNumber}`} className="unit-card-main-link">
                    <div className="unit-card-top">
                      <span className="unit-badge">Unit {u.romanNumeral}</span>
                      <span className="weight-badge">{u.questionWeightage} Questions</span>
                    </div>
                    <h3 className="unit-card-title">{u.title}</h3>

                    <div className="unit-card-stats">
                      <span><strong>{u.completedTopics}/{u.totalTopics}</strong> Topics</span>
                      <span><strong>{u.mappedPyqCount}</strong> PYQs</span>
                      <span><strong>{u.practiceCount}</strong> Practice</span>
                    </div>

                    <div className="unit-progress-row">
                      <div className="progress-bar-sm">
                        <div className="progress-bar-fill" style={{ width: `${sp ? sp.studyPct : u.completionPct}%` }} />
                      </div>
                      <span className="unit-pct">{sp ? `${sp.studyPct}%` : `${u.completionPct}%`}</span>
                    </div>
                  </Link>

                  {sp ? (
                    <div className="unit-sprint-footer-box">
                      <div className="unit-sprint-meta-line">
                        <span className={`unit-sprint-badge is-${sp.urgency}`}>
                          {sp.isPaused
                            ? `Paused · Day ${sp.currentDayNum}/${sp.totalDays}${sp.stoppedDateLabel ? ` (${sp.stoppedDateLabel})` : ''}`
                            : `Studied ${sp.studyPct}% · Left ${sp.remainingPct}%`}
                        </span>
                        <span className="unit-sprint-days">
                          {sp.isPaused ? `${sp.studyPct}% done` : sp.remainingDaysLabel}
                        </span>
                      </div>
                      {sp.needsStudyFast && (
                        <div className="unit-sprint-fast-hint">
                          <Zap size={12} /> <strong>Study Fast!</strong> {sp.studyFastMessage}
                        </div>
                      )}
                      <div className="unit-card-footer unit-sprint-actions-row">
                        {!sp.isCompleted && (
                          sp.isPaused ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={blockedByOther}
                              onClick={() => {
                                recordStudyHeartbeat();
                                startUnitSprint(u.unitNumber, 4);
                              }}
                              title={blockedByOther ? `Stop Unit ${runningUnitNum} first to resume this unit` : 'Resume from frozen day'}
                            >
                              <Play size={12} /> {blockedByOther ? `Stop U${runningUnitNum} First` : `Resume D${sp.currentDayNum}`}
                            </button>
                          ) : (
                            <div className="unit-extend-btns">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  recordStudyHeartbeat();
                                  stopUnitSprint(u.unitNumber);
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
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      recordStudyHeartbeat();
                                      extendUnitSprintDays(u.unitNumber, 1);
                                    }}
                                  >
                                    +1d
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      recordStudyHeartbeat();
                                      extendUnitSprintDays(u.unitNumber, 2);
                                    }}
                                  >
                                    +2d
                                  </button>
                                </>
                              )}
                            </div>
                          )
                        )}
                        <Link to={sp.nextTab?.route || `/unit/${u.unitNumber}`} className="open-unit-link">
                          {sp.isCompleted ? 'Revise Unit' : sp.isPaused ? 'Open' : 'Continue'} <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="unit-card-footer">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={blockedByOther}
                        onClick={() => {
                          recordStudyHeartbeat();
                          startUnitSprint(u.unitNumber, 4);
                        }}
                        title={blockedByOther ? `Stop Unit ${runningUnitNum} first to start another unit` : 'Manually start 4-day sprint'}
                      >
                        <Play size={13} /> {blockedByOther ? `Stop U${runningUnitNum} First` : 'Start 4-Day Unit'}
                      </button>
                      <Link to={`/unit/${u.unitNumber}`} className="open-unit-link">
                        Open Unit <ArrowRight size={14} />
                      </Link>
                    </div>
                  )}
                </article>
              );
            });
          })()}
        </div>
      </section>

      {/* Score Trend Chart & Unit Accuracy History */}
      <section className="insights-grid two-col-cards mt-24">
        <div className="panel-card trend-chart-card">
          <div className="panel-header">
            <h3><TrendingUp size={18} /> Mock Exam Score Trend</h3>
            <Link to="/practice" className="btn-link">
              {submittedTrend.length} test{submittedTrend.length === 1 ? '' : 's'} · Practice <ArrowRight size={13} />
            </Link>
          </div>
          {submittedTrend.length === 0 ? (
            <div className="trend-empty">
              Submit a practice test or full mock exam to chart your accuracy and score progression over time.
            </div>
          ) : (() => {
            const w = 520;
            const h = 190;
            const padL = 38;
            const padR = 20;
            const padT = 18;
            const padB = 34;
            const chartW = w - padL - padR;
            const chartH = h - padT - padB;
            const pts = submittedTrend.map((m, idx) => {
              const x = submittedTrend.length === 1 ? padL + chartW / 2 : padL + (idx / (submittedTrend.length - 1)) * chartW;
              const val = Math.max(0, Math.min(100, Number(m.accuracy_pct || 0)));
              const y = padT + (1 - val / 100) * chartH;
              return { id: m.id, x, y, val, label: `#${idx + 1}`, title: m.title, score: `${m.score}/${m.total_questions}` };
            });
            const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
            const areaPath = pts.length > 1
              ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
              : '';
            return (
              <div className="trend-svg-wrap">
                <svg viewBox={`0 0 ${w} ${h}`} className="trend-svg" role="img" aria-label="Mock exam accuracy trend chart">
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padT + (1 - tick / 100) * chartH;
                    return (
                      <g key={tick}>
                        <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--border)" strokeDasharray={tick === 0 ? '' : '3 3'} />
                        <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)">{tick}%</text>
                      </g>
                    );
                  })}
                  <line x1={padL} y1={padT + (1 - 0.65) * chartH} x2={w - padR} y2={padT + (1 - 0.65) * chartH} stroke="#16a34a" strokeWidth="1" strokeDasharray="5 4" opacity="0.55" />
                  <text x={w - padR} y={padT + (1 - 0.65) * chartH - 4} textAnchor="end" fontSize="9.5" fill="#16a34a">65% target</text>
                  {areaPath && <path d={areaPath} fill="var(--primary)" opacity="0.12" />}
                  {pts.length > 1 && <path d={linePath} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
                  {pts.map((p, i) => (
                    <g
                      key={i}
                      style={{ cursor: p.id ? 'pointer' : 'default' }}
                      onClick={() => p.id && navigate(`/exam/${p.id}`)}
                    >
                      <circle cx={p.x} cy={p.y} r="5.5" fill="var(--primary)" stroke="var(--surface)" strokeWidth="2">
                        <title>{`${p.title}: ${p.score} (${p.val}%) — Click to view analysis`}</title>
                      </circle>
                      <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--text)">{Math.round(p.val)}%</text>
                      <text x={p.x} y={h - 10} textAnchor="middle" fontSize="10" fill="var(--text-muted)">{p.label}</text>
                    </g>
                  ))}
                </svg>
              </div>
            );
          })()}
        </div>

        <div className="panel-card trend-chart-card">
          <div className="panel-header">
            <h3><Target size={18} /> Unit Accuracy History</h3>
            <Link to="/monitor?tab=target150" className="btn-link">
              {unitAccuracyRows.length}/10 units · Blueprint <ArrowRight size={13} />
            </Link>
          </div>
          {unitAccuracyRows.length === 0 ? (
            <div className="trend-empty">
              Attempt unit quizzes, PYQs, or mock exams to track accuracy across all 10 Code 400 units.
            </div>
          ) : (
            <div className="unit-acc-bars">
              {unitAccuracyRows.map((u) => {
                const pct = Math.max(0, Math.min(100, Number(u.accuracyPct || 0)));
                const tone = pct >= 70 ? 'good' : pct >= 50 ? 'mid' : 'low';
                return (
                  <Link key={u.unitNumber} to={`/unit/${u.unitNumber}`} className="unit-acc-row">
                    <div className="unit-acc-label">
                      <span><strong>U{u.romanNumeral}</strong> · {u.title}</span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="unit-acc-track">
                      <div className={`unit-acc-fill is-${tone}`} style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Topic Repeat-Frequency & Exam Trend Heatmap + Adaptive Score Boosters */}
      {trendHeatmap && <PyqTrendHeatmapCard heatmap={trendHeatmap} />}

      {/* Recent Mock Tests */}
      {recentMocks.length > 0 && (
        <section className="panel-card mt-24">
          <div className="panel-header">
            <h3><AlertCircle size={18} /> Recent Practice & Mock Test History</h3>
            <Link to="/practice" className="btn-link">All Tests</Link>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test Title</th>
                  <th>Questions</th>
                  <th>Status</th>
                  <th>Score / Accuracy</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentMocks.slice(0, 5).map(m => (
                  <tr key={m.id}>
                    <td>{m.title}</td>
                    <td>{m.total_questions}</td>
                    <td>
                      <span className={`badge ${m.status === 'submitted' ? 'badge-green' : 'badge-amber'}`}>
                        {m.status === 'submitted' ? 'Submitted' : 'In Progress'}
                      </span>
                    </td>
                    <td>{m.status === 'submitted' ? `${m.score}/${m.total_questions} (${m.accuracy_pct}%)` : 'Resume available'}</td>
                    <td>
                      <Link to={`/exam/${m.id}`} className="btn-link">
                        {m.status === 'submitted' ? 'View Analysis' : 'Resume Exam'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
