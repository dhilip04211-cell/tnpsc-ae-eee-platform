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
  X,
  Calculator,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { api } from '../utils/api';
import MathText from '../components/MathText';
import ExamScratchpad from '../components/ExamScratchpad';
import PredictedCutoffCard from '../components/PredictedCutoffCard';
import { TeacherExplainBox } from '../components/TeacherExplanationView.jsx';
import { recordMistake } from '../utils/mistakeNotebook';
import { getNoteDeepLink } from '../utils/yctNotesMap';
import { YctPdfCropBlock, PdfPagePreviewModal, resolveSourcePdf } from '../components/YctQuestionEnhancers';
import { PyqPdfCropBlock, PyqPdfPageModal } from '../components/PyqPdfEnhancers';
import { addTrap, saveMockPostMortem } from '../utils/studyExtras';
import { getLocalDateKey } from '../utils/studyGoals';

function getExamPassBadge(elapsedSec, totalSec) {
  const pct = totalSec > 0 ? (elapsedSec / totalSec) * 100 : 0;
  if (pct < 42) return { label: 'Pass 1 · Direct Theory', cls: 'pass-1', hint: 'Bank easy 1-step marks (~45s/Q)' };
  if (pct < 81) return { label: 'Pass 2 · Numericals', cls: 'pass-2', hint: 'Skip any Q stuck >90s' };
  if (pct < 94) return { label: 'Pass 3 · Tough + Guess', cls: 'pass-3', hint: 'No negative marks — leave 0 blanks' };
  return { label: 'Pass 4 · Sanity Check', cls: 'pass-4', hint: 'Check √3, √2, signs & units' };
}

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
  const [questionTimes, setQuestionTimes] = useState({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState('all');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [yctPdfModal, setYctPdfModal] = useState(null);
  const [pyqPdfModal, setPyqPdfModal] = useState(null);
  const [strictMode, setStrictMode] = useState(false);

  const latestRef = useRef({
    answers: {},
    reviewFlags: {},
    questionTimes: {},
    currentIdx: 0,
    remainingSec: 0,
    durationSec: 0,
    currentQKey: ''
  });

  useEffect(() => {
    setLoading(true);
    api.getPracticeAttempt(attemptId)
      .then(d => {
        setAttempt(d.attempt);
        setQuestions(d.questions || []);
        setAnswers(d.attempt.answers || {});
        setReviewFlags(d.attempt.reviewFlags || {});
        setQuestionTimes(d.attempt.questionTimes || {});
        setCurrentIdx(d.attempt.currentIndex || 0);
        setRemainingSec(d.attempt.remainingSeconds || d.attempt.durationSeconds || 0);
        setStrictMode(d.attempt.mode === 'full_mock');
        latestRef.current = {
          answers: d.attempt.answers || {},
          reviewFlags: d.attempt.reviewFlags || {},
          questionTimes: d.attempt.questionTimes || {},
          currentIdx: d.attempt.currentIndex || 0,
          remainingSec: d.attempt.remainingSeconds || d.attempt.durationSeconds || 0,
          durationSec: d.attempt.durationSeconds || 0,
          currentQKey: (d.questions || [])[d.attempt.currentIndex || 0]?.key || ''
        };
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [attemptId]);

  useEffect(() => {
    latestRef.current.answers = answers;
    latestRef.current.reviewFlags = reviewFlags;
    latestRef.current.questionTimes = questionTimes;
    latestRef.current.currentIdx = currentIdx;
    latestRef.current.remainingSec = remainingSec;
    latestRef.current.currentQKey = questions[currentIdx]?.key || '';
  }, [answers, reviewFlags, questionTimes, currentIdx, remainingSec, questions]);

  // Countdown + per-question timer + periodic auto-save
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
      const qKey = latestRef.current.currentQKey;
      if (qKey) {
        setQuestionTimes(prev => ({ ...prev, [qKey]: (prev[qKey] || 0) + 1 }));
      }
    }, 1000);

    const autoSave = setInterval(() => {
      const snap = latestRef.current;
      api.savePracticeProgress(attemptId, {
        answers: snap.answers,
        reviewFlags: snap.reviewFlags,
        questionTimes: snap.questionTimes,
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
      questionTimes: snap.questionTimes,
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

  // In-Exam keyboard shortcuts (A-D select, ArrowLeft/Right nav, M mark review, C clear)
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress' || confirmOpen) return;
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
      const curQ = questions[latestRef.current.currentIdx];
      if (!curQ) return;
      const key = e.key.toLowerCase();
      if (['a', 'b', 'c', 'd'].includes(key)) {
        selectOption(curQ.key, key.toUpperCase());
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIdx(i => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx(i => Math.max(0, i - 1));
      } else if (key === 'm') {
        toggleMarkReview(curQ.key);
      } else if (key === 'c') {
        clearResponse(curQ.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [attempt?.status, confirmOpen, questions, answers, reviewFlags, currentIdx]);

  const handleSubmit = async (auto = false) => {
    if (submitting) return;
    if (!auto) {
      setConfirmOpen(true);
      return;
    }
    setConfirmOpen(false);
    setSubmitting(true);
    try {
      const snap = latestRef.current;
      const res = await api.submitPracticeExam(attemptId, {
        answers: snap.answers,
        reviewFlags: snap.reviewFlags,
        questionTimes: snap.questionTimes,
        remainingSeconds: snap.remainingSec,
        timeTakenSeconds: Math.max(0, snap.durationSec - snap.remainingSec)
      });
      setAttempt(res.attempt);
      setQuestions(res.questions || []);
      setSubmitError('');

      // Sync ALL wrong answers (YCT, PYQ, Generated) into Mistake Notebook AND auto-build Post-Mortem!
      const finalAnswers = res.attempt?.answers || snap.answers || {};
      const finalTimes = res.attempt?.questionTimes || snap.questionTimes || {};
      let syncedMistakes = 0;
      let conceptGap = 0;
      let sillySign = 0;
      let unitConv = 0;
      let timePressure = 0;
      let unattempted = 0;
      for (const item of res.questions || []) {
        const chosen = finalAnswers[item.key];
        const spent = Number(finalTimes[item.key] || 0);
        if (!chosen || chosen === 'E') {
          unattempted += 1;
          continue;
        }
        if (item.correctOption && chosen !== item.correctOption) {
          const primaryMap = item.mappings?.[0];
          const qLow = String(item.questionText || '').toLowerCase();
          if (spent >= 90) timePressure += 1;
          else if (/mw|kw|kva|kvar|mh|µf|uf|rpm|rad\/s|phase|line|star|delta/.test(qLow)) unitConv += 1;
          else if (spent > 0 && spent <= 22) sillySign += 1;
          else conceptGap += 1;

          recordMistake({
            id: String(item.id),
            source:
              item.kind === 'yct'
                ? 'yct'
                : item.kind === 'practice'
                  ? 'practice'
                  : item.kind === 'extra_pyq'
                    ? 'extra_pyq'
                    : 'pyq',
            unitNumber: primaryMap?.unit_number || null,
            topicTitle: primaryMap?.topic_title || '',
            questionText: item.questionText || '',
            options: item.options || {},
            correctOption: item.correctOption,
            selectedOption: chosen,
            explanation: item.explanation || '',
            bookPart: item.bookPart || item.sourceLabel || '',
            page: item.yctPage || item.sources?.[0]?.pdf_page || null,
            volume: item.volume || '',
            yctNumber: item.yctNumber ?? null,
            paperSlug: item.paperSlug || item.sources?.[0]?.paperSlug || '',
            driveFileId: item.driveFileId || item.sources?.[0]?.driveFileId || '',
            sourcePdf: item.sourcePdf || item.sources?.[0]?.source_pdf || '',
            pdfPage: item.pdfPage ?? item.sources?.[0]?.pdf_page ?? null,
            questionNumber: item.questionNumber ?? item.sources?.[0]?.question_number ?? null,
            y0: item.y0 ?? item.sources?.[0]?.y0 ?? null,
            y1: item.y1 ?? item.sources?.[0]?.y1 ?? null,
            sources: item.sources || null
          });
          syncedMistakes += 1;
        }
      }
      const totQs = Number(res.attempt?.totalQuestions || res.questions?.length || 0);
      const corQs = Number(res.attempt?.correctCount || 0);
      if (totQs > 0) {
        const scaled200 = Math.round((corQs / totQs) * 200);
        saveMockPostMortem({
          attemptId: `auto_${res.attempt?.id || attemptId}`,
          title: `${res.attempt?.title || 'Mock Exam'} (Auto)`,
          dateKey: getLocalDateKey(),
          score200: scaled200,
          conceptGap,
          sillySign,
          unitConv,
          timePressure,
          unattempted,
          notes: `Auto-classified: ${conceptGap} concept · ${sillySign} rushed · ${unitConv} unit/√3 · ${timePressure} >90s · ${unattempted} blank.`
        });
        if (unitConv >= 2) {
          addTrap({
            tag: 'Unit Conversion',
            unitNumber: 1,
            note: `Mock "${res.attempt?.title || 'Test'}": ${unitConv} wrong Qs involved kW/kVA/mH/µF/rpm/3φ — underline units before solving.`
          });
        }
      }
      if (syncedMistakes > 0) {
        setCalcOpen(false);
      }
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
    const qTimes = attempt.questionTimes || questionTimes || {};
    const avgOverallSec = attempt.totalQuestions > 0
      ? Math.round((attempt.timeTakenSeconds || 0) / attempt.totalQuestions)
      : 0;
    const maxUnitAvgSec = Math.max(
      90,
      ...(attempt.unitBreakdown || []).map((u) => Number(u.avgTimeSec || 0))
    );
    const slowQuestions = questions
      .map((q, idx) => ({ q, idx, sec: Number(qTimes[q.key] || 0) }))
      .filter((x) => x.sec > 90)
      .sort((a, b) => b.sec - a.sec);

    const jumpToReviewQuestion = (qKey) => {
      setReviewFilter('all');
      requestAnimationFrame(() => {
        const el = document.getElementById(`review-q-${qKey}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    };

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
              Time Taken: {formatTimer(attempt.timeTakenSeconds)} • Avg: <strong>{avgOverallSec}s/Q</strong> (TNPSC target: 54s/Q) • Total: {attempt.totalQuestions} Qs
            </p>
          </div>
          <div className="result-banner-btns">
            {attempt.incorrectCount > 0 && (
              <Link to="/revision?tab=mistakes" className="btn btn-secondary">
                Open Mistake Notebook ({attempt.incorrectCount} Added)
              </Link>
            )}
            <Link to="/practice" className="btn btn-primary">Back to Practice Hub</Link>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon bg-blue"><BarChart3 size={20} /></div>
            <div>
              <div className="kpi-label">Net Score</div>
              <div className="kpi-value">{attempt.score} / {attempt.totalQuestions}</div>
              <div className="kpi-sub">
                Accuracy: {attempt.accuracyPct}%
                {attempt.negativePenalty > 0 ? ` • −${attempt.negativePenalty} penalty` : ''}
              </div>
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
              <div className="kpi-sub">Synced to Mistake Notebook</div>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon bg-amber"><MinusCircle size={20} /></div>
            <div>
              <div className="kpi-label">Avg Pace / Unanswered</div>
              <div className="kpi-value">{avgOverallSec}s / Q</div>
              <div className="kpi-sub">{attempt.unansweredCount} skipped</div>
            </div>
          </div>
        </div>

        <PredictedCutoffCard attempt={attempt} />

        <div className="insights-grid two-col-cards mt-24">
          <div className="panel-card">
            <h3>Unit-Wise Speed &amp; Accuracy</h3>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Unit</th>
                    <th>Total</th>
                    <th>Correct</th>
                    <th>Wrong</th>
                    <th>Avg s/Q</th>
                    <th>Pace</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(attempt.unitBreakdown || []).map(u => {
                    const statusCls =
                      u.speedStatus === 'Fast & Accurate'
                        ? 'badge-green'
                        : u.speedStatus === 'Slow & Wrong'
                          ? 'badge-red'
                          : u.speedStatus === 'Slow Pace' || u.speedStatus === 'Needs Accuracy'
                            ? 'badge-amber'
                            : 'badge-gray';
                    return (
                      <tr key={u.unitNumber}>
                        <td>Unit {u.romanNumeral}</td>
                        <td>{u.total}</td>
                        <td className="text-success">{u.correct}</td>
                        <td className="text-danger">{u.incorrect}</td>
                        <td>{u.avgTimeSec || 0}s</td>
                        <td><span className={`badge ${statusCls}`}>{u.speedStatus || 'Balanced'}</span></td>
                        <td>
                          <Link to={`/unit/${u.unitNumber}`} className="btn-link">
                            Revise →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
                {attempt.weakTopics.map((wt, i) => (
                  <li key={`${wt.topicId}-${i}`}>
                    <span>Unit {wt.unitNumber}: {wt.topicTitle}</span>
                    <span className="badge badge-red">{wt.incorrect} wrong / {wt.total}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="panel-card mt-24 pacing-analytics-card">
          <div className="section-title-bar" style={{ marginBottom: 12 }}>
            <h3><Clock size={18} /> Time-Management Analytics</h3>
            <span className={`badge ${avgOverallSec <= 54 ? 'badge-green' : avgOverallSec <= 75 ? 'badge-amber' : 'badge-red'}`}>
              Overall: {avgOverallSec}s / Q (Target: 54s/Q)
            </span>
          </div>

          <div className="insights-grid two-col-cards">
            <div>
              <h4 style={{ marginBottom: 10 }}>Average Seconds per Question by Unit</h4>
              <div className="pacing-bars-list">
                {(attempt.unitBreakdown || []).map((u) => {
                  const sec = Number(u.avgTimeSec || 0);
                  const pct = Math.min(100, Math.round((sec / maxUnitAvgSec) * 100));
                  const tone = sec > 90 ? 'is-slow' : sec > 54 ? 'is-warn' : 'is-fast';
                  return (
                    <div key={u.unitNumber} className="pacing-bar-row">
                      <span className="pacing-unit-lbl">Unit {u.romanNumeral}</span>
                      <div className="pacing-bar-track">
                        <div className={`pacing-bar-fill ${tone}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="pacing-sec-val">{sec}s</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 style={{ marginBottom: 10 }}>Slow Questions (&gt;90s): {slowQuestions.length}</h4>
              {slowQuestions.length === 0 ? (
                <div className="empty-mini">Great pacing! No question took over 90 seconds.</div>
              ) : (
                <div className="slow-q-list">
                  {slowQuestions.map(({ q, idx, sec }) => {
                    const sel = answers[q.key];
                    const isRight = sel && q.correctOption === sel;
                    return (
                      <button
                        key={q.key}
                        type="button"
                        className="slow-q-chip"
                        onClick={() => jumpToReviewQuestion(q.key)}
                      >
                        <strong>Q{idx + 1}</strong>
                        <span>{sec}s</span>
                        <span className={`badge ${!sel ? 'badge-gray' : isRight ? 'badge-green' : 'badge-red'}`}>
                          {!sel ? 'Skipped' : isRight ? 'Right' : 'Wrong'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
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
            {filteredReview.map((q) => {
              const sel = answers[q.key];
              const isCorrect = sel && q.correctOption === sel;
              const spentSec = qTimes[q.key] || 0;
              const unitNum = q.mappings?.[0]?.unit_number || null;
              const noteLink = unitNum ? getNoteDeepLink({ unitNumber: unitNum }) : null;
              return (
                <div key={q.key} id={`review-q-${q.key}`} className="pyq-card">
                  <div className="pyq-card-header">
                    <div className="pyq-meta-left">
                      <span className="q-index-pill">Q{questions.indexOf(q) + 1}</span>
                      <span className={`badge ${q.kind === 'pyq' || q.kind === 'extra_pyq' ? 'badge-blue' : q.kind === 'yct' ? 'badge-amber' : 'badge-purple'}`}>
                        {q.sourceLabel}
                      </span>
                      {spentSec > 0 && (
                        <span className={`badge ${spentSec > 54 ? 'badge-red' : 'badge-gray'}`}>
                          <Clock size={11} /> {spentSec}s
                        </span>
                      )}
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
                    {['A', 'B', 'C', 'D'].filter(ok => q.options?.[ok] !== undefined).map(ok => {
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
                    <div className="solution-head-row">
                      <strong>Correct Answer: Option ({q.correctOption || 'Unverified'})</strong>
                      {noteLink && (
                        <Link to={noteLink} className="btn btn-sm btn-secondary">
                          <FileText size={13} /> Read Concept (Unit {unitNum} Notes)
                        </Link>
                      )}
                    </div>
                    <MathText text={q.explanation} />
                    {q.kind === 'yct' && q.yctPage && (
                      <YctPdfCropBlock
                        q={{
                          id: q.id,
                          volume: q.volume || 'Vol-I',
                          page: q.yctPage,
                          yctNumber: q.yctNumber,
                          question: q.questionText
                        }}
                        part="answer"
                        autoOpen={false}
                        onOpenFullPage={(yq) => {
                          const src = resolveSourcePdf(yq.volume);
                          setYctPdfModal({
                            title: src.title,
                            volumeKey: src.volumeKey,
                            totalPages: src.totalPages,
                            previewUrl: src.previewUrl,
                            viewUrl: src.viewUrl,
                            page: yq.page,
                            yctNumber: yq.yctNumber
                          });
                        }}
                      />
                    )}
                    {(q.kind === 'pyq' || q.kind === 'extra_pyq') &&
                      (q.sources?.[0] || q.paperSlug || q.pdfPage) && (
                        <PyqPdfCropBlock
                          source={
                            q.sources?.[0] || {
                              paperSlug: q.paperSlug,
                              driveFileId: q.driveFileId,
                              source_pdf: q.sourcePdf,
                              pdf_page: q.pdfPage,
                              question_number: q.questionNumber,
                              y0: q.y0,
                              y1: q.y1
                            }
                          }
                          autoOpen={false}
                          variant="answer"
                          label="Original Scanned Question Crop"
                          onOpenFullPage={(payload) => setPyqPdfModal(payload)}
                        />
                      )}
                    <TeacherExplainBox
                      q={{
                        id: `${q.kind || 'exam'}-${q.id}`,
                        question: q.questionText,
                        options: q.options || {},
                        correctKey: q.correctOption || '',
                        explanation: q.explanation || ''
                      }}
                      unitTitle={unitNum ? `Unit ${unitNum}` : ''}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        {yctPdfModal && <PdfPagePreviewModal modal={yctPdfModal} onClose={() => setYctPdfModal(null)} />}
        {pyqPdfModal && <PyqPdfPageModal modal={pyqPdfModal} onClose={() => setPyqPdfModal(null)} />}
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
  const qElapsed = questionTimes[q.key] || 0;
  const durationTotal = Number(attempt.durationSeconds || Math.max(1, remainingSec + 1));
  const examElapsed = Math.max(0, durationTotal - remainingSec);
  const passBadge = getExamPassBadge(examElapsed, durationTotal);
  const isOver90 = qElapsed >= 90;

  return (
    <div className="cbt-exam-shell">
      <div className="cbt-topbar">
        <div>
          <div className="cbt-title">
            {attempt.title}{' '}
            <span className={`cbt-pass-pill ${passBadge.cls}`} title={passBadge.hint}>
              {passBadge.label}
            </span>
          </div>
          <div className="cbt-sub">
            Q{currentIdx + 1}/{questions.length} •{' '}
            <span className={isOver90 ? 'cbt-over90' : ''}>
              {qElapsed}s on this Q{isOver90 ? ' (Over 90s — consider skipping & returning!)' : ''}
            </span>{' '}
            • Keys: A-D, ←/→, M review, C clear
          </div>
        </div>

        <div className="cbt-topbar-right">
          <button
            type="button"
            className={`btn btn-sm ${strictMode ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              const next = !strictMode;
              setStrictMode(next);
              if (next) setCalcOpen(false);
            }}
            title="Toggle Strict TNPSC Simulation (hides calculator)"
          >
            <ShieldCheck size={14} />
            <span className="hide-xs">{strictMode ? 'Strict' : 'Practice'}</span>
          </button>
          {!strictMode && (
            <button
              type="button"
              className={`btn btn-sm ${calcOpen ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCalcOpen(o => !o)}
              title="Open safe scientific calculator & scratchpad"
            >
              <Calculator size={15} />
              <span className="hide-xs">Calc</span>
            </button>
          )}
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
          <button type="button" className="btn btn-primary" onClick={() => setConfirmOpen(true)} disabled={submitting}>
            <Send size={15} /> Submit
          </button>
        </div>
      </div>

      {confirmOpen && (
        <div className="cbt-confirm-backdrop" onClick={() => setConfirmOpen(false)}>
          <div className="cbt-confirm-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>Submit Test Now?</h3>
            <p className="muted-text">
              Answered: <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> • Marked for review: <strong>{flaggedCount}</strong> • Unanswered: <strong>{questions.length - answeredCount}</strong>
            </p>
            <div className="cbt-confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmOpen(false)}>
                Keep Solving
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handleSubmit(true)} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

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
            <span className={`badge ${q.kind === 'pyq' || q.kind === 'extra_pyq' ? 'badge-blue' : q.kind === 'yct' ? 'badge-amber' : 'badge-purple'}`}>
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
            {['A', 'B', 'C', 'D'].filter(ok => q.options?.[ok] !== undefined).map(ok => (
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

      <ExamScratchpad open={calcOpen && !strictMode} onClose={() => setCalcOpen(false)} />
    </div>
  );
}

