import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  Flag,
  Eraser,
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle2,
  XCircle,
  MinusCircle,
  BarChart3,
  LayoutGrid,
  X
} from 'lucide-react';
import { api } from '../utils/api';
import MathText from '../components/MathText';

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function ExamRunnerPage() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [reviewFlags, setReviewFlags] = useState({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [reviewFilter, setReviewFilter] = useState('all');
  const [paletteOpen, setPaletteOpen] = useState(false);

  const latestRef = useRef({ answers: {}, reviewFlags: {}, currentIdx: 0, remainingSec: 0, durationSec: 0 });

  useEffect(() => {
    setLoading(true);
    api.getPracticeAttempt(attemptId)
      .then(d => {
        setAttempt(d.attempt);
        setQuestions(d.questions || []);
        setAnswers(d.attempt.answers || {});
        setReviewFlags(d.attempt.reviewFlags || {});
        setCurrentIdx(d.attempt.currentIndex || 0);
        setRemainingSec(d.attempt.remainingSeconds || d.attempt.durationSeconds || 0);
        latestRef.current = {
          answers: d.attempt.answers || {},
          reviewFlags: d.attempt.reviewFlags || {},
          currentIdx: d.attempt.currentIndex || 0,
          remainingSec: d.attempt.remainingSeconds || d.attempt.durationSeconds || 0,
          durationSec: d.attempt.durationSeconds || 0
        };
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [attemptId]);

  useEffect(() => {
    latestRef.current.answers = answers;
    latestRef.current.reviewFlags = reviewFlags;
    latestRef.current.currentIdx = currentIdx;
    latestRef.current.remainingSec = remainingSec;
  }, [answers, reviewFlags, currentIdx, remainingSec]);

  // Timer + periodic auto-save when in_progress
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return;

    const timer = setInterval(() => {
      setRemainingSec(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const autoSave = setInterval(() => {
      const snap = latestRef.current;
      api.savePracticeProgress(attemptId, {
        answers: snap.answers,
        reviewFlags: snap.reviewFlags,
        currentIndex: snap.currentIdx,
        remainingSeconds: snap.remainingSec,
        timeTakenSeconds: Math.max(0, snap.durationSec - snap.remainingSec)
      }).catch(() => {});
    }, 10000);

    return () => {
      clearInterval(timer);
      clearInterval(autoSave);
    };
  }, [attempt?.status, attemptId]);

  const persistNow = (nextAnswers, nextFlags, nextIdx) => {
    const snap = latestRef.current;
    api.savePracticeProgress(attemptId, {
      answers: nextAnswers,
      reviewFlags: nextFlags,
      currentIndex: nextIdx,
      remainingSeconds: snap.remainingSec,
      timeTakenSeconds: Math.max(0, snap.durationSec - snap.remainingSec)
    }).catch(() => {});
  };

  const selectOption = (qKey, optKey) => {
    const next = { ...answers, [qKey]: optKey };
    setAnswers(next);
    persistNow(next, reviewFlags, currentIdx);
  };

  const clearResponse = (qKey) => {
    const next = { ...answers };
    delete next[qKey];
    setAnswers(next);
    persistNow(next, reviewFlags, currentIdx);
  };

  const toggleMarkReview = (qKey) => {
    const next = { ...reviewFlags, [qKey]: !reviewFlags[qKey] };
    setReviewFlags(next);
    persistNow(answers, next, currentIdx);
  };

  const handleSubmit = async (auto = false) => {
    if (submitting) return;
    if (!auto) {
      const answeredCnt = Object.keys(latestRef.current.answers).length;
      const ok = window.confirm(
        `Submit test now?\nAnswered: ${answeredCnt} of ${questions.length} questions.`
      );
      if (!ok) return;
    }
    setSubmitting(true);
    try {
      const snap = latestRef.current;
      const res = await api.submitPracticeExam(attemptId, {
        answers: snap.answers,
        reviewFlags: snap.reviewFlags,
        remainingSeconds: snap.remainingSec,
        timeTakenSeconds: Math.max(0, snap.durationSec - snap.remainingSec)
      });
      setAttempt(res.attempt);
      setQuestions(res.questions || []);
      setSubmitError('');
    } catch (e) {
      setSubmitError(e.message || 'Failed to submit exam.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-state">Loading examination session...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!attempt) return null;

  // SUBMITTED REPORT VIEW
  if (attempt.status === 'submitted') {
    const filteredReview = questions.filter(q => {
      const sel = answers[q.key];
      const isUnanswered = !sel || sel === 'E';
      const isCorrect = !isUnanswered && q.correctOption === sel;
      if (reviewFilter === 'correct') return isCorrect;
      if (reviewFilter === 'incorrect') return !isUnanswered && !isCorrect;
      if (reviewFilter === 'unanswered') return isUnanswered;
      return true;
    });

    return (
      <div className="exam-result-page">
        <div className="result-summary-banner">
          <div>
            <div className="unit-eyebrow">EXAMINATION PERFORMANCE REPORT</div>
            <h1>{attempt.title}</h1>
            <p className="muted-text">
              Time Taken: {formatTimer(attempt.timeTakenSeconds)} • Total Questions: {attempt.totalQuestions}
            </p>
          </div>
          <Link to="/practice" className="btn btn-primary">Back to Practice Hub</Link>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon bg-blue"><BarChart3 size={20} /></div>
            <div>
              <div className="kpi-label">Total Score</div>
              <div className="kpi-value">{attempt.score} / {attempt.totalQuestions}</div>
              <div className="kpi-sub">Accuracy: {attempt.accuracyPct}%</div>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon bg-green"><CheckCircle2 size={20} /></div>
            <div>
              <div className="kpi-label">Correct Answers</div>
              <div className="kpi-value">{attempt.correctCount}</div>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon bg-red"><XCircle size={20} /></div>
            <div>
              <div className="kpi-label">Incorrect Answers</div>
              <div className="kpi-value">{attempt.incorrectCount}</div>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon bg-amber"><MinusCircle size={20} /></div>
            <div>
              <div className="kpi-label">Unanswered</div>
              <div className="kpi-value">{attempt.unansweredCount}</div>
            </div>
          </div>
        </div>

        <div className="insights-grid two-col-cards mt-24">
          <div className="panel-card">
            <h3>Unit-Wise Performance</h3>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Unit</th>
                    <th>Total</th>
                    <th>Correct</th>
                    <th>Wrong</th>
                    <th>Skipped</th>
                  </tr>
                </thead>
                <tbody>
                  {(attempt.unitBreakdown || []).map(u => (
                    <tr key={u.unitNumber}>
                      <td>Unit {u.romanNumeral}</td>
                      <td>{u.total}</td>
                      <td className="text-success">{u.correct}</td>
                      <td className="text-danger">{u.incorrect}</td>
                      <td>{u.unanswered}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel-card">
            <h3>Weak Topics Identified</h3>
            {(attempt.weakTopics || []).length === 0 ? (
              <div className="empty-mini">Great work! No weak topics flagged in this test.</div>
            ) : (
              <ul className="weak-topics-list">
                {attempt.weakTopics.map(wt => (
                  <li key={wt.topicId}>
                    <span>Unit {wt.unitNumber}: {wt.topicTitle}</span>
                    <span className="badge badge-red">{wt.incorrect} wrong / {wt.total}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <section className="learning-section mt-24">
          <div className="section-title-bar">
            <h2>Detailed Solutions Review</h2>
            <div className="year-filter-tabs">
              {['all', 'correct', 'incorrect', 'unanswered'].map(f => (
                <button
                  key={f}
                  type="button"
                  className={`filter-tab ${reviewFilter === f ? 'active' : ''}`}
                  onClick={() => setReviewFilter(f)}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="pyq-list">
            {filteredReview.map((q, idx) => {
              const sel = answers[q.key];
              const isCorrect = sel && q.correctOption === sel;
              return (
                <div key={q.key} className="pyq-card">
                  <div className="pyq-card-header">
                    <div className="pyq-meta-left">
                      <span className="q-index-pill">Q{questions.indexOf(q) + 1}</span>
                      <span className={`badge ${q.kind === 'pyq' ? 'badge-blue' : 'badge-purple'}`}>
                        {q.sourceLabel}
                      </span>
                      {q.sources?.map((s, si) => (
                        <span key={si} className="badge badge-gray">
                          {s.exam_year} • Q.{s.question_number} (p.{s.pdf_page})
                        </span>
                      ))}
                    </div>
                    <span className={`badge ${!sel ? 'badge-gray' : isCorrect ? 'badge-green' : 'badge-red'}`}>
                      {!sel ? 'Unanswered' : isCorrect ? 'Correct' : `Incorrect (Chosen: ${sel})`}
                    </span>
                  </div>

                  <div className="pyq-question-body">
                    <MathText text={q.questionText} />
                    {q.hasDiagram && q.diagramImagePath && (
                      <div className="pyq-diagram-box">
                        <img src={q.diagramImagePath} alt={q.diagramDescription || 'Diagram'} />
                      </div>
                    )}
                  </div>

                  <div className="pyq-options-grid">
                    {['A', 'B', 'C', 'D'].map(ok => {
                      let cls = 'option-btn';
                      if (q.correctOption === ok) cls += ' option-correct';
                      else if (sel === ok && q.correctOption !== ok) cls += ' option-wrong';
                      return (
                        <div key={ok} className={cls}>
                          <span className="option-key">{ok}</span>
                          <span className="option-text"><MathText text={q.options[ok]} /></span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pyq-solution-box">
                    <div><strong>Correct Answer:</strong> Option ({q.correctOption || 'Unverified'})</div>
                    <MathText text={q.explanation} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // LIVE CBT EXAM MODE (NO ANSWERS REVEALED)
  const q = questions[currentIdx];
  if (!q) return <div className="empty-state">No questions in this test.</div>;
  const selected = answers[q.key];
  const isFlagged = Boolean(reviewFlags[q.key]);
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(reviewFlags).filter(Boolean).length;

  return (
    <div className="cbt-exam-shell">
      <div className="cbt-topbar">
        <div>
          <div className="cbt-title">{attempt.title}</div>
          <div className="cbt-sub">
            Question {currentIdx + 1} of {questions.length} • Answers auto-saved
          </div>
        </div>

        <div className="cbt-topbar-right">
          <div className={`cbt-timer ${remainingSec < 300 ? 'timer-warning' : ''}`}>
            <Clock size={17} />
            <span>{formatTimer(remainingSec)}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm cbt-palette-toggle-btn"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open question palette"
          >
            <LayoutGrid size={16} />
            <span>{answeredCount}/{questions.length}</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => handleSubmit(false)} disabled={submitting}>
            <Send size={15} /> Submit
          </button>
        </div>
      </div>

      {submitError && (
        <div className="error-state mt-8" style={{ marginBottom: '12px', padding: '12px 16px' }}>
          {submitError}
        </div>
      )}

      <div className="cbt-workspace">
        {/* Main Question Area */}
        <div className="cbt-question-pane">
          <div className="cbt-q-header">
            <span className="q-index-pill">Question {currentIdx + 1}</span>
            <span className={`badge ${q.kind === 'pyq' ? 'badge-blue' : 'badge-purple'}`}>
              {q.sourceLabel}
            </span>
            {q.sources?.[0] && (
              <span className="badge badge-gray">
                {q.sources[0].exam_year} • Q.{q.sources[0].question_number}
              </span>
            )}
          </div>

          <div className="cbt-q-body">
            <MathText text={q.questionText} />
            {q.hasDiagram && q.diagramImagePath && (
              <div className="pyq-diagram-box">
                <img src={q.diagramImagePath} alt={q.diagramDescription || 'Diagram'} />
              </div>
            )}
            {q.hasDiagram && !q.diagramImagePath && q.diagramDescription && (
              <div className="pyq-diagram-note">
                <strong>Figure Note:</strong> <MathText text={q.diagramDescription} />
              </div>
            )}
          </div>

          <div className="pyq-options-grid">
            {['A', 'B', 'C', 'D'].map(ok => (
              <button
                key={ok}
                type="button"
                className={`option-btn ${selected === ok ? 'option-selected' : ''}`}
                onClick={() => selectOption(q.key, ok)}
              >
                <span className="option-key">{ok}</span>
                <span className="option-text"><MathText text={q.options[ok]} /></span>
              </button>
            ))}
          </div>

          <div className="cbt-controls-row">
            <div className="cbt-controls-left">
              <button
                type="button"
                className={`btn btn-sm ${isFlagged ? 'btn-amber-active' : 'btn-secondary'}`}
                onClick={() => toggleMarkReview(q.key)}
              >
                <Flag size={14} /> {isFlagged ? 'Marked for Review' : 'Mark for Review'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => clearResponse(q.key)}
                disabled={!selected}
              >
                <Eraser size={14} /> Clear Response
              </button>
            </div>

            <div className="cbt-controls-right">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={currentIdx >= questions.length - 1}
                onClick={() => setCurrentIdx(i => Math.min(questions.length - 1, i + 1))}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Palette (sticky sidebar on desktop, bottom sheet on mobile) */}
        {paletteOpen && (
          <div
            className="cbt-palette-backdrop"
            onClick={() => setPaletteOpen(false)}
            aria-hidden="true"
          />
        )}
        <aside className={`cbt-palette-pane ${paletteOpen ? 'palette-open' : ''}`}>
          <div className="sheet-grab-handle cbt-sheet-handle" aria-hidden="true" />
          <div className="cbt-palette-head">
            <h4>Question Palette</h4>
            <button
              type="button"
              className="icon-btn cbt-palette-close-btn"
              onClick={() => setPaletteOpen(false)}
              aria-label="Close question palette"
            >
              <X size={18} />
            </button>
          </div>
          <div className="palette-legend">
            <span><i className="dot dot-ans" /> Answered ({answeredCount})</span>
            <span><i className="dot dot-rev" /> Review ({flaggedCount})</span>
            <span><i className="dot dot-unans" /> Unanswered ({questions.length - answeredCount})</span>
          </div>

          <div className="palette-grid">
            {questions.map((item, idx) => {
              const isAns = Boolean(answers[item.key]);
              const isRev = Boolean(reviewFlags[item.key]);
              let cls = 'palette-btn';
              if (idx === currentIdx) cls += ' pal-current';
              if (isAns && isRev) cls += ' pal-ans-rev';
              else if (isRev) cls += ' pal-rev';
              else if (isAns) cls += ' pal-ans';
              return (
                <button
                  key={item.key}
                  type="button"
                  className={cls}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setPaletteOpen(false);
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
