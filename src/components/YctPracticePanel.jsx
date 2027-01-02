import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileImage,
  Filter,
  Info,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  XCircle
} from 'lucide-react';
import {
  classifyQuestionStructure,
  PdfPagePreviewModal,
  QuestionTypeTags,
  resolveSourcePdf,
  StructuredQuestionStem,
  TeacherExplainBox,
  YctPdfCropBlock
} from './YctQuestionEnhancers.jsx';
import { emitSyllabusStateChanged } from '../utils/studyStore';
import { recordMistake } from '../utils/mistakeNotebook';
import { recordGoalActivity } from '../utils/studyGoals';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { warmClientYctDoc } from '../utils/clientYctPdf';
import { getActiveAccountUid } from '../utils/accountStorage';

const PROGRESS_KEY = 'ae_eee_yct1_progress_v1';
const PAGE_SIZE = 20;

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { answers: {}, bookmarks: {} };
    const parsed = JSON.parse(raw);
    return {
      answers: parsed && typeof parsed.answers === 'object' ? parsed.answers : {},
      bookmarks: parsed && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {}
    };
  } catch {
    return { answers: {}, bookmarks: {} };
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function YctPracticePanel({
  fixedUnitNumber = null,
  initialUnitNumber = null,
  initialTopicSlug = '',
  onIndexLoaded
}) {
  const workspace = useGoogleWorkspace();
  const [indexData, setIndexData] = useState(null);
  const [indexError, setIndexError] = useState('');
  const [loadingIndex, setLoadingIndex] = useState(true);

  const [selectedUnitNum, setSelectedUnitNum] = useState(
    fixedUnitNumber ? Number(fixedUnitNumber) : initialUnitNumber ? Number(initialUnitNumber) : null
  );

  const topicCacheRef = useRef({});
  const [selectedTopicSlug, setSelectedTopicSlug] = useState('');
  const [topicData, setTopicData] = useState(null);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [topicError, setTopicError] = useState('');
  const initialTopicAppliedRef = useRef(false);

  // Filters & modes
  const [bookFilter, setBookFilter] = useState('all');
  const [subtopicFilter, setSubtopicFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [practiceMode, setPracticeMode] = useState('study'); // study | test
  const [revealedIds, setRevealedIds] = useState({});
  const [page, setPage] = useState(1);

  // Persistent progress
  const [progress, setProgress] = useState(() => loadProgress());
  const [filterProgressSnap, setFilterProgressSnap] = useState(() => loadProgress());
  const [confirmReset, setConfirmReset] = useState(false);

  // Quick 25-Q Quiz state
  const [quiz, setQuiz] = useState(null);

  // Inline Exact PDF Preview Modal state
  const [pdfModal, setPdfModal] = useState(null);

  const openPdfForQuestion = (q) => {
    const src = resolveSourcePdf(q.volume, indexData?.sourcePdfs);
    setPdfModal({
      title: src.title,
      volumeKey: src.volumeKey,
      totalPages: src.totalPages,
      previewUrl: src.previewUrl,
      viewUrl: src.viewUrl,
      page: q.page,
      yctNumber: q.yctNumber
    });
  };

  useEffect(() => {
    if (fixedUnitNumber) {
      setSelectedUnitNum(Number(fixedUnitNumber));
      setSelectedTopicSlug('');
      setBookFilter('all');
      initialTopicAppliedRef.current = false;
    }
  }, [fixedUnitNumber]);

  useEffect(() => {
    let cancelled = false;
    setLoadingIndex(true);
    fetch('/data/yct/index.json')
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load YCT question index (${res.status})`);
        return res.json();
      })
      .then(data => {
        if (cancelled) return;
        setIndexData(data);
        setLoadingIndex(false);
        if (onIndexLoaded) onIndexLoaded(data);
      })
      .catch(err => {
        if (cancelled) return;
        setIndexError(err.message || 'Could not load YCT question index.');
        setLoadingIndex(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onIndexLoaded]);

  const isSwitchingAccountRef = useRef(false);
  const activeUidRef = useRef(getActiveAccountUid());

  useEffect(() => {
    if (isSwitchingAccountRef.current) {
      isSwitchingAccountRef.current = false;
      return;
    }
    saveProgress(progress);
    emitSyllabusStateChanged('yct_progress');
  }, [progress]);

  useEffect(() => {
    const onAccountSwitch = (event) => {
      const nextUid = String(event?.detail?.uid ?? getActiveAccountUid());
      const explicitChange = event?.detail?.isAccountChange;
      const prevUid = activeUidRef.current;
      const isRealAccountSwitch =
        explicitChange === true ||
        (explicitChange !== false &&
          Boolean((prevUid && nextUid && prevUid !== nextUid) || (prevUid && !nextUid)));
      activeUidRef.current = nextUid;

      const fresh = loadProgress();
      setProgress(prev => {
        if (JSON.stringify(prev) === JSON.stringify(fresh)) return prev;
        isSwitchingAccountRef.current = true;
        return fresh;
      });
      if (isRealAccountSwitch) {
        setFilterProgressSnap(fresh);
      }
    };
    window.addEventListener('ae-eee-account-switched', onAccountSwitch);
    return () => window.removeEventListener('ae-eee-account-switched', onAccountSwitch);
  }, []);

  // Quiz timer tick
  useEffect(() => {
    if (!quiz || quiz.submitted) return undefined;
    const t = setInterval(() => {
      setQuiz(prev => (prev && !prev.submitted ? { ...prev, elapsedSec: prev.elapsedSec + 1 } : prev));
    }, 1000);
    return () => clearInterval(t);
  }, [quiz?.submitted, Boolean(quiz)]);

  const openTopic = async (slug, initialSubtopic = 'all') => {
    setSelectedTopicSlug(slug);
    setSubtopicFilter(initialSubtopic);
    setStatusFilter('all');
    setFilterProgressSnap(progress);
    setSearchQuery('');
    setPage(1);
    setRevealedIds({});
    setTopicError('');
    setQuiz(null);

    if (topicCacheRef.current[slug]) {
      setTopicData(topicCacheRef.current[slug]);
      return;
    }

    setLoadingTopic(true);
    setTopicData(null);
    try {
      const res = await fetch(`/data/yct/${slug}.json`);
      if (!res.ok) throw new Error(`Failed to load topic (${res.status})`);
      const data = await res.json();
      topicCacheRef.current[slug] = data;
      setTopicData(data);
    } catch (err) {
      setTopicError(err.message || 'Unable to load questions for this topic.');
    } finally {
      setLoadingTopic(false);
    }
  };

  // Auto-open initialTopicSlug once index is loaded
  useEffect(() => {
    if (!indexData || !initialTopicSlug || initialTopicAppliedRef.current) return;
    for (const u of indexData.units || []) {
      const found = u.topics.find(t => t.slug === initialTopicSlug && t.total > 0);
      if (found) {
        initialTopicAppliedRef.current = true;
        setSelectedUnitNum(u.unitNumber);
        openTopic(found.slug, 'all');
        break;
      }
    }
  }, [indexData, initialTopicSlug]);

  const handleSelectUnit = (unitNum) => {
    setSelectedUnitNum(unitNum);
    setSelectedTopicSlug('');
    setBookFilter('all');
    setSubtopicFilter('all');
    setSearchQuery('');
    setPage(1);
    setQuiz(null);
  };

  const handleSelectOption = (q, optKey) => {
    const isCorrect = optKey === q.correctKey;
    setProgress(prev => ({
      ...prev,
      answers: {
        ...prev.answers,
        [q.id]: {
          selected: optKey,
          correct: q.correctKey,
          isCorrect,
          topicSlug: q.topicSlug,
          unitNumber: q.unitNumber,
          ts: Date.now()
        }
      }
    }));
    recordGoalActivity(1, isCorrect ? 1 : 0);
    if (!isCorrect && q.correctKey) {
      recordMistake({
        id: q.id,
        source: 'yct',
        unitNumber: q.unitNumber,
        topicTitle: q.topicTitle || q.chapter || '',
        questionText: q.question || '',
        options: q.options || {},
        correctOption: q.correctKey,
        selectedOption: optKey,
        explanation: q.explanation || '',
        bookPart: q.bookPart || '',
        page: q.page || null,
        volume: q.volume || '',
        yctNumber: q.yctNumber ?? null
      });
    }
    if (practiceMode === 'study') {
      setRevealedIds(prev => ({ ...prev, [q.id]: true }));
    }
  };

  const toggleBookmark = (qId) => {
    setProgress(prev => {
      const next = { ...prev.bookmarks };
      if (next[qId]) delete next[qId];
      else next[qId] = true;
      return { ...prev, bookmarks: next };
    });
  };

  const toggleReveal = (qId) => {
    setRevealedIds(prev => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleResetProgress = () => {
    const empty = { answers: {}, bookmarks: {} };
    setProgress(empty);
    setFilterProgressSnap(empty);
    setRevealedIds({});
    setConfirmReset(false);
  };

  // Global stats
  const overallStats = useMemo(() => {
    const entries = Object.values(progress.answers);
    const attempted = entries.length;
    const correct = entries.filter(e => e.isCorrect).length;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { attempted, correct, accuracy };
  }, [progress]);

  // Per-topic progress
  const topicProgressMap = useMemo(() => {
    const map = {};
    for (const entry of Object.values(progress.answers)) {
      if (!entry?.topicSlug) continue;
      if (!map[entry.topicSlug]) map[entry.topicSlug] = { attempted: 0, correct: 0 };
      map[entry.topicSlug].attempted += 1;
      if (entry.isCorrect) map[entry.topicSlug].correct += 1;
    }
    return map;
  }, [progress]);

  // Active unit object (or null for All-Units Overview)
  const activeUnit = useMemo(() => {
    if (!indexData?.units || selectedUnitNum === null) return null;
    return indexData.units.find(u => u.unitNumber === selectedUnitNum) || null;
  }, [indexData, selectedUnitNum]);

  // Dynamic book part chips for the active unit
  const activeBookParts = useMemo(() => {
    if (!activeUnit?.bookParts) return [];
    return Object.entries(activeUnit.bookParts).sort((a, b) => b[1] - a[1]);
  }, [activeUnit]);

  // Topics inside active unit adjusted for bookFilter
  const visibleTopics = useMemo(() => {
    if (!activeUnit?.topics) return [];
    return activeUnit.topics.map(t => {
      const filteredTotal =
        bookFilter === 'all' ? t.total : (t.bookParts?.[bookFilter] || 0);
      return { ...t, filteredTotal };
    });
  }, [activeUnit, bookFilter]);

  // Active topic metadata
  const activeTopicMeta = useMemo(() => {
    if (!indexData?.units || !selectedTopicSlug) return null;
    for (const u of indexData.units) {
      const t = u.topics.find(x => x.slug === selectedTopicSlug);
      if (t) return { ...t, unitNumber: u.unitNumber, romanNumeral: u.romanNumeral, unitTitle: u.title };
    }
    return null;
  }, [indexData, selectedTopicSlug]);

  // Filtered questions inside the active topic
  const filteredQuestions = useMemo(() => {
    if (!topicData?.questions) return [];
    const qLower = searchQuery.trim().toLowerCase();
    return topicData.questions.filter(q => {
      if (bookFilter !== 'all' && q.bookPart !== bookFilter) return false;
      if (subtopicFilter !== 'all' && q.subtopic !== subtopicFilter) return false;
      const ans = filterProgressSnap.answers[q.id];
      if (statusFilter === 'unattempted' && ans) return false;
      if (statusFilter === 'wrong' && (!ans || ans.isCorrect)) return false;
      if (statusFilter === 'bookmarked' && !filterProgressSnap.bookmarks[q.id]) return false;
      if (statusFilter === 'tricky' && !classifyQuestionStructure(q).isTricky) return false;
      if (statusFilter === 'diagram' && !classifyQuestionStructure(q).isDiagram) return false;
      if (qLower) {
        const hay = `${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.explanation} ${(q.sourceExams || []).join(' ')} #${q.yctNumber}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [topicData, bookFilter, subtopicFilter, statusFilter, searchQuery, filterProgressSnap]);

  const filterListDirty = useMemo(() => {
    if (statusFilter === 'all') return false;
    if (filterProgressSnap === progress) return false;
    if (statusFilter === 'bookmarked') {
      return JSON.stringify(filterProgressSnap.bookmarks || {}) !== JSON.stringify(progress.bookmarks || {});
    }
    return JSON.stringify(filterProgressSnap.answers || {}) !== JSON.stringify(progress.answers || {});
  }, [statusFilter, filterProgressSnap, progress]);
  const refreshFilterList = () => {
    setFilterProgressSnap(progress);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageQuestions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, safePage]);

  // Pre-warm the Drive PDF handle for visible YCT volume(s) so clicking an answer crops almost instantly
  useEffect(() => {
    const token = workspace?.accessToken;
    if (!token || !pageQuestions.length) return;
    const vols = new Set();
    for (const q of pageQuestions) {
      if (q?.volume) vols.add(q.volume);
    }
    for (const vol of vols) {
      warmClientYctDoc(vol, token);
    }
  }, [workspace?.accessToken, pageQuestions]);

  const startQuickQuiz = () => {
    if (!filteredQuestions.length) return;
    const unattempted = filteredQuestions.filter(q => !progress.answers[q.id]);
    const pool = unattempted.length >= 10 ? [...unattempted] : [...filteredQuestions];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setQuiz({
      questions: pool.slice(0, Math.min(25, pool.length)),
      answers: {},
      currentIndex: 0,
      submitted: false,
      elapsedSec: 0
    });
  };

  const revealAllOnPage = () => {
    const next = { ...revealedIds };
    for (const q of pageQuestions) next[q.id] = true;
    setRevealedIds(next);
  };

  if (loadingIndex) {
    return (
      <div className="yct-loading-card">
        <div className="yct-spinner" />
        <p>Loading YCT syllabus-mapped question bank…</p>
      </div>
    );
  }

  if (indexError || !indexData) {
    return (
      <div className="yct-error-card">
        <p>{indexError || 'YCT question bank is currently unavailable.'}</p>
      </div>
    );
  }

  // ---- Active Quick 25-Q Quiz Runner ----
  if (quiz) {
    const currentQ = quiz.questions[quiz.currentIndex];
    const answeredCount = Object.keys(quiz.answers).length;
    const scoreCount = quiz.questions.filter(q => quiz.answers[q.id] === q.correctKey).length;
    const accuracy = quiz.questions.length ? Math.round((scoreCount / quiz.questions.length) * 100) : 0;

    return (
      <section className="yct-panel">
        <div className="yct-quiz-topbar">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQuiz(null)}>
            <ArrowLeft size={15} /> Exit Quiz
          </button>
          <div className="yct-quiz-meta">
            <span className="yct-chip"><Clock size={14} /> {formatTimer(quiz.elapsedSec)}</span>
            <span className="yct-chip">Answered {answeredCount} / {quiz.questions.length}</span>
            {!quiz.submitted && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setProgress(prev => {
                    const nextAnswers = { ...prev.answers };
                    for (const q of quiz.questions) {
                      const chosen = quiz.answers[q.id];
                      if (chosen) {
                        nextAnswers[q.id] = {
                          selected: chosen,
                          correct: q.correctKey,
                          isCorrect: chosen === q.correctKey,
                          topicSlug: q.topicSlug,
                          unitNumber: q.unitNumber,
                          ts: Date.now()
                        };
                      }
                    }
                    return { ...prev, answers: nextAnswers };
                  });
                  setQuiz(prev => ({ ...prev, submitted: true }));
                }}
              >
                Submit Quiz
              </button>
            )}
          </div>
        </div>

        {quiz.submitted && (
          <div className="yct-quiz-result">
            <div>
              <h3>Quiz Complete — {scoreCount} / {quiz.questions.length} ({accuracy}%)</h3>
              <p className="muted-text">Time taken: {formatTimer(quiz.elapsedSec)} · Review every explanation below.</p>
            </div>
            <div className="yct-quiz-result-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={startQuickQuiz}>
                <RotateCcw size={14} /> New Quiz
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setQuiz(null)}>
                Back to Topic
              </button>
            </div>
          </div>
        )}

        <div className="yct-quiz-palette">
          {quiz.questions.map((q, idx) => {
            const chosen = quiz.answers[q.id];
            let cls = 'yct-palette-btn';
            if (idx === quiz.currentIndex) cls += ' current';
            if (quiz.submitted) {
              if (!chosen) cls += ' skipped';
              else if (chosen === q.correctKey) cls += ' correct';
              else cls += ' wrong';
            } else if (chosen) cls += ' answered';
            return (
              <button
                key={q.id}
                type="button"
                className={cls}
                onClick={() => setQuiz(prev => ({ ...prev, currentIndex: idx }))}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {!quiz.submitted && currentQ && (
          <div className="yct-qcard">
            <div className="yct-qcard-top">
              <div className="yct-qcard-badges">
                <span className="yct-qnum">Quiz Q{quiz.currentIndex + 1}</span>
                <span className={`yct-part-badge ${currentQ.bookPart?.includes('II') ? 'em2' : 'em1'}`}>
                  {currentQ.bookPart}
                </span>
                <span className="yct-meta-tag">YCT #{currentQ.yctNumber} · p.{currentQ.page}</span>
              </div>
              <button
                type="button"
                className={`yct-bm-btn ${progress.bookmarks[currentQ.id] ? 'active' : ''}`}
                onClick={() => toggleBookmark(currentQ.id)}
                title="Bookmark question"
              >
                <Bookmark size={15} fill={progress.bookmarks[currentQ.id] ? 'currentColor' : 'none'} />
              </button>
            </div>
            {(() => {
              const qMeta = classifyQuestionStructure(currentQ);
              return (
                <>
                  <StructuredQuestionStem question={currentQ.question} meta={qMeta} />
                  <YctPdfCropBlock
                    q={currentQ}
                    part="question"
                    autoOpen={qMeta.shouldAutoCropQ}
                    onOpenFullPage={openPdfForQuestion}
                  />
                </>
              );
            })()}
            <div className="yct-options">
              {['A', 'B', 'C', 'D'].map(key => {
                const isSel = quiz.answers[currentQ.id] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`yct-opt ${isSel ? 'selected' : ''}`}
                    onClick={() =>
                      setQuiz(prev => ({ ...prev, answers: { ...prev.answers, [currentQ.id]: key } }))
                    }
                  >
                    <span className="yct-opt-key">{key}</span>
                    <span className="yct-opt-text">{currentQ.options[key]}</span>
                  </button>
                );
              })}
            </div>
            <div className="yct-quiz-nav">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={quiz.currentIndex === 0}
                onClick={() => setQuiz(prev => ({ ...prev, currentIndex: prev.currentIndex - 1 }))}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={quiz.currentIndex >= quiz.questions.length - 1}
                onClick={() => setQuiz(prev => ({ ...prev, currentIndex: prev.currentIndex + 1 }))}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {quiz.submitted && (
          <div className="yct-qlist">
            {quiz.questions.map((q, idx) => {
              const chosen = quiz.answers[q.id];
              const qMeta = classifyQuestionStructure(q);
              return (
                <div key={q.id} className="yct-qcard">
                  <div className="yct-qcard-top">
                    <div className="yct-qcard-badges">
                      <span className="yct-qnum">Q{idx + 1}</span>
                      <span className={`yct-part-badge ${q.bookPart?.includes('II') ? 'em2' : 'em1'}`}>
                        {q.bookPart}
                      </span>
                      <span className="yct-meta-tag">YCT #{q.yctNumber} · p.{q.page}</span>
                      <QuestionTypeTags meta={qMeta} />
                    </div>
                    <button
                      type="button"
                      className={`yct-pdf-chip ${qMeta.isDiagram ? 'urgent' : ''}`}
                      onClick={() => openPdfForQuestion(q)}
                    >
                      <FileImage size={13} /> Exact PDF p.{q.page}
                    </button>
                  </div>
                  <StructuredQuestionStem question={q.question} meta={qMeta} />
                  <YctPdfCropBlock
                    q={q}
                    part="question"
                    autoOpen={qMeta.shouldAutoCropQ}
                    onOpenFullPage={openPdfForQuestion}
                  />
                  <div className="yct-options">
                    {['A', 'B', 'C', 'D'].map(key => {
                      let cls = 'yct-opt';
                      if (key === q.correctKey) cls += ' correct';
                      else if (key === chosen && chosen !== q.correctKey) cls += ' wrong';
                      return (
                        <div key={key} className={cls}>
                          <span className="yct-opt-key">{key}</span>
                          <span className="yct-opt-text">{q.options[key]}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="yct-explanation">
                    <strong>Answer ({q.correctKey}):</strong> {q.explanation}
                    <YctPdfCropBlock
                      q={q}
                      part="answer"
                      autoOpen={true}
                      onOpenFullPage={openPdfForQuestion}
                    />
                    {q.sourceExams?.length > 0 && (
                      <div className="yct-exams">
                        {q.sourceExams.map((ex, i) => (
                          <span key={i} className="yct-exam-tag">{ex}</span>
                        ))}
                      </div>
                    )}
                    <TeacherExplainBox
                      q={q}
                      unitTitle={activeTopicMeta?.unitTitle || ''}
                      topicTitle={activeTopicMeta?.title || ''}
                      meta={qMeta}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <PdfPagePreviewModal modal={pdfModal} onClose={() => setPdfModal(null)} />
      </section>
    );
  }

  return (
    <section className="yct-panel">
      {/* Hero Banner */}
      <div className="yct-hero">
        <div className="yct-hero-copy">
          <div className="yct-eyebrow">
            <BookOpen size={14} /> {indexData.syllabusRef}
            {activeUnit ? ` · Unit ${activeUnit.romanNumeral}` : ''}
          </div>
          <h2>
            {activeUnit
              ? `YCT Questions — Unit ${activeUnit.romanNumeral}: ${activeUnit.title}`
              : 'YCT Vol-I & Vol-II Complete Question Bank — All 10 Units'}
          </h2>
          <p>
            {activeUnit
              ? `${activeUnit.totalQuestions.toLocaleString()} syllabus-matched MCQs from YCT Vol-I & Vol-II, split strictly across Unit ${activeUnit.romanNumeral} topics and subtopics.`
              : `Analysed all ${indexData.pdfTotalPages.toLocaleString()} pages across YCT Vol-I & Vol-II and placed ${indexData.totalQuestions.toLocaleString()} MCQs into their exact Code 400 EEE units (all ${indexData.coveredUnits}/10 units covered), topics, and subtopics.`}
          </p>
        </div>
        <div className="yct-stat-grid">
          <div className="yct-stat">
            <span className="yct-stat-val">
              {(activeUnit ? activeUnit.totalQuestions : indexData.totalQuestions).toLocaleString()}
            </span>
            <span className="yct-stat-lbl">{activeUnit ? `Unit ${activeUnit.romanNumeral} Qs` : 'Total MCQs'}</span>
          </div>
          <div className="yct-stat">
            <span className="yct-stat-val">
              {activeUnit
                ? activeUnit.topics.filter(t => t.total > 0).length
                : indexData.coveredUnits}
            </span>
            <span className="yct-stat-lbl">{activeUnit ? 'Topics Covered' : 'Units Covered'}</span>
          </div>
          <div className="yct-stat">
            <span className="yct-stat-val">{overallStats.attempted}</span>
            <span className="yct-stat-lbl">Attempted</span>
          </div>
          <div className="yct-stat">
            <span className="yct-stat-val">{overallStats.accuracy}%</span>
            <span className="yct-stat-lbl">Accuracy</span>
          </div>
        </div>
      </div>

      {/* Unit Selector Strip (when NOT locked to a specific unit page) */}
      {!fixedUnitNumber && (
        <div className="yct-unit-strip" role="tablist" aria-label="Filter by Code 400 Unit">
          <button
            type="button"
            className={`yct-unit-pill ${selectedUnitNum === null ? 'active' : ''}`}
            onClick={() => handleSelectUnit(null)}
          >
            All Units <span>{indexData.totalQuestions.toLocaleString()}</span>
          </button>
          {indexData.units.map(u => (
            <button
              key={u.unitNumber}
              type="button"
              className={`yct-unit-pill ${selectedUnitNum === u.unitNumber ? 'active' : ''} ${u.totalQuestions === 0 ? 'empty' : ''}`}
              onClick={() => handleSelectUnit(u.unitNumber)}
              title={u.vol1Note || u.title}
            >
              U{u.romanNumeral} <span>{u.totalQuestions > 0 ? u.totalQuestions.toLocaleString() : 'Vol-I'}</span>
            </button>
          ))}
        </div>
      )}

      {/* Transparent Vol-I note when relevant */}
      {activeUnit?.vol1Note && (
        <div className="yct-vol-note">
          <Info size={16} />
          <span>{activeUnit.vol1Note}</span>
        </div>
      )}

      {/* Mode & Book Part Toolbar */}
      <div className="yct-toolbar">
        <div className="yct-seg-group">
          {activeUnit && activeBookParts.length > 1 ? (
            <>
              <button
                type="button"
                className={`yct-seg ${bookFilter === 'all' ? 'active' : ''}`}
                onClick={() => { setBookFilter('all'); setPage(1); }}
              >
                All ({activeUnit.totalQuestions})
              </button>
              {activeBookParts.map(([name, cnt]) => (
                <button
                  key={name}
                  type="button"
                  className={`yct-seg ${bookFilter === name ? 'active' : ''}`}
                  onClick={() => { setBookFilter(name); setPage(1); }}
                >
                  {name} ({cnt})
                </button>
              ))}
            </>
          ) : (
            <span className="yct-toolbar-hint">
              {activeUnit
                ? (activeBookParts[0] ? `Source: ${activeBookParts[0][0]}` : `Unit ${activeUnit.romanNumeral} Syllabus`)
                : 'Select any unit card below to practice its YCT questions'}
            </span>
          )}
        </div>

        <div className="yct-toolbar-right">
          <div className="yct-seg-group">
            <button
              type="button"
              className={`yct-seg ${practiceMode === 'study' ? 'active' : ''}`}
              onClick={() => setPracticeMode('study')}
            >
              Study Mode
            </button>
            <button
              type="button"
              className={`yct-seg ${practiceMode === 'test' ? 'active' : ''}`}
              onClick={() => { setPracticeMode('test'); setRevealedIds({}); }}
            >
              Test Mode
            </button>
          </div>
          {overallStats.attempted > 0 && (
            confirmReset ? (
              <div className="yct-reset-confirm">
                <span>Reset progress?</span>
                <button type="button" className="btn btn-sm yct-danger-btn" onClick={handleResetProgress}>Yes</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmReset(false)}>No</button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmReset(true)}
                title="Reset local progress & bookmarks"
              >
                <RotateCcw size={14} /> Reset
              </button>
            )
          )}
        </div>
      </div>

      {/* VIEW 1: All 10 Units Overview Grid (when selectedUnitNum === null) */}
      {!activeUnit && !selectedTopicSlug && (
        <div className="yct-topic-grid">
          {indexData.units.map(u => {
            const coveredTopics = u.topics.filter(t => t.total > 0);
            const parts = Object.entries(u.bookParts || {});
            return (
              <article key={u.unitNumber} className={`yct-topic-card ${u.totalQuestions === 0 ? 'dimmed' : ''}`}>
                <div className="yct-topic-head">
                  <span className="yct-topic-code">Unit {u.romanNumeral}</span>
                  <span className="yct-total-badge">
                    {u.totalQuestions > 0 ? `${u.totalQuestions.toLocaleString()} Qs` : 'In YCT Vol-I'}
                  </span>
                </div>
                <h3 className="yct-topic-title">{u.title}</h3>
                {parts.length > 0 && (
                  <div className="yct-part-split">
                    {parts.map(([pName, cnt]) => (
                      <span key={pName} className="yct-part-badge em1">{pName}: {cnt}</span>
                    ))}
                  </div>
                )}
                {u.vol1Note && <p className="yct-unit-note-mini">{u.vol1Note}</p>}
                {coveredTopics.length > 0 && (
                  <div className="yct-subtopics">
                    {coveredTopics.slice(0, 4).map(t => (
                      <button
                        key={t.slug}
                        type="button"
                        className="yct-subtopic-chip"
                        onClick={() => {
                          setSelectedUnitNum(u.unitNumber);
                          openTopic(t.slug, 'all');
                        }}
                      >
                        <span className="yct-sub-label">{t.code} · {t.title}</span>
                        <span className="yct-sub-count">{t.total}</span>
                      </button>
                    ))}
                    {coveredTopics.length > 4 && (
                      <span className="yct-more-label">+{coveredTopics.length - 4} more syllabus topics</span>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm yct-open-btn"
                  disabled={u.totalQuestions === 0}
                  onClick={() => handleSelectUnit(u.unitNumber)}
                >
                  <Play size={14} /> {u.totalQuestions > 0 ? `Open Unit ${u.romanNumeral} (${u.totalQuestions.toLocaleString()} Qs)` : 'Covered in YCT Vol-I'}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* VIEW 2: Active Unit's Syllabus Topics Grid */}
      {activeUnit && !selectedTopicSlug && (
        activeUnit.totalQuestions === 0 ? (
          <div className="empty-mini">
            {activeUnit.vol1Note || 'No questions for this unit inside YCT Vol-II PDF.'}
          </div>
        ) : (
          <div className="yct-topic-grid">
            {visibleTopics.map(topic => {
              const tp = topicProgressMap[topic.slug] || { attempted: 0, correct: 0 };
              const pct = topic.total > 0 ? Math.min(100, Math.round((tp.attempted / topic.total) * 100)) : 0;
              const disabled = topic.filteredTotal === 0;
              return (
                <article key={topic.slug} className={`yct-topic-card ${disabled ? 'dimmed' : ''}`}>
                  <div className="yct-topic-head">
                    <span className="yct-topic-code">Unit {activeUnit.romanNumeral} · {topic.code}</span>
                    <span className="yct-total-badge">
                      {topic.total > 0 ? `${topic.filteredTotal} Qs` : 'Vol-I'}
                    </span>
                  </div>
                  <h3 className="yct-topic-title">{topic.title}</h3>
                  <div className="yct-part-split">
                    {Object.entries(topic.bookParts || {}).map(([pName, cnt]) => (
                      <span
                        key={pName}
                        className={`yct-part-badge ${pName.includes('II') ? 'em2' : 'em1'}`}
                      >
                        {pName}: {cnt}
                      </span>
                    ))}
                    {tp.attempted > 0 && (
                      <span className="yct-prog-text">{tp.attempted}/{topic.total} done</span>
                    )}
                  </div>
                  <div className="yct-prog-bar" aria-hidden="true">
                    <div className="yct-prog-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="yct-subtopics">
                    {topic.subtopics.map(st => (
                      <button
                        key={st.title}
                        type="button"
                        className="yct-subtopic-chip"
                        disabled={disabled || st.count === 0}
                        onClick={() => openTopic(topic.slug, st.title)}
                      >
                        <span className="yct-sub-label">{st.title}</span>
                        <span className="yct-sub-count">{st.count}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm yct-open-btn"
                    disabled={disabled}
                    onClick={() => openTopic(topic.slug, 'all')}
                  >
                    <Play size={14} /> {disabled ? 'Not in YCT Vol-II' : `Practice All ${topic.filteredTotal} Qs`}
                  </button>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* VIEW 3: Active Topic Questions List */}
      {selectedTopicSlug && (
        <div className="yct-topic-view">
          <div className="yct-topic-view-header">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedTopicSlug('')}
            >
              <ArrowLeft size={15} /> {activeUnit ? `Unit ${activeUnit.romanNumeral} Topics` : 'Back'}
            </button>
            <div className="yct-topic-view-title">
              <span className="yct-topic-code">
                Unit {activeTopicMeta?.romanNumeral} · {activeTopicMeta?.code}
              </span>
              <h3>{activeTopicMeta?.title}</h3>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!filteredQuestions.length}
              onClick={startQuickQuiz}
            >
              <Sparkles size={14} /> Quick {Math.min(25, filteredQuestions.length || 25)}-Q Quiz
            </button>
          </div>

          {activeTopicMeta && (
            <div className="yct-sub-filter-row">
              <button
                type="button"
                className={`yct-filter-chip ${subtopicFilter === 'all' ? 'active' : ''}`}
                onClick={() => { setSubtopicFilter('all'); setFilterProgressSnap(progress); setPage(1); }}
              >
                All Subtopics ({activeTopicMeta.total})
              </button>
              {activeTopicMeta.subtopics.map(st => (
                <button
                  key={st.title}
                  type="button"
                  className={`yct-filter-chip ${subtopicFilter === st.title ? 'active' : ''}`}
                  onClick={() => { setSubtopicFilter(st.title); setFilterProgressSnap(progress); setPage(1); }}
                >
                  {st.title} ({st.count})
                </button>
              ))}
            </div>
          )}

          <div className="yct-filter-bar">
            <div className="yct-search-wrap">
              <Search size={15} className="yct-search-icon" />
              <input
                type="search"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Search question, formula, exam (SSC JE, ESE, UPPCL), or YCT #…"
                className="yct-search-input"
              />
            </div>
            <div className="yct-status-wrap">
              <Filter size={14} />
              <select
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value);
                  setFilterProgressSnap(progress);
                  setPage(1);
                }}
                aria-label="Filter by attempt status"
              >
                <option value="all">All Status</option>
                <option value="unattempted">Unattempted</option>
                <option value="wrong">Incorrect Only</option>
                <option value="bookmarked">Bookmarked</option>
                <option value="tricky">Diagram / Statement / Match</option>
                <option value="diagram">Diagram / Circuit Only</option>
              </select>
            </div>
            {practiceMode === 'test' && pageQuestions.length > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={revealAllOnPage}>
                <Eye size={14} /> Check Page
              </button>
            )}
          </div>

          <div className="yct-result-count" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span>
              Showing {filteredQuestions.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredQuestions.length)} of {filteredQuestions.length} matching questions
            </span>
            {filterListDirty && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={refreshFilterList}
                title="Re-apply status filter with your latest attempts"
              >
                <RotateCcw size={13} /> Refresh List
              </button>
            )}
          </div>

          {loadingTopic ? (
            <div className="yct-loading-card">
              <div className="yct-spinner" />
              <p>Loading syllabus topic questions…</p>
            </div>
          ) : topicError ? (
            <div className="yct-error-card"><p>{topicError}</p></div>
          ) : pageQuestions.length === 0 ? (
            <div className="empty-mini">
              No questions match your current filter. Try clearing the search or changing status.
            </div>
          ) : (
            <div className="yct-qlist">
              {pageQuestions.map((q, idx) => {
                const saved = progress.answers[q.id];
                const isRevealed = practiceMode === 'study'
                  ? Boolean(revealedIds[q.id] || saved)
                  : Boolean(revealedIds[q.id]);
                const isBookmarked = Boolean(progress.bookmarks[q.id]);
                const displayNo = (safePage - 1) * PAGE_SIZE + idx + 1;
                const qMeta = classifyQuestionStructure(q);

                return (
                  <article key={q.id} className={`yct-qcard ${qMeta.isDiagram ? 'has-diagram' : ''}`}>
                    <div className="yct-qcard-top">
                      <div className="yct-qcard-badges">
                        <span className="yct-qnum">#{displayNo}</span>
                        {q.volume && <span className="yct-meta-tag">{q.volume}</span>}
                        <span className={`yct-part-badge ${q.bookPart?.includes('II') ? 'em2' : 'em1'}`}>
                          {q.bookPart}
                        </span>
                        <span className="yct-meta-tag">{q.chapter}</span>
                        <span className="yct-meta-tag">YCT Q{q.yctNumber} · p.{q.page}</span>
                        <QuestionTypeTags meta={qMeta} />
                      </div>
                      <button
                        type="button"
                        className={`yct-bm-btn ${isBookmarked ? 'active' : ''}`}
                        onClick={() => toggleBookmark(q.id)}
                        title={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                      >
                        <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <StructuredQuestionStem question={q.question} meta={qMeta} />

                    <YctPdfCropBlock
                      q={q}
                      part="question"
                      autoOpen={qMeta.shouldAutoCropQ}
                      onOpenFullPage={openPdfForQuestion}
                    />

                    <div className="yct-options">
                      {['A', 'B', 'C', 'D'].map(key => {
                        const isSelected = saved?.selected === key;
                        let cls = 'yct-opt';
                        if (isRevealed) {
                          if (key === q.correctKey) cls += ' correct';
                          else if (isSelected && key !== q.correctKey) cls += ' wrong';
                        } else if (isSelected) cls += ' selected';
                        return (
                          <button
                            key={key}
                            type="button"
                            className={cls}
                            onClick={() => handleSelectOption(q, key)}
                          >
                            <span className="yct-opt-key">{key}</span>
                            <span className="yct-opt-text">{q.options[key]}</span>
                            {isRevealed && key === q.correctKey && <CheckCircle2 size={16} className="yct-opt-icon ok" />}
                            {isRevealed && isSelected && key !== q.correctKey && <XCircle size={16} className="yct-opt-icon err" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="yct-qcard-footer">
                      <span className="yct-sub-tag">{q.subtopic}</span>
                      <div className="yct-footer-actions">
                        <button
                          type="button"
                          className="yct-pdf-chip"
                          onClick={() => openPdfForQuestion(q)}
                          title={`Open exact ${q.volume || 'PDF'} Page ${q.page}`}
                        >
                          <FileImage size={13} /> Exact PDF ({q.volume || 'Vol'} · p.{q.page})
                        </button>
                        <button type="button" className="yct-reveal-btn" onClick={() => toggleReveal(q.id)}>
                          {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                          {isRevealed ? 'Hide Solution' : 'Show Solution'}
                        </button>
                      </div>
                    </div>

                    {isRevealed && (
                      <div className="yct-explanation">
                        <div className="yct-exp-head">
                          <strong>Correct Answer: ({q.correctKey})</strong>
                          {saved && (
                            <span className={saved.isCorrect ? 'yct-verdict ok' : 'yct-verdict err'}>
                              {saved.isCorrect ? 'You got it right' : `Your choice: (${saved.selected})`}
                            </span>
                          )}
                        </div>
                        <p>{q.explanation}</p>
                        <YctPdfCropBlock
                          q={q}
                          part="answer"
                          autoOpen={true}
                          onOpenFullPage={openPdfForQuestion}
                        />
                        {q.sourceExams?.length > 0 && (
                          <div className="yct-exams">
                            {q.sourceExams.map((ex, i) => (
                              <span key={i} className="yct-exam-tag">{ex}</span>
                            ))}
                          </div>
                        )}
                        <TeacherExplainBox
                          q={q}
                          unitTitle={activeTopicMeta?.unitTitle || ''}
                          topicTitle={activeTopicMeta?.title || ''}
                          meta={qMeta}
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="yct-pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage <= 1}
                onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              >
                <ChevronLeft size={15} /> Prev
              </button>
              <span className="yct-page-info">Page {safePage} of {totalPages}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safePage >= totalPages}
                onClick={() => { setPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      )}

      <PdfPagePreviewModal modal={pdfModal} onClose={() => setPdfModal(null)} />
    </section>
  );
}
