import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  RotateCcw,
  Bookmark,
  Sigma,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Filter,
  FileText,
  NotebookPen,
  Trash2,
  PlayCircle,
  Headphones
} from 'lucide-react';
import { api } from '../utils/api';
import MathText, { FormulaBlock } from '../components/MathText';
import PyqCard from '../components/PyqCard';
import YctNotesPanel from '../components/YctNotesPanel';
import FormulaFlashcards from '../components/FormulaFlashcards';
import AudioRevisionPlayer from '../components/AudioRevisionPlayer';
import { getNoteDeepLink } from '../utils/yctNotesMap';
import { getActiveAccountUid } from '../utils/accountStorage';
import { YctPdfCropBlock, PdfPagePreviewModal, resolveSourcePdf } from '../components/YctQuestionEnhancers';
import { PyqPdfCropBlock, PyqPdfPageModal } from '../components/PyqPdfEnhancers';
import { TeacherExplainBox } from '../components/TeacherExplanationView.jsx';
import {
  loadMistakesStore,
  recordMistake,
  markMistakeReviewed,
  removeMistake,
  getStageLabel,
  getReviewCountdownLabel,
  getEffectiveNextReviewAt,
  isMistakeMastered,
  isMistakeLearning,
  isMistakeDue,
  MASTERED_STREAK_TARGET
} from '../utils/mistakeNotebook';
import { loadExtraDrivePyqs } from '../utils/extraPyqLoader';
import { loadExtraPyqProgress, toggleExtraPyqRevision } from '../utils/extraPyqProgress';

export default function RevisionPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [serverMistakes, setServerMistakes] = useState([]);
  const [localMistakes, setLocalMistakes] = useState(() => loadMistakesStore().items || {});
  const [removedMistakes, setRemovedMistakes] = useState(() => loadMistakesStore().removedKeys || {});
  const [driveBank, setDriveBank] = useState([]);
  const [driveProgress, setDriveProgress] = useState(() => loadExtraPyqProgress());
  const [filterMistakeKeys, setFilterMistakeKeys] = useState(null); // frozen key order while retrying on active filter
  const [focusDeckKeys, setFocusDeckKeys] = useState(null); // frozen key order while stepping through Focus Deck
  const activeUidRef = useRef(getActiveAccountUid());
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'topics');
  const [formulaViewMode, setFormulaViewMode] = useState('flashcards'); // 'sheet' | 'flashcards'
  const [mistakeStageFilter, setMistakeStageFilter] = useState('due');
  const [mistakeSourceFilter, setMistakeSourceFilter] = useState('all');
  const [focusMode, setFocusMode] = useState(() => searchParams.get('focus') === '1');
  const [focusIndex, setFocusIndex] = useState(0);
  const [focusSessionStats, setFocusSessionStats] = useState({ reviewed: 0, correct: 0, masteredNow: 0 });
  const [retryState, setRetryState] = useState({});
  const [creatingRetest, setCreatingRetest] = useState(false);
  const [retestError, setRetestError] = useState('');
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [yctPdfModal, setYctPdfModal] = useState(null);
  const [pyqPdfModal, setPyqPdfModal] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRevision = (topicIds = selectedTopicIds) => {
    setLoading(true);
    Promise.all([
      api.getRevision(topicIds),
      api.getMistakes().catch(() => ({ mistakes: [] }))
    ])
      .then(([rev, mist]) => {
        const ms = loadMistakesStore();
        setData(rev);
        setServerMistakes(mist?.mistakes || []);
        setLocalMistakes(ms.items || {});
        setRemovedMistakes(ms.removedKeys || {});
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
    if (searchParams.get('focus') === '1') {
      setFocusMode(true);
    }
  }, [searchParams]);

  useEffect(() => {
    loadRevision([]);
    let active = true;
    loadExtraDrivePyqs()
      .then((bank) => {
        if (active && Array.isArray(bank?.questions)) {
          setDriveBank(bank.questions);
        }
      })
      .catch(() => {});
    const refreshMistakesLocal = () => {
      const ms = loadMistakesStore();
      const nextItems = ms.items || {};
      const nextRemoved = ms.removedKeys || {};
      const nextDrive = loadExtraPyqProgress();
      setLocalMistakes((prev) => (JSON.stringify(prev) === JSON.stringify(nextItems) ? prev : nextItems));
      setRemovedMistakes((prev) => (JSON.stringify(prev) === JSON.stringify(nextRemoved) ? prev : nextRemoved));
      setDriveProgress((prev) => (JSON.stringify(prev) === JSON.stringify(nextDrive) ? prev : nextDrive));
    };
    const onSwitch = (event) => {
      const nextUid = String(event?.detail?.uid ?? getActiveAccountUid());
      const explicitChange = event?.detail?.isAccountChange;
      const prevUid = activeUidRef.current;
      const isRealAccountSwitch =
        explicitChange === true ||
        (explicitChange !== false &&
          Boolean((prevUid && nextUid && prevUid !== nextUid) || (prevUid && !nextUid)));
      activeUidRef.current = nextUid;
      if (isRealAccountSwitch) {
        setSelectedTopicIds([]);
        setRetryState({});
        setFilterMistakeKeys(null);
        setFocusDeckKeys(null);
        setFocusIndex(0);
        loadRevision([]);
      } else {
        refreshMistakesLocal();
      }
    };
    const onStateChange = (e) => {
      if (e?.detail?.kind === 'mistakes' || e?.detail?.kind === 'restore' || e?.detail?.kind === 'extra_pyq') {
        refreshMistakesLocal();
      }
    };
    window.addEventListener('ae-eee-account-switched', onSwitch);
    window.addEventListener('ae-eee-syllabus-changed', refreshMistakesLocal);
    window.addEventListener('ae-eee-state-changed', onStateChange);
    return () => {
      active = false;
      window.removeEventListener('ae-eee-account-switched', onSwitch);
      window.removeEventListener('ae-eee-syllabus-changed', refreshMistakesLocal);
      window.removeEventListener('ae-eee-state-changed', onStateChange);
    };
  }, []);

  const changeTab = (tab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const toggleTopicSelection = (id) => {
    const next = selectedTopicIds.includes(id)
      ? selectedTopicIds.filter(t => t !== id)
      : [...selectedTopicIds, id];
    setSelectedTopicIds(next);
    loadRevision(next);
  };

  const markTopicReviewed = async (topicId) => {
    await api.toggleRevision('topic', topicId, { markReviewed: true });
    loadRevision(selectedTopicIds);
  };

  // Merge server incorrect PYQs & generated practice with local YCT/reviewed mistake notebook
  const unifiedMistakes = useMemo(() => {
    const map = new Map();

    Object.values(localMistakes || {}).forEach((item) => {
      if (item && item.key) map.set(item.key, { ...item, inLocal: true });
    });

    (serverMistakes || []).forEach((m) => {
      const source = m.kind === 'practice' ? 'practice' : 'pyq';
      const key = `${source}:${m.id}`;
      const existing = map.get(key);
      const removedIso = removedMistakes?.[key];
      if (!existing && removedIso) {
        const delMs = new Date(removedIso).getTime();
        const attMs = m.latestAttempt?.attempted_at ? new Date(m.latestAttempt.attempted_at).getTime() : 0;
        if (Number.isFinite(delMs) && delMs >= attMs) {
          return;
        }
      }
      const firstSrc = Array.isArray(m.sources) && m.sources.length > 0 ? m.sources[0] : null;
      if (existing) {
        map.set(key, {
          ...existing,
          questionText: existing.questionText || m.questionText,
          options: Object.keys(existing.options || {}).length ? existing.options : m.options || {},
          correctOption: existing.correctOption || m.verifiedAnswer || m.correctOption || '',
          explanation: existing.explanation || m.explanation || '',
          topicTitle: existing.topicTitle || m.topicTitle || m.topic_title || '',
          unitNumber: existing.unitNumber || m.unitNumber || m.unit_number || null,
          paperSlug: existing.paperSlug || firstSrc?.paperSlug || '',
          driveFileId: existing.driveFileId || firstSrc?.driveFileId || '',
          sourcePdf: existing.sourcePdf || firstSrc?.source_pdf || '',
          pdfPage: existing.pdfPage ?? firstSrc?.pdf_page ?? null,
          questionNumber: existing.questionNumber ?? firstSrc?.question_number ?? null,
          y0: existing.y0 ?? firstSrc?.y0 ?? null,
          y1: existing.y1 ?? firstSrc?.y1 ?? null,
          sources: existing.sources || m.sources || null,
          sourceLabel: m.sourceLabel || (source === 'pyq' ? 'Official PYQ' : 'Generated Practice'),
          serverKind: source
        });
      } else {
        map.set(key, {
          key,
          id: String(m.id),
          source,
          sourceLabel: m.sourceLabel || (source === 'pyq' ? 'Official PYQ' : 'Generated Practice'),
          unitNumber: m.unitNumber || m.unit_number || null,
          topicTitle: m.topicTitle || m.topic_title || (m.topics?.[0]?.title || ''),
          questionText: m.questionText || '',
          options: m.options || {},
          correctOption: m.verifiedAnswer || m.correctOption || '',
          lastSelectedOption: m.latestAttempt?.selected_option || '',
          explanation: m.explanation || '',
          page: firstSrc?.pdf_page ?? null,
          paperSlug: firstSrc?.paperSlug || '',
          driveFileId: firstSrc?.driveFileId || '',
          sourcePdf: firstSrc?.source_pdf || '',
          pdfPage: firstSrc?.pdf_page ?? null,
          questionNumber: firstSrc?.question_number ?? null,
          y0: firstSrc?.y0 ?? null,
          y1: firstSrc?.y1 ?? null,
          sources: m.sources || null,
          stage: 0,
          wrongCount: 1,
          correctStreak: 0,
          nextReviewAt: 0,
          inLocal: false,
          serverKind: source
        });
      }
    });

    // Merge 7 Drive PYQ bookmarked & in-revision items not already tracked as mistakes
    const driveById = new Map((driveBank || []).map((q) => [String(q.id), q]));
    const driveIds = new Set([
      ...Object.keys(driveProgress?.revision || {}),
      ...Object.keys(driveProgress?.bookmarks || {})
    ]);
    driveIds.forEach((qid) => {
      const key = `extra_pyq:${qid}`;
      if (map.has(key)) return;
      if (removedMistakes?.[key]) return;
      const item = driveById.get(String(qid));
      if (!item) return;
      const isRev = Boolean(driveProgress?.revision?.[qid]);
      const isBm = Boolean(driveProgress?.bookmarks?.[qid]);
      map.set(key, {
        key,
        id: String(item.id),
        source: 'extra_pyq',
        sourceLabel: isRev ? '7 Drive PYQ · Revision' : '7 Drive PYQ · Bookmarked',
        isDriveSaved: true,
        isDriveRevision: isRev,
        isDriveBookmarked: isBm,
        unitNumber: item.unitNumber || null,
        topicTitle: item.topicTitle || item.paperLabel || '7 Drive PYQ',
        questionText: item.questionText || '',
        options: item.options || {},
        correctOption: item.verifiedAnswer || item.pdfTick || '',
        lastSelectedOption: driveProgress?.attempts?.[qid]?.selectedOption || '',
        explanation: item.explanation || '',
        paperSlug: item.paperSlug || '',
        driveFileId: item.driveFileId || '',
        sourcePdf: item.sourcePdf || '',
        pdfPage: item.pdfPage ?? null,
        questionNumber: item.questionNumber ?? null,
        y0: item.y0 ?? null,
        y1: item.y1 ?? null,
        stage: 0,
        wrongCount: 0,
        correctStreak: 0,
        nextReviewAt: 0,
        inLocal: false
      });
    });

    return Array.from(map.values()).sort(
      (a, b) => getEffectiveNextReviewAt(a) - getEffectiveNextReviewAt(b)
    );
  }, [localMistakes, removedMistakes, serverMistakes, driveBank, driveProgress]);

  const mistakeCounts = useMemo(() => {
    const now = Date.now();
    const newDue = unifiedMistakes.filter(m => !isMistakeMastered(m) && !isMistakeLearning(m)).length;
    const learningItems = unifiedMistakes.filter(m => isMistakeLearning(m));
    const learningDue = learningItems.filter(m => isMistakeDue(m, now)).length;
    const learningScheduled = learningItems.length - learningDue;
    return {
      all: unifiedMistakes.length,
      due: unifiedMistakes.filter(m => !isMistakeMastered(m) && isMistakeDue(m, now)).length,
      newDue,
      learningDue,
      learningScheduled,
      upcoming: learningItems.length,
      mastered: unifiedMistakes.filter(m => isMistakeMastered(m)).length
    };
  }, [unifiedMistakes]);

  const matchesMistakeFilter = (m, stageFilter, sourceFilter, now) => {
    if (sourceFilter !== 'all' && m.source !== sourceFilter) return false;
    if (stageFilter === 'due') return !isMistakeMastered(m) && isMistakeDue(m, now);
    if (stageFilter === 'upcoming') return isMistakeLearning(m);
    if (stageFilter === 'mastered') return isMistakeMastered(m);
    return true;
  };

  const filteredMistakes = useMemo(() => {
    const now = Date.now();
    if (filterMistakeKeys && mistakeStageFilter !== 'all') {
      const byKey = new Map(unifiedMistakes.map((m) => [m.key, m]));
      return filterMistakeKeys
        .map((k) => byKey.get(k))
        .filter((m) => Boolean(m) && (mistakeSourceFilter === 'all' || m.source === mistakeSourceFilter));
    }
    return unifiedMistakes.filter((m) => matchesMistakeFilter(m, mistakeStageFilter, mistakeSourceFilter, now));
  }, [unifiedMistakes, mistakeStageFilter, mistakeSourceFilter, filterMistakeKeys]);

  const dueQueue = useMemo(() => {
    const now = Date.now();
    return unifiedMistakes.filter((m) => !isMistakeMastered(m) && isMistakeDue(m, now));
  }, [unifiedMistakes]);

  const handleRetryOption = (item, optionKey) => {
    if (retryState[item.key]?.answered) return;
    const isCorrect = optionKey === item.correctOption;

    // Ensure item is stored locally before advancing spaced-repetition stage
    if (!item.inLocal) {
      recordMistake({
        id: item.id,
        source: item.source,
        unitNumber: item.unitNumber,
        topicTitle: item.topicTitle,
        questionText: item.questionText,
        options: item.options,
        correctOption: item.correctOption,
        selectedOption: item.lastSelectedOption || optionKey,
        explanation: item.explanation,
        bookPart: item.bookPart,
        page: item.page,
        volume: item.volume,
        yctNumber: item.yctNumber,
        paperSlug: item.paperSlug,
        driveFileId: item.driveFileId,
        sourcePdf: item.sourcePdf,
        pdfPage: item.pdfPage,
        questionNumber: item.questionNumber,
        y0: item.y0,
        y1: item.y1,
        sources: item.sources
      });
    }
    // Snapshot current visible keys before updating state so the retried card stays visible with feedback
    if (focusMode && !focusDeckKeys) {
      const baseDeck = dueQueue.length > 0 ? dueQueue : filteredMistakes;
      setFocusDeckKeys(baseDeck.map((m) => m.key));
    }
    if (!filterMistakeKeys && mistakeStageFilter !== 'all') {
      const now = Date.now();
      setFilterMistakeKeys(
        unifiedMistakes
          .filter((m) => matchesMistakeFilter(m, mistakeStageFilter, mistakeSourceFilter, now))
          .map((m) => m.key)
      );
    }

    const updated = markMistakeReviewed(item.key, isCorrect);
    const ms = loadMistakesStore();
    setLocalMistakes(ms.items || {});
    setRemovedMistakes(ms.removedKeys || {});
    const newlyMastered = Boolean(isCorrect && updated && isMistakeMastered(updated) && !isMistakeMastered(item));
    setFocusSessionStats((s) => ({
      reviewed: s.reviewed + 1,
      correct: s.correct + (isCorrect ? 1 : 0),
      masteredNow: s.masteredNow + (newlyMastered ? 1 : 0)
    }));
    setRetryState(prev => ({
      ...prev,
      [item.key]: {
        answered: true,
        selected: optionKey,
        isCorrect,
        streak: Number(updated?.correctStreak || 0),
        newlyMastered,
        nextLabel: updated ? getStageLabel(updated.stage, updated.correctStreak) : ''
      }
    }));

    // Also update server attempt history for PYQs / Generated Practice
    if (item.source === 'pyq' || item.source === 'practice') {
      api.submitAttempt({
        questionKind: item.source,
        questionId: Number(item.id),
        selectedOption: optionKey
      }).catch(() => {});
    }
  };

  const handleRemoveMistake = (key) => {
    removeMistake(key);
    const ms = loadMistakesStore();
    setLocalMistakes(ms.items || {});
    setRemovedMistakes(ms.removedKeys || {});
    setFilterMistakeKeys((prev) => (prev ? prev.filter((k) => k !== key) : prev));
  };

  const handleRateCard = (item, rating) => {
    if (!item) return;
    if (!item.inLocal) {
      recordMistake({
        id: item.id,
        source: item.source,
        unitNumber: item.unitNumber,
        topicTitle: item.topicTitle,
        questionText: item.questionText,
        options: item.options,
        correctOption: item.correctOption,
        selectedOption: item.lastSelectedOption || '',
        explanation: item.explanation,
        bookPart: item.bookPart,
        page: item.page,
        volume: item.volume,
        yctNumber: item.yctNumber,
        paperSlug: item.paperSlug,
        driveFileId: item.driveFileId,
        sourcePdf: item.sourcePdf,
        pdfPage: item.pdfPage,
        questionNumber: item.questionNumber,
        y0: item.y0,
        y1: item.y1,
        sources: item.sources
      });
    }
    if (!filterMistakeKeys && mistakeStageFilter !== 'all') {
      const now = Date.now();
      setFilterMistakeKeys(
        unifiedMistakes
          .filter((m) => matchesMistakeFilter(m, mistakeStageFilter, mistakeSourceFilter, now))
          .map((m) => m.key)
      );
    }
    let updated = null;
    if (rating === 'again') {
      updated = markMistakeReviewed(item.key, false);
    } else if (rating === 'good') {
      updated = markMistakeReviewed(item.key, true);
    } else if (rating === 'easy') {
      // Advance immediately to mastered (3-streak) / clear from Drive revision queue
      updated = markMistakeReviewed(item.key, true);
      if (updated && Number(updated.correctStreak || 0) < MASTERED_STREAK_TARGET) {
        updated = markMistakeReviewed(item.key, true);
      }
      if (updated && Number(updated.correctStreak || 0) < MASTERED_STREAK_TARGET) {
        updated = markMistakeReviewed(item.key, true);
      }
      if (item.source === 'extra_pyq' && driveProgress?.revision?.[item.id]) {
        const res = toggleExtraPyqRevision(item.id);
        setDriveProgress(res.progress);
      }
    }
    const ms = loadMistakesStore();
    setLocalMistakes(ms.items || {});
    setRemovedMistakes(ms.removedKeys || {});
    const isGood = rating !== 'again';
    const newlyMastered = Boolean(isGood && updated && isMistakeMastered(updated) && !isMistakeMastered(item));
    setRetryState((prev) => ({
      ...prev,
      [item.key]: {
        ...(prev[item.key] || {}),
        answered: true,
        selected: prev[item.key]?.selected || item.correctOption || '',
        isCorrect: isGood,
        streak: Number(updated?.correctStreak || 0),
        newlyMastered,
        nextLabel: updated ? getStageLabel(updated.stage, updated.correctStreak) : ''
      }
    }));
  };

  const handleLaunchMistakeRetest = async () => {
    setRetestError('');
    setCreatingRetest(true);
    try {
      const res = await api.createPracticeExam({ mode: 'incorrect', count: 30 });
      if (res?.attemptId) {
        navigate(`/exam/${res.attemptId}`);
      } else {
        setRetestError('No wrong PYQ or generated practice questions available for mock re-test yet.');
      }
    } catch (err) {
      setRetestError(err?.message || 'Could not create mistake re-test right now.');
    } finally {
      setCreatingRetest(false);
    }
  };

  if (loading && !data) return <div className="loading-state">Loading revision workspace...</div>;
  if (!data) return null;

  const openYctModal = (yq) => {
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
  };

  const renderMistakeStudyExtras = (item, isAnswered) => {
    const isYct = item.source === 'yct';
    const isPyq = item.source === 'pyq' || item.source === 'extra_pyq';

    // Smart legacy fallback for YCT items saved before volume/yctNumber were persisted
    const guessedVol =
      item.volume ||
      (/vol[\s._-]*(?:ii|2)/i.test(String(item.bookPart || item.id || '')) ? 'Vol-II' : 'Vol-I');
    const numMatch = String(item.id || '').match(/(\d+)$/);
    const guessedYctNum = item.yctNumber ?? (isYct && numMatch ? Number(numMatch[1]) : null);
    const hasYctCrop = isYct && Boolean(item.page);

    const pyqSourceObj =
      (Array.isArray(item.sources) && item.sources[0]) ||
      (item.paperSlug || item.pdfPage || item.sourcePdf
        ? {
            paperSlug: item.paperSlug || '',
            driveFileId: item.driveFileId || '',
            source_pdf: item.sourcePdf || '',
            pdf_page: item.pdfPage ?? item.page ?? null,
            question_number: item.questionNumber ?? null,
            y0: item.y0 ?? null,
            y1: item.y1 ?? null
          }
        : null);
    const hasPyqCrop = isPyq && Boolean(pyqSourceObj && (pyqSourceObj.paperSlug || pyqSourceObj.pdf_page || pyqSourceObj.source_pdf));

    return (
      <div className="mistake-study-extras">
        {hasYctCrop && (
          <YctPdfCropBlock
            q={{
              id: item.id,
              volume: guessedVol,
              page: item.page,
              yctNumber: guessedYctNum,
              question: item.questionText
            }}
            part="answer"
            autoOpen={Boolean(isAnswered)}
            onOpenFullPage={openYctModal}
          />
        )}
        {hasPyqCrop && (
          <PyqPdfCropBlock
            source={pyqSourceObj}
            autoOpen={Boolean(isAnswered)}
            variant="answer"
            label="Original Scanned Question Crop"
            onOpenFullPage={(payload) => setPyqPdfModal(payload)}
          />
        )}
        <TeacherExplainBox
          q={{
            id: `${item.source}-${item.id}`,
            question: item.questionText,
            options: item.options || {},
            correctKey: item.correctOption || '',
            explanation: item.explanation || '',
            sourceLabel: item.bookPart || item.topicTitle || ''
          }}
          unitTitle={item.unitNumber ? `Unit ${item.unitNumber}` : ''}
          topicTitle={item.topicTitle || ''}
        />
      </div>
    );
  };

  const {
    allTopics,
    revisionTopics,
    bookmarkedFormulas,
    highYieldFormulas,
    importantNotes,
    incorrectPyqs,
    attemptedPyqs
  } = data;

  return (
    <div className="revision-page">
      <div className="page-header-row">
        <div>
          <h1>Revision System</h1>
          <p className="muted-text">
            Revise bookmarked formulas, high-priority concepts, spaced-repetition mistakes, and topics marked for revision.
          </p>
        </div>
        <button
          type="button"
          className={`btn ${showTopicPicker ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setShowTopicPicker(s => !s)}
        >
          <Filter size={16} />
          {selectedTopicIds.length > 0
            ? `Filtered: ${selectedTopicIds.length} Selected Topic(s)`
            : 'Select Specific Topics to Revise'}
        </button>
      </div>

      {showTopicPicker && (
        <div className="topic-picker-panel">
          <div className="topic-picker-header">
            <strong>Select Only the Topics You Want to Revise:</strong>
            <div className="picker-btns">
              <button
                type="button"
                className="btn-link"
                onClick={() => { setSelectedTopicIds([]); loadRevision([]); }}
              >
                Clear Filter (Show All)
              </button>
            </div>
          </div>
          <div className="topic-picker-chips">
            {allTopics.map(t => (
              <button
                key={t.id}
                type="button"
                className={`chip-toggle ${selectedTopicIds.includes(t.id) ? 'active' : ''}`}
                onClick={() => toggleTopicSelection(t.id)}
              >
                U{t.roman_numeral}: {t.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Revision Tabs */}
      <div className="revision-tabs">
        <button type="button" className={`rev-tab ${activeTab === 'mistakes' ? 'active' : ''}`} onClick={() => changeTab('mistakes')}>
          <NotebookPen size={15} /> Mistake Notebook ({mistakeCounts.due} due · {mistakeCounts.all})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'topics' ? 'active' : ''}`} onClick={() => changeTab('topics')}>
          <RotateCcw size={15} /> Topics for Revision ({revisionTopics.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'formulas' ? 'active' : ''}`} onClick={() => changeTab('formulas')}>
          <Sigma size={15} /> Formula Revision ({bookmarkedFormulas.length} saved • {highYieldFormulas.length} high-yield)
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => changeTab('notes')}>
          <BookOpen size={15} /> Quick Notes &amp; Concepts ({importantNotes.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'incorrect' ? 'active' : ''}`} onClick={() => changeTab('incorrect')}>
          <AlertCircle size={15} /> Incorrect PYQs ({incorrectPyqs.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'attempted' ? 'active' : ''}`} onClick={() => changeTab('attempted')}>
          <CheckCircle2 size={15} /> Previously Attempted ({attemptedPyqs.length})
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'yct-notes' ? 'active' : ''}`} onClick={() => changeTab('yct-notes')}>
          <FileText size={15} /> YCT Capsule Notes (174 pp.)
        </button>
        <button type="button" className={`rev-tab ${activeTab === 'audio' ? 'active' : ''}`} onClick={() => changeTab('audio')}>
          <Headphones size={15} /> Audio Playlist
        </button>
      </div>

      {/* Unified Mistake Notebook Tab */}
      {activeTab === 'mistakes' && (
        <div className="mistake-notebook-wrap">
          <div className="mistake-toolbar panel-card">
            <div>
              <h3>Spaced-Repetition Mistake Notebook</h3>
              <p className="muted-text small">
                <strong>3 consecutive right answers = Mastered.</strong> Intervals: <strong>Wrong → Now</strong> · <strong>1st → 1d</strong> · <strong>2nd → 3d</strong> · <strong>3rd → 7d (Mastered)</strong> · <strong>4th → 21d</strong>.
              </p>
            </div>
            <div className="mistake-toolbar-btns">
              <button
                type="button"
                className={`btn ${focusMode ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => {
                  const next = !focusMode;
                  setFocusMode(next);
                  setFocusDeckKeys(next && dueQueue.length > 0 ? dueQueue.map((m) => m.key) : null);
                  setFocusIndex(0);
                }}
              >
                <RotateCcw size={16} />
                {focusMode ? 'Exit Focus Deck' : `Start Focus Review (${dueQueue.length})`}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={creatingRetest}
                onClick={handleLaunchMistakeRetest}
              >
                <PlayCircle size={16} />
                {creatingRetest ? 'Preparing…' : 'Mock Re-test'}
              </button>
            </div>
          </div>

          <div className="sr-stats-strip">
            <div className="sr-stat-pill is-due">
              <strong>{mistakeCounts.due}</strong>
              <span>
                Due Now{mistakeCounts.learningDue > 0 ? ` (${mistakeCounts.newDue} new · ${mistakeCounts.learningDue} re-check)` : ''}
              </span>
            </div>
            <div className="sr-stat-pill is-learning">
              <strong>{mistakeCounts.upcoming}</strong>
              <span>
                Learning (1–2/3){mistakeCounts.learningDue > 0 ? ` · ${mistakeCounts.learningDue} ready` : ''}
              </span>
            </div>
            <div className="sr-stat-pill is-mastered"><strong>{mistakeCounts.mastered}</strong><span>Mastered (3/3)</span></div>
            <div className="sr-stat-pill"><strong>{focusSessionStats.reviewed}</strong><span>Reviewed Today</span></div>
          </div>

          {retestError && <div className="mistake-error-banner">{retestError}</div>}

          {focusMode ? (() => {
            const byKey = new Map(unifiedMistakes.map((m) => [m.key, m]));
            const deck = focusDeckKeys
              ? focusDeckKeys.map((k) => byKey.get(k)).filter(Boolean)
              : dueQueue.length > 0
                ? dueQueue
                : filteredMistakes;
            const safeIdx = Math.min(focusIndex, Math.max(0, deck.length - 1));
            const curItem = deck[safeIdx];
            if (!curItem) {
              return (
                <div className="panel-card sr-done-card">
                  <CheckCircle2 size={34} className="text-success" />
                  <h3>You cleared your due queue!</h3>
                  <p className="muted-text">
                    Session: {focusSessionStats.reviewed} reviewed · {focusSessionStats.correct} correct · {focusSessionStats.masteredNow} newly mastered.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setFocusDeckKeys(null);
                      setFocusMode(false);
                    }}
                  >
                    Back to Full Notebook
                  </button>
                </div>
              );
            }
            const retry = retryState[curItem.key];
            const opts = curItem.options || {};
            const optKeys = ['A', 'B', 'C', 'D'].filter((k) => opts[k] !== undefined && opts[k] !== '');
            const curStreak = retry?.answered ? retry.streak : Number(curItem.correctStreak || 0);
            return (
              <div className="sr-focus-deck panel-card">
                <div className="sr-focus-head">
                  <div className="mistake-badges">
                    <span className="badge badge-blue">Card {safeIdx + 1} / {deck.length}</span>
                    {curItem.unitNumber && <span className="badge badge-gray">Unit {curItem.unitNumber}</span>}
                    <span className={`badge ${curStreak >= MASTERED_STREAK_TARGET ? 'badge-green' : 'badge-amber'}`}>
                      Streak {Math.min(curStreak, MASTERED_STREAK_TARGET)}/{MASTERED_STREAK_TARGET}
                    </span>
                  </div>
                  <span className="muted-text small">{getReviewCountdownLabel(curItem)}</span>
                </div>

                <div className="progress-bar-sm">
                  <div className="progress-bar-fill" style={{ width: `${Math.round(((safeIdx + 1) / deck.length) * 100)}%` }} />
                </div>

                <div className="mistake-question sr-focus-q">
                  <MathText text={curItem.questionText} />
                </div>

                <div className="mistake-options-grid">
                  {optKeys.map((k) => {
                    let cls = 'mistake-option-btn sr-tap-opt';
                    if (retry?.answered) {
                      if (k === curItem.correctOption) cls += ' is-correct';
                      else if (k === retry.selected && !retry.isCorrect) cls += ' is-wrong';
                    }
                    return (
                      <button
                        key={k}
                        type="button"
                        className={cls}
                        disabled={Boolean(retry?.answered)}
                        onClick={() => handleRetryOption(curItem, k)}
                      >
                        <span className="mistake-opt-key">{k}</span>
                        <span className="mistake-opt-text"><MathText text={String(opts[k])} /></span>
                      </button>
                    );
                  })}
                </div>

                {retry?.answered && (
                  <div className={`mistake-feedback ${retry.isCorrect ? 'ok' : 'bad'}`}>
                    <strong>
                      {retry.isCorrect
                        ? retry.newlyMastered
                          ? `Mastered! 3 consecutive correct answers — scheduled for ${retry.nextLabel}.`
                          : `Correct! Streak ${retry.streak}/${MASTERED_STREAK_TARGET} → ${retry.nextLabel}.`
                        : `Incorrect — streak reset to 0/${MASTERED_STREAK_TARGET}. Correct answer: (${curItem.correctOption}).`}
                    </strong>
                    {curItem.explanation && (
                      <div className="mistake-explanation"><MathText text={curItem.explanation} /></div>
                    )}
                  </div>
                )}

                {renderMistakeStudyExtras(curItem, Boolean(retry?.answered))}

                <div className="sr-rating-row" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  <span className="muted-text small" style={{ alignSelf: 'center', marginRight: 4 }}>Rate Recall:</span>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleRateCard(curItem, 'again')}>
                    Again (Now)
                  </button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleRateCard(curItem, 'good')}>
                    Good (+1 Step)
                  </button>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => handleRateCard(curItem, 'easy')}>
                    Easy (Mastered)
                  </button>
                </div>

                <div className="sr-focus-nav">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={safeIdx === 0}
                    onClick={() => setFocusIndex((i) => Math.max(0, i - 1))}
                  >
                    Previous
                  </button>
                  {curItem.unitNumber && (
                    <Link to={getNoteDeepLink({ unitNumber: curItem.unitNumber })} className="btn btn-secondary">
                      <FileText size={14} /> Unit {curItem.unitNumber} Notes
                    </Link>
                  )}
                  {focusDeckKeys && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setFilterMistakeKeys(null);
                        setFocusDeckKeys(dueQueue.length > 0 ? dueQueue.map((m) => m.key) : null);
                        setFocusIndex(0);
                      }}
                      title="Refresh queue with remaining due cards"
                    >
                      <RotateCcw size={14} /> Refresh Queue ({dueQueue.length})
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      if (safeIdx + 1 >= deck.length) {
                        setFilterMistakeKeys(null);
                        setFocusDeckKeys(dueQueue.length > 0 ? dueQueue.map((m) => m.key) : null);
                        setFocusIndex(0);
                      } else {
                        setFocusIndex((i) => i + 1);
                      }
                    }}
                  >
                    {safeIdx + 1 >= deck.length ? (dueQueue.length > 0 ? 'Refresh Queue' : 'Finish Queue') : 'Next Card'}
                  </button>
                </div>
              </div>
            );
          })() : (
            <>
              <div className="mistake-filter-bar">
                <div className="mistake-chip-group">
                  {[
                    { key: 'due', label: `Due Now (${mistakeCounts.due})` },
                    { key: 'upcoming', label: `Learning (${mistakeCounts.upcoming})` },
                    { key: 'mastered', label: `Mastered (${mistakeCounts.mastered})` },
                    { key: 'all', label: `All (${mistakeCounts.all})` }
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`chip-toggle ${mistakeStageFilter === f.key ? 'active' : ''}`}
                      onClick={() => {
                        setMistakeStageFilter(f.key);
                        setFilterMistakeKeys(null);
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                  {filterMistakeKeys && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setFilterMistakeKeys(null)}
                      title="Refresh this list with your updated statuses"
                    >
                      <RotateCcw size={13} /> Refresh List
                    </button>
                  )}
                </div>

                <div className="mistake-chip-group">
                  {[
                    { key: 'all', label: 'All Sources' },
                    { key: 'yct', label: 'YCT Vol I & II' },
                    { key: 'pyq', label: 'Official PYQ' },
                    { key: 'extra_pyq', label: '7 Drive PYQs' },
                    { key: 'practice', label: 'Practice' }
                  ].map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      className={`chip-toggle ${mistakeSourceFilter === s.key ? 'active' : ''}`}
                      onClick={() => setMistakeSourceFilter(s.key)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredMistakes.length === 0 ? (
                <div className="empty-state">
                  {mistakeCounts.all === 0
                    ? 'No mistakes recorded yet! Wrong answers from YCT Practice, PYQ Bank, and Mock Exams will automatically appear here for spaced repetition.'
                    : 'No questions match this filter right now. Check Learning or All to review other items.'}
                </div>
              ) : (
                <div className="mistake-list">
                  {filteredMistakes.map((item) => {
                    const retry = retryState[item.key];
                    const sourceName =
                      item.source === 'yct'
                        ? (item.bookPart || 'YCT Practice')
                        : item.source === 'pyq'
                          ? 'Official PYQ'
                          : item.source === 'extra_pyq'
                            ? '7 Drive PYQ'
                            : 'Generated Practice';
                    const streak = retry?.answered ? retry.streak : Number(item.correctStreak || 0);
                    const mastered = isMistakeMastered(item) || Boolean(retry?.newlyMastered);
                    const stageLabel = retry?.nextLabel || getReviewCountdownLabel(item);
                    const opts = item.options || {};
                    const optKeys = ['A', 'B', 'C', 'D'].filter((k) => opts[k] !== undefined && opts[k] !== '');

                    return (
                      <div key={item.key} className="mistake-card panel-card">
                        <div className="mistake-card-head">
                          <div className="mistake-badges">
                            <span className="badge badge-blue">{sourceName}</span>
                            {item.unitNumber && <span className="badge badge-gray">Unit {item.unitNumber}</span>}
                            {item.topicTitle && <span className="badge badge-gray">{item.topicTitle}</span>}
                            {item.page && <span className="badge badge-gray">p. {item.page}</span>}
                            <span className={`badge ${mastered ? 'badge-green' : 'badge-amber'}`}>
                              {stageLabel}
                            </span>
                            <span className="badge badge-gray">
                              Streak {Math.min(streak, MASTERED_STREAK_TARGET)}/{MASTERED_STREAK_TARGET}
                            </span>
                            {item.wrongCount > 1 && (
                              <span className="muted-text small">Missed {item.wrongCount}x</span>
                            )}
                          </div>
                          {item.inLocal && (
                            <button
                              type="button"
                              className="mistake-remove-btn"
                              title="Remove from Mistake Notebook"
                              onClick={() => handleRemoveMistake(item.key)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>

                        <div className="mistake-question">
                          <MathText text={item.questionText} />
                        </div>

                        {optKeys.length > 0 && (
                          <div className="mistake-options-grid">
                            {optKeys.map((k) => {
                              let cls = 'mistake-option-btn';
                              if (retry?.answered) {
                                if (k === item.correctOption) cls += ' is-correct';
                                else if (k === retry.selected && !retry.isCorrect) cls += ' is-wrong';
                              }
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  className={cls}
                                  disabled={Boolean(retry?.answered)}
                                  onClick={() => handleRetryOption(item, k)}
                                >
                                  <span className="mistake-opt-key">{k}</span>
                                  <span className="mistake-opt-text"><MathText text={String(opts[k])} /></span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {retry?.answered && (
                          <div className={`mistake-feedback ${retry.isCorrect ? 'ok' : 'bad'}`}>
                            <strong>
                              {retry.isCorrect
                                ? retry.newlyMastered
                                  ? `Mastered! 3/3 streak hit → ${retry.nextLabel}`
                                  : `Correct! Streak ${retry.streak}/${MASTERED_STREAK_TARGET} → ${retry.nextLabel}`
                                : `Still incorrect. Streak reset to 0/${MASTERED_STREAK_TARGET}. Correct answer: (${item.correctOption}).`}
                            </strong>
                            {item.explanation && (
                              <div className="mistake-explanation">
                                <MathText text={item.explanation} />
                              </div>
                            )}
                          </div>
                        )}

                        {renderMistakeStudyExtras(item, Boolean(retry?.answered))}

                        <div className="sr-rating-row" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                          <span className="muted-text small" style={{ alignSelf: 'center', marginRight: 4 }}>Rate Recall:</span>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleRateCard(item, 'again')}>
                            Again (Now)
                          </button>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleRateCard(item, 'good')}>
                            Good (+1 Step)
                          </button>
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleRateCard(item, 'easy')}>
                            Easy (Mastered)
                          </button>
                        </div>

                        {item.unitNumber && (
                          <div className="mistake-card-footer">
                            <Link
                              to={getNoteDeepLink({ unitNumber: item.unitNumber })}
                              className="btn btn-sm btn-secondary"
                            >
                              <FileText size={13} /> Read Concept (Unit {item.unitNumber} Notes)
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'topics' && (
        <div className="revision-list">
          {revisionTopics.length === 0 ? (
            <div className="empty-state">
              No topics are currently marked for revision. Open any topic page and click <strong>Add to Revision</strong>!
            </div>
          ) : (
            revisionTopics.map(t => (
              <div key={t.id} className="rev-topic-card">
                <div className="rev-topic-top">
                  <div>
                    <span className="badge badge-blue">Unit {t.roman_numeral}: {t.unit_title}</span>
                    <h3><Link to={`/topic/${t.slug}`}>{t.title}</Link></h3>
                  </div>
                  <div className="rev-topic-actions">
                    <span className="muted-text small">Reviewed {t.review_count}x</span>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => markTopicReviewed(t.id)}>
                      Mark Reviewed Today
                    </button>
                  </div>
                </div>
                {t.quick_revision_notes && (
                  <div className="quick-rev-box mt-12">
                    <MathText text={t.quick_revision_notes} />
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'formulas' && (
        <div className="revision-formulas-wrap">
          <div className="formula-view-switch">
            <button
              type="button"
              className={`btn btn-sm ${formulaViewMode === 'flashcards' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFormulaViewMode('flashcards')}
            >
              Flashcards &amp; Rapid Quiz
            </button>
            <button
              type="button"
              className={`btn btn-sm ${formulaViewMode === 'sheet' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFormulaViewMode('sheet')}
            >
              Full Formula Sheet
            </button>
          </div>

          {formulaViewMode === 'flashcards' ? (
            <FormulaFlashcards formulas={[...bookmarkedFormulas, ...highYieldFormulas.filter(f => !bookmarkedFormulas.some(b => b.id === f.id))]} />
          ) : (
            <>
              {bookmarkedFormulas.length > 0 && (
                <>
                  <h3><Bookmark size={17} /> Your Bookmarked / Revision Formulas</h3>
                  <div className="formulas-grid mt-12">
                    {bookmarkedFormulas.map(f => (
                      <div key={f.id} className="formula-card formula-high-yield">
                        <div className="formula-card-top">
                          <div>
                            <Link to={`/topic/${f.topicSlug}`} className="badge badge-blue">
                              Unit {f.romanNumeral}: {f.topicTitle}
                            </Link>
                            <h4 className="mt-8">{f.title}</h4>
                          </div>
                        </div>
                        <div className="formula-display-box"><FormulaBlock latex={f.formulaLatex} /></div>
                        {f.shortcutTip && <div className="formula-shortcut"><MathText text={f.shortcutTip} /></div>}
                      </div>
                    ))}
                  </div>
                </>
              )}

              <h3 className="mt-24"><Sigma size={17} /> High-Yield Exam Formula Sheet</h3>
              <div className="formulas-grid mt-12">
                {highYieldFormulas.map(f => (
                  <div key={f.id} className="formula-card">
                    <div className="formula-card-top">
                      <div>
                        <Link to={`/topic/${f.topicSlug}`} className="badge badge-gray">
                          Unit {f.romanNumeral}: {f.topicTitle}
                        </Link>
                        <h4 className="mt-8">{f.title}</h4>
                      </div>
                    </div>
                    <div className="formula-display-box"><FormulaBlock latex={f.formulaLatex} /></div>
                    {f.unitsNote && <div className="formula-note">{f.unitsNote}</div>}
                    {f.shortcutTip && <div className="formula-shortcut"><MathText text={f.shortcutTip} /></div>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="revision-list">
          {importantNotes.length === 0 ? (
            <div className="empty-state">
              Bookmark or select topics above to view consolidated quick revision notes and important exam points.
            </div>
          ) : (
            importantNotes.map(n => (
              <div key={n.topic_id} className="rev-topic-card">
                <Link to={`/topic/${n.slug}`} className="badge badge-blue">Unit {n.roman_numeral}</Link>
                <h3 className="mt-8"><Link to={`/topic/${n.slug}`}>{n.title}</Link></h3>
                {n.quick_revision_notes && <MathText text={n.quick_revision_notes} />}
                {n.examPoints?.length > 0 && (
                  <ul className="points-list mt-12">
                    {n.examPoints.map((pt, i) => <li key={i}><MathText text={pt} /></li>)}
                  </ul>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'incorrect' && (
        <div className="pyq-list">
          {incorrectPyqs.length === 0 ? (
            <div className="empty-state">No incorrect PYQs recorded yet.</div>
          ) : (
            incorrectPyqs.map((q, i) => (
              <PyqCard key={q.id} pyq={q} indexLabel={`Retry #${i + 1}`} onStatusChange={() => loadRevision(selectedTopicIds)} />
            ))
          )}
        </div>
      )}

      {activeTab === 'attempted' && (
        <div className="pyq-list">
          {attemptedPyqs.length === 0 ? (
            <div className="empty-state">No attempted PYQs yet.</div>
          ) : (
            attemptedPyqs.map((q, i) => (
              <PyqCard key={q.id} pyq={q} indexLabel={`Attempted #${i + 1}`} onStatusChange={() => loadRevision(selectedTopicIds)} />
            ))
          )}
        </div>
      )}
      {activeTab === 'yct-notes' && (
        <YctNotesPanel />
      )}
      {activeTab === 'audio' && (
        <AudioRevisionPlayer
          dueMistakes={dueQueue}
          formulas={[...bookmarkedFormulas, ...highYieldFormulas]}
          notes={importantNotes}
        />
      )}
      {yctPdfModal && <PdfPagePreviewModal modal={yctPdfModal} onClose={() => setYctPdfModal(null)} />}
      {pyqPdfModal && <PyqPdfPageModal modal={pyqPdfModal} onClose={() => setPyqPdfModal(null)} />}
    </div>
  );
}

