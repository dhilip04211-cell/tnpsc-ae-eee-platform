import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Circle,
  Bookmark,
  RotateCcw,
  FileQuestion,
  BookOpen,
  ArrowRight,
  ClipboardCheck,
  Sigma,
  Film,
  PlayCircle
} from 'lucide-react';
import { api } from '../utils/api';

export default function UnitPage() {
  const { unitNumber } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getUnit(unitNumber, search)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [unitNumber, search]);

  const startUnitPractice = async () => {
    try {
      const res = await api.createPracticeExam({
        mode: 'unit',
        unitNumber: Number(unitNumber),
        count: data?.unit?.questionWeightage || 25,
        sourceMix: 'mixed'
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (e) {
      alert(e.message);
    }
  };

  if (loading && !data) return <div className="loading-state">Loading Unit {unitNumber} syllabus...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!data) return null;

  const { unit, topics } = data;
  const isElectricMachines = Number(unit.unitNumber) === 5;

  return (
    <div className="unit-page">
      <div className="unit-header-card">
        <div className="unit-header-top">
          <div>
            <div className="unit-eyebrow">OFFICIAL TNPSC CODE 400 SYLLABUS</div>
            <h1>Unit {unit.romanNumeral} – {unit.title}</h1>
          </div>
          <div className="unit-header-actions">
            <span className="weight-pill-lg">{unit.questionWeightage} Questions Weightage</span>
            {isElectricMachines && (
              <Link to="/unit/5/animated-videos" className="btn btn-video-cta">
                <Film size={17} /> Animated Videos
              </Link>
            )}
            <button type="button" className="btn btn-primary" onClick={startUnitPractice}>
              <ClipboardCheck size={17} /> Practice Unit {unit.romanNumeral}
            </button>
          </div>
        </div>

        <div className="official-syllabus-box">
          <div className="official-syllabus-label">Complete Official Syllabus Text (Verbatim):</div>
          <p>{unit.officialSyllabusText}</p>
        </div>

        <div className="unit-progress-summary">
          <div className="progress-meta-line">
            <span><strong>{unit.completedTopics}</strong> of <strong>{unit.totalTopics}</strong> Topics Completed</span>
            <strong>{unit.completionPct}%</strong>
          </div>
          <div className="progress-bar-lg">
            <div className="progress-bar-fill" style={{ width: `${unit.completionPct}%` }} />
          </div>
        </div>
      </div>

      {/* Unit V Exclusive Menu Switcher */}
      {isElectricMachines && (
        <div className="unit-subnav-bar" role="tablist" aria-label="Unit V menus">
          <span className="unit-subnav-tab active" role="tab" aria-selected="true">
            <BookOpen size={16} />
            <span>Syllabus Topics</span>
            <span className="unit-subnav-count">{unit.totalTopics}</span>
          </span>
          <Link to="/unit/5/animated-videos" className="unit-subnav-tab" role="tab" aria-selected="false">
            <Film size={16} />
            <span>Animated Videos</span>
            <span className="unit-subnav-tag">Tamil · Thanglish + English</span>
          </Link>
        </div>
      )}

      {/* Search within unit */}
      <div className="unit-toolbar">
        <div className="search-input-wrap">
          <Search size={17} />
          <input
            type="text"
            placeholder={`Search topics and subtopics inside Unit ${unit.romanNumeral}...`}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Link to={`/pyq-bank?unit=${unit.unitNumber}`} className="btn btn-secondary">
          <FileQuestion size={16} /> View All Unit {unit.romanNumeral} PYQs
        </Link>
      </div>

      {/* Topic Cards List */}
      <div className="topics-list">
        {topics.length === 0 ? (
          <div className="empty-state">No topics matched "{search}" inside Unit {unit.romanNumeral}.</div>
        ) : (
          topics.map((t, idx) => (
            <div key={t.id} className={`topic-row-card ${t.completed ? 'topic-completed' : ''}`}>
              <div className="topic-row-main">
                <div className="topic-status-icon">
                  {t.completed ? (
                    <CheckCircle2 size={22} className="text-success" />
                  ) : (
                    <Circle size={22} className="muted-icon" />
                  )}
                </div>

                <div className="topic-row-body">
                  <div className="topic-title-line">
                    <span className="topic-num">Topic {unit.romanNumeral}.{idx + 1}</span>
                    <Link to={`/topic/${t.slug}`} className="topic-title-link">
                      {t.title}
                    </Link>
                    {t.bookmarked && <Bookmark size={15} className="text-amber" fill="currentColor" />}
                    {t.needsRevision && <RotateCcw size={15} className="text-primary" />}
                  </div>

                  <div className="topic-official-phrase">
                    Syllabus Ref: <em>{t.officialPhrase}</em>
                  </div>

                  <div className="subtopic-pills">
                    {t.subtopics.map(st => (
                      <span key={st.id} className="subtopic-pill">{st.title}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="topic-row-metrics">
                <div className="metric-chip">
                  <FileQuestion size={14} />
                  <span>{t.pyqCount} PYQs</span>
                </div>
                <div className="metric-chip">
                  <BookOpen size={14} />
                  <span>{t.practiceCount} Practice</span>
                </div>
                <div className="metric-chip">
                  <Sigma size={14} />
                  <span>{t.formulaCount} Formulas</span>
                </div>
                <div className="metric-chip">
                  <span>
                    Perf: {t.accuracyPct !== null ? `${t.accuracyPct}% (${t.correctCount}/${t.attemptedCount})` : '—'}
                  </span>
                </div>
                {isElectricMachines && (
                  <Link
                    to={`/unit/5/animated-videos/${t.slug}`}
                    className="btn btn-video-chip btn-sm"
                    title="Watch Animated Video (Tamil + English)"
                  >
                    <PlayCircle size={14} /> Watch Video
                  </Link>
                )}
                <Link to={`/topic/${t.slug}`} className="btn btn-primary btn-sm">
                  Study Topic <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
