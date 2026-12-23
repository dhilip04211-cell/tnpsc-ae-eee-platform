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
  FileSpreadsheet
} from 'lucide-react';
import { api } from '../utils/api';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const workspace = useGoogleWorkspace();

  useEffect(() => {
    api.getDashboard()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-state">Loading dashboard metrics and syllabus progress...</div>;
  if (error) return <div className="error-state">Error loading dashboard: {error}</div>;
  if (!data) return null;

  const { overview, units, strongUnits, weakUnits, recentTopics, continueTopic, dailyProgress, recentMocks } = data;
  const maxDailyQ = Math.max(1, ...dailyProgress.map(d => d.questions_answered || 0));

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

      {/* Google Drive Library & Google Sheets Sync Banner */}
      <section className="dashboard-drive-card">
        <div className="dashboard-drive-left">
          <div className="dashboard-drive-icons">
            <span className="drive-mini-icon bg-blue"><FolderOpen size={19} /></span>
            <span className="drive-mini-icon bg-green"><FileSpreadsheet size={19} /></span>
          </div>
          <div>
            <h3>Drive Study Library &amp; Google Sheets Sync</h3>
            {workspace.isAuthenticated ? (
              <p>
                {workspace.store.catalog?.files?.length
                  ? `${workspace.store.catalog.files.length} Drive files · ${(workspace.store.notes || []).length} notes · ${Object.values(workspace.store.readingProgress || {}).filter(p => p.status === 'completed').length} read`
                  : 'Connected to Google — open the library to scan your subject folders and PDFs.'}
                {workspace.store.spreadsheetId ? ' · Synced to Google Sheets' : ' · Link a Sheet to auto-save'}
              </p>
            ) : (
              <p>
                Connect your Google account to read Drive subject PDFs in-app and save all reads, notes, and local progress to Google Sheets.
              </p>
            )}
          </div>
        </div>
        <Link to="/library" className="btn btn-primary btn-sm dashboard-drive-btn">
          {workspace.isAuthenticated ? 'Open Library' : 'Connect Google'}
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
                {recentMocks.map(m => (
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
