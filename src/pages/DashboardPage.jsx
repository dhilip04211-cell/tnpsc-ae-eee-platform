import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Calendar
} from 'lucide-react';
import { api } from '../utils/api';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { computeGoalStats, setDailyTarget, setExamDate, buildCountdownStudyPlan } from '../utils/studyGoals';
import { getMistakeSummary } from '../utils/mistakeNotebook';
import SmartDailyPlannerCard from '../components/SmartDailyPlannerCard';
import OfficeAttendanceStudyCard from '../components/OfficeAttendanceStudyCard';
import MorningWakeupCard from '../components/MorningWakeupCard';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [goalTick, setGoalTick] = useState(0);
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
    load();
    window.addEventListener('ae-eee-account-switched', load);
    return () => {
      active = false;
      window.removeEventListener('ae-eee-account-switched', load);
    };
  }, []);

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

        <div className="hero-progress-card">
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
        </div>
      </section>

      {/* Morning 5-Min Wake-Up Drill */}
      <MorningWakeupCard />

      {/* Daily Study Goal & Streak Card */}
      <section className="goal-streak-card" data-goal-tick={goalTick}>
        <div className="goal-streak-left">
          <div className={`goal-streak-badge ${goalStats.streak > 0 ? 'lit' : ''}`}>
            <Flame size={20} />
            <div>
              <div className="goal-streak-num">{goalStats.streak} Day{goalStats.streak === 1 ? '' : 's'}</div>
              <div className="goal-streak-sub">Study Streak</div>
            </div>
          </div>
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
              <div key={d.date} className="goal-day-col" title={`${d.date}: ${d.answered} Qs`}>
                <div className={`goal-day-dot ${d.goalMet ? 'met' : d.answered > 0 ? 'part' : ''}`} />
                <span>{d.label}</span>
              </div>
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

      {/* Primary KPI Grid */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon bg-blue"><Layers size={20} /></div>
          <div>
            <div className="kpi-label">Official Syllabus</div>
            <div className="kpi-value">{overview.totalUnits} Units • {overview.totalSyllabusQuestions} Qs</div>
            <div className="kpi-sub">{overview.totalTopics} structured topic pages</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon bg-green"><CheckCircle2 size={20} /></div>
          <div>
            <div className="kpi-label">Topic Completion</div>
            <div className="kpi-value">{overview.completedTopics} / {overview.totalTopics}</div>
            <div className="kpi-sub">{overview.remainingTopics} topics remaining</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon bg-indigo"><FileQuestion size={20} /></div>
          <div>
            <div className="kpi-label">Verified PYQs Available</div>
            <div className="kpi-value">{overview.totalPaperOccurrences} Papers Qs</div>
            <div className="kpi-sub">
              {overview.pyqByYear.map(y => `${y.year}: ${y.count}`).join(' • ')} ({overview.totalUniquePyqs} unique)
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon bg-amber"><Target size={20} /></div>
          <div>
            <div className="kpi-label">Practice Attempted & Accuracy</div>
            <div className="kpi-value">
              {overview.totalAttempted} Qs • {overview.overallAccuracy !== null ? `${overview.overallAccuracy}%` : '—'}
            </div>
            <div className="kpi-sub">
              {overview.totalCorrect} correct • +{overview.totalPracticeBank} generated Qs
            </div>
          </div>
        </div>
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
            <h3><TrendingUp size={18} /> Strong & Weak Units</h3>
            <span className="muted-text">Based on question accuracy</span>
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
        <div className="panel-card">
          <div className="panel-header">
            <h3><BookOpen size={18} /> Daily Study Progress</h3>
            <span className="muted-text">Last 14 active days</span>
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
                  <div key={d.study_date} className="daily-bar-col" title={`${d.study_date}: ${d.questions_answered} Qs (${acc}% acc), ${d.topics_studied} topics completed`}>
                    <div className="daily-bar-count">{d.questions_answered}</div>
                    <div className="daily-bar-track">
                      <div className="daily-bar-fill" style={{ height: `${pct}%` }} />
                    </div>
                    <div className="daily-bar-date">{d.study_date.slice(5)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 10 Separate Unit Cards */}
      <section className="units-section">
        <div className="section-header-row">
          <div>
            <h2>Official Code 400 Syllabus — 10 Units (200 Questions)</h2>
            <p className="muted-text">Select any unit to explore its full official syllabus, individual topic learning pages, and mapped PYQs.</p>
          </div>
        </div>

        <div className="unit-cards-grid">
          {units.map(u => (
            <Link key={u.unitNumber} to={`/unit/${u.unitNumber}`} className="unit-card">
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
                  <div className="progress-bar-fill" style={{ width: `${u.completionPct}%` }} />
                </div>
                <span className="unit-pct">{u.completionPct}%</span>
              </div>

              <div className="unit-card-footer">
                <span>
                  {u.accuracyPct !== null ? `Accuracy: ${u.accuracyPct}%` : 'Not attempted yet'}
                </span>
                <span className="open-unit-link">
                  Open Unit <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Score Trend Chart & Unit Accuracy History */}
      <section className="insights-grid two-col-cards mt-24">
        <div className="panel-card trend-chart-card">
          <div className="panel-header">
            <h3><TrendingUp size={18} /> Mock Exam Score Trend</h3>
            <span className="muted-text">{submittedTrend.length} submitted test{submittedTrend.length === 1 ? '' : 's'}</span>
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
              return { x, y, val, label: `#${idx + 1}`, title: m.title, score: `${m.score}/${m.total_questions}` };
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
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="5" fill="var(--primary)" stroke="var(--surface)" strokeWidth="2">
                        <title>{`${p.title}: ${p.score} (${p.val}%)`}</title>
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
            <span className="muted-text">{unitAccuracyRows.length}/10 units attempted</span>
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
