import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Bookmark,
  RotateCcw,
  Play,
  ArrowLeft,
  ArrowRight,
  Sigma,
  Lightbulb,
  AlertTriangle,
  BookOpen,
  FileQuestion,
  Sparkles,
  Languages,
  RefreshCw
} from 'lucide-react';
import { api } from '../utils/api';
import MathText, { FormulaBlock } from '../components/MathText';
import PyqCard from '../components/PyqCard';
import DiagramRenderer from '../components/DiagramRenderer';
import { TeacherExplainBox } from '../components/TeacherExplanationView.jsx';

export default function TopicPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [yearFilter, setYearFilter] = useState('all');
  const [showTamil, setShowTamil] = useState(true);
  const [practiceSet, setPracticeSet] = useState(null);
  const [practiceAnswers, setPracticeAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const studyStartRef = useRef(Date.now());

  const loadTopic = (yr = yearFilter) => {
    setLoading(true);
    setError('');
    api.getTopic(slug, yr === 'all' ? '' : yr)
      .then(d => {
        setData(d);
        setPracticeSet(null);
        setPracticeAnswers({});
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    studyStartRef.current = Date.now();
    loadTopic('all');
    setYearFilter('all');

    return () => {
      const elapsedSec = Math.round((Date.now() - studyStartRef.current) / 1000);
      if (elapsedSec >= 5) {
        api.updateTopicProgress(slug, { addStudySeconds: Math.min(elapsedSec, 3600) }).catch(() => {});
      }
    };
  }, [slug]);

  const handleYearChange = (yr) => {
    setYearFilter(yr);
    api.getTopic(slug, yr === 'all' ? '' : yr).then(setData).catch(() => {});
  };

  const toggleProgress = async (field) => {
    if (!data) return;
    const nextVal = !data.progress[field];
    const updated = await api.updateTopicProgress(slug, { [field]: nextVal });
    setData(prev => ({ ...prev, progress: updated }));
  };

  const toggleFormulaBookmark = async (formulaId) => {
    const res = await api.toggleBookmark('formula', formulaId);
    setData(prev => ({
      ...prev,
      formulas: prev.formulas.map(f => (f.id === formulaId ? { ...f, bookmarked: res.active } : f))
    }));
  };

  const toggleFormulaRevision = async (formulaId) => {
    const res = await api.toggleRevision('formula', formulaId);
    setData(prev => ({
      ...prev,
      formulas: prev.formulas.map(f => (f.id === formulaId ? { ...f, inRevision: res.active } : f))
    }));
  };

  const handleStartPractice = async () => {
    const res = await api.generateTopicPractice(slug, 15);
    setPracticeSet(res.questions || []);
    setPracticeAnswers({});
  };

  const handlePracticeOption = async (q, optKey) => {
    const key = `${q.kind}-${q.id}`;
    if (practiceAnswers[key]) return;
    const res = await api.submitAttempt({
      questionKind: q.kind,
      questionId: q.id,
      selectedOption: optKey,
      practiceMode: 'topic_inline'
    });
    setPracticeAnswers(prev => ({
      ...prev,
      [key]: { selected: optKey, ...res }
    }));
  };

  if (loading && !data) return <div className="loading-state">Loading topic learning module...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!data) return null;

  const { topic, subtopics, progress, explanation, formulas, pyqs, practiceCount, prevTopic, nextTopic } = data;

  const practiceStats = practiceSet
    ? {
        total: practiceSet.length,
        answered: Object.keys(practiceAnswers).length,
        correct: Object.values(practiceAnswers).filter(a => a.isCorrect).length
      }
    : null;

  return (
    <div className="topic-page">
      {/* Top Breadcrumb & Action Bar */}
      <div className="topic-breadcrumb">
        <Link to={`/unit/${topic.unitNumber}`} className="btn-link">
          <ArrowLeft size={15} /> Back to Unit {topic.romanNumeral}: {topic.unitTitle}
        </Link>
        <div className="topic-quick-jumps">
          <a href="#section-concept">Concept</a>
          <a href="#section-formulas">Formulas ({formulas.length})</a>
          <a href="#section-exam-points">Exam Points</a>
          <a href="#section-pyqs">PYQs ({pyqs.length})</a>
          <a href="#section-practice">Practice</a>
        </div>
      </div>

      {/* Topic Header */}
      <header className="topic-hero-card">
        <div className="topic-hero-top">
          <div>
            <div className="unit-eyebrow">
              UNIT {topic.romanNumeral} • {topic.unitTitle.toUpperCase()} ({topic.questionWeightage} EXAM Qs)
            </div>
            <h1>{topic.title}</h1>
            <div className="official-phrase-tag">
              Official Syllabus Mapping: <strong>{topic.officialPhrase}</strong>
            </div>
          </div>

          <div className="topic-status-badges">
            {progress.completed ? (
              <span className="badge badge-green"><CheckCircle2 size={14} /> Completed</span>
            ) : (
              <span className="badge badge-blue">Studying (Not Marked Complete)</span>
            )}
          </div>
        </div>

        <div className="subtopic-pills mt-12">
          {subtopics.map(st => (
            <span key={st.id} className="subtopic-pill">{st.title}</span>
          ))}
        </div>

        {/* Sticky / Quick Action Strip */}
        <div className="topic-action-bar">
          <button
            type="button"
            className={`btn ${progress.completed ? 'btn-success' : 'btn-primary'}`}
            onClick={() => toggleProgress('completed')}
          >
            <CheckCircle2 size={17} />
            {progress.completed ? 'Completed (Click to Unmark)' : 'Mark Topic Completed'}
          </button>

          <button
            type="button"
            className={`btn ${progress.bookmarked ? 'btn-amber-active' : 'btn-secondary'}`}
            onClick={() => toggleProgress('bookmarked')}
          >
            <Bookmark size={16} fill={progress.bookmarked ? 'currentColor' : 'none'} />
            {progress.bookmarked ? 'Bookmarked' : 'Bookmark Topic'}
          </button>

          <button
            type="button"
            className={`btn ${progress.needsRevision ? 'btn-indigo-active' : 'btn-secondary'}`}
            onClick={() => toggleProgress('needsRevision')}
          >
            <RotateCcw size={16} />
            {progress.needsRevision ? 'In Revision List' : 'Add to Revision'}
          </button>

          <a href="#section-practice" onClick={handleStartPractice} className="btn btn-secondary">
            <Play size={16} /> Practice Now ({pyqs.length + practiceCount} Qs)
          </a>
        </div>
      </header>

      {/* SECTION A: CONCEPT EXPLANATION */}
      <section id="section-concept" className="learning-section">
        <div className="section-title-bar">
          <h2><BookOpen size={20} /> A. Concept Explanation (Fundamentals → AE Code 400 Level)</h2>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowTamil(s => !s)}>
            <Languages size={15} /> {showTamil ? 'Hide Tamil Notes' : 'Show Tamil Notes'}
          </button>
        </div>

        {explanation ? (
          <div className="concept-stack">
            <div className="concept-block">
              <h3>Overview & Core Principles</h3>
              <MathText text={explanation.conceptOverview} />
            </div>

            <div className="concept-block">
              <h3>Step-by-Step Analysis (Basic to AE Exam Level)</h3>
              <MathText text={explanation.fundamentalsToAe} />
            </div>

            {showTamil && explanation.tamilExplanation && (
              <div className="tamil-callout">
                <div className="tamil-callout-header">
                  <Languages size={17} />
                  <strong>தமிழ் விளக்கம் (Tamil Technical Concept Aid)</strong>
                </div>
                <MathText text={explanation.tamilExplanation} />
              </div>
            )}

            <div className="two-col-cards">
              <div className="concept-block">
                <h3>Working Principles</h3>
                <MathText text={explanation.workingPrinciples} />
              </div>
              <div className="concept-block">
                <h3>Engineering & Utility Applications</h3>
                <MathText text={explanation.applications} />
              </div>
            </div>

            {/* Diagrams / Circuits / Graphs */}
            {explanation.diagrams?.length > 0 && (
              <div className="diagrams-grid">
                {explanation.diagrams.map((d, idx) => (
                  <DiagramRenderer key={idx} diagram={d} />
                ))}
              </div>
            )}

            {/* Comparisons & Differences */}
            {explanation.comparisons?.length > 0 && (
              <div className="concept-block">
                <h3>Important Comparisons & Differences</h3>
                {explanation.comparisons.map((cmp, idx) => (
                  <div key={idx} className="comparison-wrap">
                    {cmp.title && <h4>{cmp.title}</h4>}
                    <div className="table-scroll">
                      <table className="data-table">
                        <thead>
                          <tr>
                            {cmp.headers.map((h, hi) => <th key={hi}>{h}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {cmp.rows.map((r, ri) => (
                            <tr key={ri}>
                              {r.map((cell, ci) => (
                                <td key={ci}><MathText text={cell} /></td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="empty-state">Concept explanation is being prepared for this topic.</div>
        )}
      </section>

      {/* SECTION B: IMPORTANT FORMULAS & SOLVED NUMERICALS */}
      <section id="section-formulas" className="learning-section">
        <div className="section-title-bar">
          <h2><Sigma size={20} /> B. Important Formulas, Units, Shortcuts & Solved Examples</h2>
        </div>

        {formulas.length === 0 ? (
          <div className="empty-mini">No standalone formula cards added yet for this topic.</div>
        ) : (
          <div className="formulas-grid">
            {formulas.map(f => (
              <div key={f.id} className={`formula-card ${f.isHighYield ? 'formula-high-yield' : ''}`}>
                <div className="formula-card-top">
                  <div>
                    {f.isHighYield && <span className="badge badge-amber">Frequently Tested</span>}
                    <h4>{f.title}</h4>
                  </div>
                  <div className="formula-actions">
                    <button
                      type="button"
                      className={`icon-btn ${f.bookmarked ? 'active-amber' : ''}`}
                      onClick={() => toggleFormulaBookmark(f.id)}
                      title="Bookmark Formula"
                    >
                      <Bookmark size={15} fill={f.bookmarked ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${f.inRevision ? 'active-blue' : ''}`}
                      onClick={() => toggleFormulaRevision(f.id)}
                      title="Add Formula to Revision"
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </div>

                <div className="formula-display-box">
                  <FormulaBlock latex={f.formulaLatex} />
                </div>

                {f.symbols?.length > 0 && (
                  <div className="formula-symbols">
                    {f.symbols.map((s, idx) => (
                      <div key={idx} className="symbol-row">
                        <span className="sym-badge"><MathText text={`$${s.symbol}$`} /></span>
                        <span className="sym-desc">{s.meaning}</span>
                        {s.unit && <span className="sym-unit">[{s.unit}]</span>}
                      </div>
                    ))}
                  </div>
                )}

                {f.unitsNote && <div className="formula-note"><strong>Units Check:</strong> {f.unitsNote}</div>}
                {f.shortcutTip && <div className="formula-shortcut"><strong>Shortcut / Exam Tip:</strong> <MathText text={f.shortcutTip} /></div>}
              </div>
            ))}
          </div>
        )}

        {explanation?.solvedExamples?.length > 0 && (
          <div className="solved-examples-wrap">
            <h3>Solved Numerical & Conceptual Examples</h3>
            {explanation.solvedExamples.map((ex, idx) => (
              <div key={idx} className="solved-example-card">
                <div className="solved-q">
                  <span className="badge badge-blue">Example {idx + 1}</span>
                  <MathText text={ex.problem} />
                </div>
                <div className="solved-sol">
                  <strong>Step-by-Step Solution:</strong>
                  <MathText text={ex.solution} />
                </div>
                {ex.answer && (
                  <div className="solved-ans">
                    <strong>Final Answer:</strong> <MathText text={ex.answer} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION C: IMPORTANT EXAM POINTS */}
      <section id="section-exam-points" className="learning-section">
        <div className="section-title-bar">
          <h2><Lightbulb size={20} /> C. Important Exam Points & Common Mistakes (Code 400)</h2>
        </div>

        <div className="two-col-cards">
          <div className="exam-points-card">
            <h3><Sparkles size={17} /> High-Priority Facts & Concepts</h3>
            <ul className="points-list">
              {(explanation?.examPoints || []).map((pt, i) => (
                <li key={i}><MathText text={pt} /></li>
              ))}
            </ul>
          </div>

          <div className="mistakes-card">
            <h3><AlertTriangle size={17} /> Frequently Confused Concepts & Pitfalls</h3>
            <ul className="points-list">
              {(explanation?.commonMistakes || []).map((m, i) => (
                <li key={i}><MathText text={m} /></li>
              ))}
            </ul>
          </div>
        </div>

        {explanation?.quickRevisionNotes && (
          <div className="quick-rev-box">
            <strong>Quick Revision Summary:</strong>
            <MathText text={explanation.quickRevisionNotes} />
          </div>
        )}
      </section>

      {/* SECTION D: RELATED PREVIOUS-YEAR QUESTIONS */}
      <section id="section-pyqs" className="learning-section">
        <div className="section-title-bar">
          <h2><FileQuestion size={20} /> D. Related Previous-Year Questions (2024, 2025, 2026)</h2>
          <div className="year-filter-tabs">
            {['all', '2024', '2025', '2026'].map(yr => (
              <button
                key={yr}
                type="button"
                className={`filter-tab ${yearFilter === yr ? 'active' : ''}`}
                onClick={() => handleYearChange(yr)}
              >
                {yr === 'all' ? 'All Years' : yr}
              </button>
            ))}
          </div>
        </div>

        {pyqs.length === 0 ? (
          <div className="empty-mini">
            No PYQs matched this year filter for "{topic.title}". Switch to "All Years" or try Topic Practice below!
          </div>
        ) : (
          <div className="pyq-list">
            {pyqs.map((pyq, i) => (
              <PyqCard key={pyq.id} pyq={pyq} indexLabel={`PYQ #${i + 1}`} />
            ))}
          </div>
        )}
      </section>

      {/* SECTION E: TOPIC PRACTICE */}
      <section id="section-practice" className="learning-section">
        <div className="section-title-bar">
          <h2><Play size={20} /> E. Topic Practice Set (PYQs + Unattempted + Generated Syllabus Questions)</h2>
          <div className="practice-cta-group">
            <button type="button" className="btn btn-primary" onClick={handleStartPractice}>
              {practiceSet ? <><RefreshCw size={15} /> Practice Again</> : <><Play size={15} /> Practice Now</>}
            </button>
          </div>
        </div>

        {!practiceSet ? (
          <div className="practice-launch-box">
            <p>
              Click <strong>Practice Now</strong> to generate a mixed topic drill prioritizing previously incorrect
              questions, unattempted original PYQs, and clearly labelled newly generated Code 400 syllabus questions.
            </p>
          </div>
        ) : (
          <div className="practice-session-box">
            <div className="practice-scoreboard">
              <span>Answered: <strong>{practiceStats.answered} / {practiceStats.total}</strong></span>
              <span>Score: <strong>{practiceStats.correct}</strong></span>
              <span>
                Accuracy: <strong>
                  {practiceStats.answered > 0
                    ? `${Math.round((practiceStats.correct / practiceStats.answered) * 100)}%`
                    : '—'}
                </strong>
              </span>
            </div>

            <div className="pyq-list">
              {practiceSet.map((q, idx) => {
                const key = `${q.kind}-${q.id}`;
                const ans = practiceAnswers[key];
                const optionKeys = ['A', 'B', 'C', 'D'];
                return (
                  <div key={key} className="pyq-card">
                    <div className="pyq-card-header">
                      <div className="pyq-meta-left">
                        <span className="q-index-pill">Q{idx + 1}</span>
                        <span className={`badge ${q.kind === 'pyq' ? 'badge-blue' : 'badge-purple'}`}>
                          {q.kind === 'pyq' ? 'Original PYQ' : 'Generated Syllabus Practice (New)'}
                        </span>
                        <span className="badge badge-gray">{q.selectionReason}</span>
                      </div>
                    </div>

                    <div className="pyq-question-body">
                      <MathText text={q.questionText} />
                    </div>

                    <div className="pyq-options-grid">
                      {optionKeys.map(ok => {
                        const isSel = ans?.selected === ok;
                        const isRight = ans && q.verifiedAnswer === ok;
                        const isWrong = ans && isSel && q.verifiedAnswer !== ok;
                        let cls = 'option-btn';
                        if (isRight) cls += ' option-correct';
                        else if (isWrong) cls += ' option-wrong';
                        return (
                          <button
                            key={ok}
                            type="button"
                            className={cls}
                            onClick={() => handlePracticeOption(q, ok)}
                            disabled={Boolean(ans)}
                          >
                            <span className="option-key">{ok}</span>
                            <span className="option-text"><MathText text={q.options[ok]} /></span>
                          </button>
                        );
                      })}
                    </div>

                    {ans && (
                      <div className="pyq-solution-box">
                        <div className="solution-header">
                          <span>
                            <strong>Verified Answer:</strong> Option ({q.verifiedAnswer})
                          </span>
                          <span className={ans.isCorrect ? 'status-pass' : 'status-fail'}>
                            {ans.isCorrect ? 'Correct!' : 'Incorrect'}
                          </span>
                        </div>
                        <MathText text={q.explanation} />
                        <TeacherExplainBox
                          q={{
                            id: `topic-prac-${q.id}`,
                            question: q.questionText,
                            options: q.options || {},
                            correctKey: q.verifiedAnswer || '',
                            explanation: q.explanation || ''
                          }}
                          unitTitle={data?.unit?.roman_numeral ? `Unit ${data.unit.roman_numeral}` : ''}
                          topicTitle={data?.topic?.title || ''}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* SECTION F: COMPLETION & NAVIGATION */}
      <section className="learning-section completion-footer-card">
        <div className="completion-left">
          <h3>F. Topic Completion & Revision Controls</h3>
          <p className="muted-text">
            Topics are never auto-completed just by opening them. Mark complete once you master the formulas and PYQs.
          </p>
        </div>
        <div className="completion-buttons">
          <button
            type="button"
            className={`btn ${progress.completed ? 'btn-success' : 'btn-primary'}`}
            onClick={() => toggleProgress('completed')}
          >
            <CheckCircle2 size={17} />
            {progress.completed ? 'Topic Completed' : 'Mark Topic Completed'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => toggleProgress('bookmarked')}>
            <Bookmark size={16} /> {progress.bookmarked ? 'Bookmarked' : 'Bookmark Topic'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => toggleProgress('needsRevision')}>
            <RotateCcw size={16} /> {progress.needsRevision ? 'In Revision' : 'Add to Revision'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleStartPractice}>
            <RefreshCw size={16} /> Practice Again
          </button>
        </div>

        <div className="prev-next-row">
          {prevTopic ? (
            <Link to={`/topic/${prevTopic.slug}`} className="btn btn-secondary">
              <ArrowLeft size={16} /> Prev: {prevTopic.title}
            </Link>
          ) : <div />}
          {nextTopic && (
            <Link to={`/topic/${nextTopic.slug}`} className="btn btn-primary">
              Next: {nextTopic.title} <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
