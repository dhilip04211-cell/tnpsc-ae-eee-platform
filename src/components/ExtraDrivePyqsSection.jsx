import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crop,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  Filter,
  FolderOpen,
  RotateCcw,
  Search,
  XCircle
} from 'lucide-react';
import {
  PYQ_DRIVE_FOLDER_URL,
  PYQ_NEW_PAPERS,
  getPyqDrivePreviewUrl,
  getPyqDriveViewUrl
} from '../data/pyqDrivePapers';
import { PyqPdfCropBlock, PyqPdfPageModal } from './PyqPdfEnhancers';
import { TeacherExplainBox } from './TeacherExplanationView.jsx';
import { getApiBase, isApiAvailable } from '../utils/runtimeEnv';
import {
  loadExtraPyqProgress,
  recordExtraPyqAttempt,
  toggleExtraPyqBookmark,
  toggleExtraPyqRevision
} from '../utils/extraPyqProgress';
import { recordMistake } from '../utils/mistakeNotebook';
import { getActiveAccountUid } from '../utils/accountStorage';
import MathText from './MathText';

const PAGE_SIZE = 15;

export default function ExtraDrivePyqsSection({
  units = [],
  fixedUnitNumber = null,
  hideLibraryHeader = false,
  onLoaded = null
}) {
  const isUnitScoped = fixedUnitNumber !== null && fixedUnitNumber !== undefined && String(fixedUnitNumber) !== '';
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [matchTab, setMatchTab] = useState(() =>
    isUnitScoped ? 'matched' : searchParams.get('match') === 'unmatched' ? 'unmatched' : 'matched'
  );
  const [paperFilter, setPaperFilter] = useState(() =>
    isUnitScoped ? 'all' : searchParams.get('paper') || 'all'
  );
  const [unitFilter, setUnitFilter] = useState(() =>
    isUnitScoped ? String(fixedUnitNumber) : searchParams.get('unit') || 'all'
  );
  const [statusFilter, setStatusFilter] = useState('all'); // all | unattempted | attempted | correct | incorrect | bookmarked | revision
  const [verificationFilter, setVerificationFilter] = useState('all'); // all | verified

  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [diagramOnly, setDiagramOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [progress, setProgress] = useState(() => loadExtraPyqProgress());
  const [filterProgressSnap, setFilterProgressSnap] = useState(() => loadExtraPyqProgress());
  const [revealed, setRevealed] = useState({});
  const [pdfModal, setPdfModal] = useState(null);

  const activeUidRef = useRef(getActiveAccountUid());
  const prevUrlFilterKeyRef = useRef(
    `${searchParams.get('match') === 'unmatched' ? 'unmatched' : 'matched'}|${searchParams.get('paper') || 'all'}|${searchParams.get('match') === 'unmatched' ? 'all' : (searchParams.get('unit') || 'all')}`
  );

  // Reload persisted progress if Firebase live sync updates localStorage from another device
  useEffect(() => {
    const syncLocal = () => {
      const fresh = loadExtraPyqProgress();
      setProgress((prev) => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
    };
    const onAccountSwitch = (event) => {
      const nextUid = String(event?.detail?.uid ?? getActiveAccountUid());
      const explicitChange = event?.detail?.isAccountChange;
      const prevUid = activeUidRef.current;
      const isRealAccountSwitch =
        explicitChange === true ||
        (explicitChange !== false &&
          Boolean((prevUid && nextUid && prevUid !== nextUid) || (prevUid && !nextUid)));
      activeUidRef.current = nextUid;

      const fresh = loadExtraPyqProgress();
      setProgress((prev) => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
      if (isRealAccountSwitch) {
        setFilterProgressSnap(fresh);
      }
    };
    window.addEventListener('ae-eee-state-changed', syncLocal);
    window.addEventListener('ae-eee-account-switched', onAccountSwitch);
    return () => {
      window.removeEventListener('ae-eee-state-changed', syncLocal);
      window.removeEventListener('ae-eee-account-switched', onAccountSwitch);
    };
  }, []);

  useEffect(() => {
    if (isUnitScoped) {
      setMatchTab('matched');
      setUnitFilter(String(fixedUnitNumber));
      setPage(1);
      return;
    }
    const m = searchParams.get('match') === 'unmatched' ? 'unmatched' : 'matched';
    const p = searchParams.get('paper') || 'all';
    const u = m === 'unmatched' ? 'all' : (searchParams.get('unit') || 'all');
    const nextKey = `${m}|${p}|${u}`;
    setMatchTab(m);
    setPaperFilter(p);
    setUnitFilter(u);
    if (prevUrlFilterKeyRef.current !== nextKey) {
      prevUrlFilterKeyRef.current = nextKey;
      setFilterProgressSnap(loadExtraPyqProgress());
      setPage(1);
    }
  }, [searchParams, isUnitScoped, fixedUnitNumber]);

  const updateDriveParams = ({ match = matchTab, paper = paperFilter, unit = unitFilter } = {}) => {
    if (isUnitScoped) return;
    const next = new URLSearchParams(searchParams);
    next.set('tab', 'drive');
    if (match === 'unmatched') next.set('match', 'unmatched');
    else next.delete('match');
    if (paper && paper !== 'all') next.set('paper', paper);
    else next.delete('paper');
    if (match === 'matched' && unit && unit !== 'all') next.set('unit', unit);
    else next.delete('unit');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    import('../utils/extraPyqLoader')
      .then(({ loadExtraDrivePyqs }) => loadExtraDrivePyqs({ forceRefresh: reloadTick > 0 }))
      .then((json) => {
        if (!active) return;
        if (json && Array.isArray(json.questions) && json.questions.length > 0) {
          const loaded = {
            generatedAt: json.generatedAt || null,
            papers: json.papers && !Array.isArray(json.papers) ? json.papers : {},
            unmatchedPapers:
              json.unmatchedPapers && !Array.isArray(json.unmatchedPapers) ? json.unmatchedPapers : {},
            questions: json.questions
          };
          setData(loaded);
          if (typeof onLoaded === 'function') onLoaded(loaded);
        } else {
          setData({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
          setLoadError('Could not load extracted Drive PYQ bank. Check your connection and tap Retry.');
        }
      })
      .catch(() => {
        if (!active) return;
        setData({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
        setLoadError('Could not load extracted Drive PYQ bank. Check your connection and tap Retry.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const matchedAll = useMemo(
    () => data.questions.filter((item) => item.inSyllabus !== false),
    [data.questions]
  );
  const unmatchedAll = useMemo(
    () => data.questions.filter((item) => item.inSyllabus === false),
    [data.questions]
  );

  const paperCounts = useMemo(() => {
    const matched = {};
    const unmatched = {};
    for (const item of data.questions) {
      const slug = item.paperSlug;
      if (!slug) continue;
      if (item.inSyllabus === false) unmatched[slug] = (unmatched[slug] || 0) + 1;
      else matched[slug] = (matched[slug] || 0) + 1;
    }
    return {
      matched: Object.keys(matched).length ? matched : data.papers || {},
      unmatched: Object.keys(unmatched).length ? unmatched : data.unmatchedPapers || {}
    };
  }, [data.questions, data.papers, data.unmatchedPapers]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const pool = matchTab === 'unmatched' ? unmatchedAll : matchedAll;
    return pool.filter((item) => {
      if (paperFilter !== 'all' && item.paperSlug !== paperFilter) return false;
      if (matchTab === 'matched' && unitFilter !== 'all' && String(item.unitNumber) !== String(unitFilter)) {
        return false;
      }
      if (verificationFilter === 'verified' && item.verificationStatus !== 'verified') {
        return false;
      }
      if (diagramOnly && !item.hasDiagram) {
        return false;
      }

      const att = filterProgressSnap.attempts?.[item.id];
      const isBm = Boolean(filterProgressSnap.bookmarks?.[item.id]);
      const isRev = Boolean(filterProgressSnap.revision?.[item.id]);
      if (statusFilter === 'attempted' && !att) return false;
      if (statusFilter === 'unattempted' && att) return false;
      if (statusFilter === 'correct' && !(att && att.isCorrect)) return false;
      if (statusFilter === 'incorrect' && !(att && !att.isCorrect)) return false;
      if (statusFilter === 'bookmarked' && !isBm) return false;
      if (statusFilter === 'revision' && !isRev) return false;

      if (query) {
        const qNumMatch = /^\d+$/.test(query) && String(item.questionNumber) === query;
        const hay = `${item.questionNumber} ${item.questionText} ${item.options?.A || ''} ${
          item.options?.B || ''
        } ${item.options?.C || ''} ${item.options?.D || ''} ${item.paperLabel} ${
          item.unmatchedCategory || ''
        }`.toLowerCase();
        if (!qNumMatch && !hay.includes(query)) return false;
      }
      return true;
    });
  }, [matchTab, matchedAll, unmatchedAll, paperFilter, unitFilter, verificationFilter, diagramOnly, statusFilter, filterProgressSnap, q]);

  const diagramCount = useMemo(() => {
    const pool = matchTab === 'unmatched' ? unmatchedAll : matchedAll;
    return pool.filter((item) => Boolean(item.hasDiagram)).length;
  }, [matchTab, matchedAll, unmatchedAll]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openPaperViewer = (paper, targetPage = 1, qNum = '') => {
    setPdfModal({
      paperSlug: paper.slug,
      title: paper.title,
      shortLabel: paper.shortLabel,
      page: targetPage,
      totalPages: paper.defaultPages || 64,
      questionNumber: qNum,
      driveFileId: paper.driveFileId,
      viewUrl: getPyqDriveViewUrl(paper.driveFileId),
      previewUrl: getPyqDrivePreviewUrl(paper.driveFileId)
    });
  };

  const handleSelectOption = (item, optKey) => {
    const answerKey = item.verifiedAnswer || item.pdfTick || null;
    const isCorrect = answerKey ? optKey === answerKey : false;
    const nextProgress = recordExtraPyqAttempt(item.id, optKey, isCorrect);
    setProgress(nextProgress);
    setRevealed((prev) => ({ ...prev, [item.id]: true }));

    if (answerKey && !isCorrect) {
      recordMistake({
        id: item.id,
        source: 'extra_pyq',
        unitNumber: item.unitNumber || null,
        topicTitle: item.paperLabel || '7 Drive PYQ',
        questionText: item.questionText || '',
        options: item.options || {},
        correctOption: answerKey,
        selectedOption: optKey,
        explanation: item.explanation || '',
        paperSlug: item.paperSlug || '',
        driveFileId: item.driveFileId || '',
        sourcePdf: item.sourcePdf || '',
        pdfPage: item.pdfPage ?? null,
        questionNumber: item.questionNumber ?? null,
        y0: item.y0 ?? null,
        y1: item.y1 ?? null
      });
    }
  };

  const handleToggleBookmark = (id) => {
    const res = toggleExtraPyqBookmark(id);
    setProgress(res.progress);
  };

  const handleToggleRevision = (id) => {
    const res = toggleExtraPyqRevision(id);
    setProgress(res.progress);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQ(searchInput);
    setFilterProgressSnap(progress);
    setPage(1);
  };

  const refreshFilterList = () => {
    setFilterProgressSnap(progress);
    setPage(1);
  };

  const filterListDirty = statusFilter !== 'all' && filterProgressSnap !== progress;

  const unitRomanByNum = useMemo(() => {
    const map = {};
    for (const u of units) map[u.unitNumber] = u.romanNumeral;
    return map;
  }, [units]);

  return (
    <div className="extra-pyq-section">
      {/* 7 Official Drive Papers Library */}
      {!hideLibraryHeader ? (
      <div className="extra-pyq-library">
        <div className="extra-pyq-lib-head">
          <div>
            <h2>7 Official TNPSC Drive Booklets — Complete 200-Q Tally</h2>
            <p className="muted-text">
              Every booklet accounts for all 200 questions ({matchedAll.length} syllabus matched + {unmatchedAll.length} syllabus unmatched = <strong>{matchedAll.length + unmatchedAll.length} / {PYQ_NEW_PAPERS.length * 200}</strong> Qs) with bookmarks, revision, progress sync, and original crops.
            </p>
          </div>
          <a
            href={PYQ_DRIVE_FOLDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <FolderOpen size={14} /> Open Drive Folder
          </a>
        </div>

        <div className="extra-paper-grid">
          {PYQ_NEW_PAPERS.map((p) => {
            const matchedCount = Number(paperCounts.matched?.[p.slug] || 0);
            const unmatchedCount = Number(paperCounts.unmatched?.[p.slug] || 0);
            const totalPaperCount = matchedCount + unmatchedCount;
            const active = paperFilter === p.slug;
            const isTallied = totalPaperCount === 200;
            return (
              <div key={p.slug} className={`extra-paper-card ${active ? 'active' : ''}`}>
                <div className="extra-paper-top">
                  <span className="badge badge-blue">{p.category}</span>
                  <span className={`badge ${isTallied ? 'badge-green' : 'badge-amber'}`}>
                    {totalPaperCount}/200 Qs
                  </span>
                </div>
                <strong>{p.title}</strong>
                <div className="extra-paper-meta">
                  <span>{p.defaultPages} pages</span>
                  <span>•</span>
                  <span>{p.sizeLabel}</span>
                </div>
                <div className="extra-paper-tally-row">
                  <button
                    type="button"
                    className={`extra-tally-btn ${active && matchTab === 'matched' ? 'active' : ''}`}
                    onClick={() => {
                      setMatchTab('matched');
                      setPaperFilter(p.slug);
                      setPage(1);
                      updateDriveParams({ match: 'matched', paper: p.slug });
                    }}
                  >
                    <CheckCircle2 size={12} /> Matched: {matchedCount}
                  </button>
                  <button
                    type="button"
                    className={`extra-tally-btn is-unmatched ${active && matchTab === 'unmatched' ? 'active' : ''}`}
                    onClick={() => {
                      setMatchTab('unmatched');
                      setPaperFilter(p.slug);
                      setUnitFilter('all');
                      setPage(1);
                      updateDriveParams({ match: 'unmatched', paper: p.slug, unit: 'all' });
                    }}
                  >
                    <XCircle size={12} /> Unmatched: {unmatchedCount}
                  </button>
                </div>
                <div className="extra-paper-actions">
                  {totalPaperCount > 0 && (
                    <button
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => {
                        const nextPaper = active ? 'all' : p.slug;
                        setPaperFilter(nextPaper);
                        setPage(1);
                        updateDriveParams({ paper: nextPaper });
                      }}
                    >
                      {active ? 'All Papers' : `Filter (${totalPaperCount})`}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openPaperViewer(p, 1)}
                    title="Open original PDF"
                  >
                    <FileImage size={13} />
                  </button>
                  <a
                    href={getPyqDriveViewUrl(p.driveFileId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                    title="Open in Google Drive"
                  >
                    <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      ) : (
        <div className="extra-pyq-library" style={{ marginBottom: 12 }}>
          <div className="extra-pyq-lib-head">
            <div>
              <h2>
                7 Drive PYQs — Unit {unitRomanByNum[Number(fixedUnitNumber)] || fixedUnitNumber} Syllabus Matched
              </h2>
              <p className="muted-text">
                Showing all matched questions from the 7 official TNPSC Drive booklets mapped to this unit, with original PDF crops, bookmarks, revision, and Teacher Explanation.
              </p>
            </div>
            <Link
              to={`/pyq-bank?tab=all&unit=${fixedUnitNumber}`}
              className="btn btn-secondary btn-sm"
            >
              <FolderOpen size={14} /> Open Full PYQ Bank
            </Link>
          </div>
        </div>
      )}

      {/* Syllabus Matched vs Unmatched Tabs */}
      {!isUnitScoped && (
      <div className="pyq-bank-tabs" role="tablist" style={{ marginTop: 14, marginBottom: 10 }}>
        <button
          type="button"
          role="tab"
          aria-selected={matchTab === 'matched'}
          className={`pyq-bank-tab ${matchTab === 'matched' ? 'active' : ''}`}
          onClick={() => {
            setMatchTab('matched');
            setPage(1);
            updateDriveParams({ match: 'matched' });
          }}
        >
          <CheckCircle2 size={15} /> Syllabus Matched ({matchedAll.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={matchTab === 'unmatched'}
          className={`pyq-bank-tab ${matchTab === 'unmatched' ? 'active' : ''}`}
          onClick={() => {
            setMatchTab('unmatched');
            setUnitFilter('all');
            setPage(1);
            updateDriveParams({ match: 'unmatched', unit: 'all' });
          }}
        >
          <XCircle size={15} /> Syllabus Unmatched ({unmatchedAll.length})
        </button>
      </div>
      )}

      {/* Filters Panel (mirrors Core 600 PYQ model tab) */}
      <div className="filter-panel" style={{ marginTop: 6 }}>
        <form onSubmit={handleSearchSubmit} className="search-row">
          <div className="search-input-wrap flex-1">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search by keyword, formula, or exact question number..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
          <button
            type="button"
            className={`btn btn-sm ${diagramOnly ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setDiagramOnly((d) => !d);
              setPage(1);
            }}
            title="Show only questions containing circuits, waveforms, or diagrams"
          >
            <FileImage size={14} /> Has Diagram ({diagramCount})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${showAllCrops ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowAllCrops((s) => !s)}
          >
            <Eye size={14} /> {showAllCrops ? 'Auto-Crop: All Open' : 'Show All Original Crops'}
          </button>
        </form>

        <div className="filters-grid">
          <label>
            <span><Filter size={12} /> Paper Source</span>
            <select
              value={paperFilter}
              onChange={(e) => {
                setPaperFilter(e.target.value);
                setFilterProgressSnap(progress);
                setPage(1);
                updateDriveParams({ paper: e.target.value });
              }}
            >
              <option value="all">
                All 7 Drive Papers ({matchTab === 'unmatched' ? unmatchedAll.length : matchedAll.length} Qs)
              </option>
              {PYQ_NEW_PAPERS.filter((p) =>
                matchTab === 'unmatched'
                  ? (paperCounts.unmatched?.[p.slug] || 0) > 0
                  : (paperCounts.matched?.[p.slug] || 0) > 0
              ).map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.shortLabel} ({matchTab === 'unmatched' ? paperCounts.unmatched[p.slug] : paperCounts.matched[p.slug]} Qs)
                </option>
              ))}
            </select>
          </label>

          {!isUnitScoped && (
          <label>
            <span>Syllabus Match</span>
            <select
              value={matchTab}
              onChange={(e) => {
                const nextMatch = e.target.value;
                setMatchTab(nextMatch);
                if (nextMatch === 'unmatched') setUnitFilter('all');
                setFilterProgressSnap(progress);
                setPage(1);
                updateDriveParams({ match: nextMatch, unit: nextMatch === 'unmatched' ? 'all' : unitFilter });
              }}
            >
              <option value="matched">Syllabus Matched ({matchedAll.length})</option>
              <option value="unmatched">Syllabus Unmatched ({unmatchedAll.length})</option>
            </select>
          </label>
          )}

          {!isUnitScoped && matchTab === 'matched' && (
            <label>
              <span>Unit (I – X)</span>
              <select
                value={unitFilter}
                onChange={(e) => {
                  setUnitFilter(e.target.value);
                  setFilterProgressSnap(progress);
                  setPage(1);
                  updateDriveParams({ unit: e.target.value });
                }}
              >
                <option value="all">All 10 Units</option>
                {units.map((u) => (
                  <option key={u.unitNumber} value={u.unitNumber}>
                    Unit {u.romanNumeral} – {u.title}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>
            <span>Practice Status</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setFilterProgressSnap(progress);
                setPage(1);
              }}
            >
              <option value="all">All Questions</option>
              <option value="unattempted">Unattempted</option>
              <option value="attempted">Attempted</option>
              <option value="correct">Correctly Solved</option>
              <option value="incorrect">Incorrect (Needs Review)</option>
              <option value="bookmarked">Bookmarked</option>
              <option value="revision">In Revision</option>
            </select>
          </label>

          <label>
            <span>Verification Status</span>
            <select
              value={verificationFilter}
              onChange={(e) => {
                setVerificationFilter(e.target.value);
                setFilterProgressSnap(progress);
                setPage(1);
              }}
            >
              <option value="all">All Statuses</option>
              <option value="verified">Verified Key</option>
            </select>
          </label>
        </div>
      </div>

      <div className="results-bar">
        <span>
          Showing <strong>{pageItems.length}</strong> of <strong>{filtered.length}</strong>{' '}
          {matchTab === 'unmatched' ? 'syllabus-unmatched' : 'syllabus-matched'} questions (Page {safePage} of {totalPages})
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

      {loading ? (
        <div className="loading-state">Loading Drive PYQs...</div>
      ) : loadError ? (
        <div className="empty-state">
          <p>{loadError}</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ marginTop: 10 }}
            onClick={() => setReloadTick((t) => t + 1)}
          >
            Retry Loading 1,400 Drive PYQs
          </button>
        </div>
      ) : pageItems.length === 0 ? (
        <div className="empty-state">
          No questions matched your current filters. Try resetting a filter or clearing the search box.
        </div>
      ) : (
        <div className="pyq-list">
          {pageItems.map((item, idx) => {
            const att = progress.attempts?.[item.id];
            const chosen = att?.selectedOption || null;
            const bookmarked = Boolean(progress.bookmarks?.[item.id]);
            const inRevision = Boolean(progress.revision?.[item.id]);
            const answerKey = item.verifiedAnswer || item.pdfTick || null;
            const isRevealed = Boolean(revealed[item.id]);

            const paperObj = PYQ_NEW_PAPERS.find((p) => p.slug === item.paperSlug) || {
              slug: item.paperSlug,
              title: item.paperTitle,
              shortLabel: item.paperLabel,
              defaultPages: 64,
              driveFileId: item.driveFileId
            };

            return (
              <article key={item.id} className="pyq-card">
                <div className="pyq-card-header">
                  <div className="pyq-meta-left">
                    <span className="q-index-pill">#{(safePage - 1) * PAGE_SIZE + idx + 1}</span>
                    <span className="badge badge-blue">
                      <FileText size={12} /> {item.examYear} • Code {item.paperCode} • Q.{item.questionNumber} (p.{item.pdfPage})
                    </span>
                    <span className="badge badge-green">
                      <CheckCircle2 size={13} /> Verified Key
                    </span>
                    {item.inSyllabus === false ? (
                      <span className="badge badge-amber">
                        Unmatched{item.unmatchedCategory ? ` · ${item.unmatchedCategory}` : ''}
                      </span>
                    ) : (
                      <span className="badge badge-purple">
                        Unit {unitRomanByNum[item.unitNumber] || item.unitNumber}
                      </span>
                    )}
                  </div>

                  <div className="pyq-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm pyq-crop-trigger"
                      onClick={() => openPaperViewer(paperObj, item.pdfPage, item.questionNumber)}
                      title="Open original official PDF page viewer"
                    >
                      <Crop size={13} /> Original PDF
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${bookmarked ? 'active-amber' : ''}`}
                      onClick={() => handleToggleBookmark(item.id)}
                      title={bookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
                    >
                      <Bookmark size={16} fill={bookmarked ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${inRevision ? 'active-blue' : ''}`}
                      onClick={() => handleToggleRevision(item.id)}
                      title={inRevision ? 'Remove from Revision' : 'Add to Revision'}
                    >
                      <RotateCcw size={16} />
                    </button>
                  </div>
                </div>

                <div className="pyq-question-body">
                  <MathText text={item.questionText} />
                  <PyqPdfCropBlock
                    source={{
                      paperSlug: item.paperSlug,
                      driveFileId: item.driveFileId,
                      source_pdf: item.sourcePdf,
                      pdf_page: item.pdfPage,
                      question_number: item.questionNumber,
                      y0: item.y0,
                      y1: item.y1
                    }}
                    autoOpen={showAllCrops || Boolean(item.hasDiagram)}
                    label="Original Scanned Question Crop"
                    onOpenFullPage={(payload) => setPdfModal(payload)}
                  />
                </div>

                <div className="pyq-options-grid">
                  {['A', 'B', 'C', 'D'].map((k) => {
                    const txt = item.options?.[k];
                    if (!txt) return null;
                    const isSel = chosen === k;
                    const isRight = isRevealed && answerKey === k;
                    const isWrong = isRevealed && isSel && answerKey && answerKey !== k;
                    let cls = 'option-btn';
                    if (isRight) cls += ' option-correct';
                    else if (isWrong) cls += ' option-wrong';
                    else if (isSel) cls += ' option-selected';
                    return (
                      <button
                        key={k}
                        type="button"
                        className={cls}
                        onClick={() => handleSelectOption(item, k)}
                      >
                        <span className="option-key">{k}</span>
                        <span className="option-text">
                          <MathText text={txt} />
                        </span>
                        {isRight && <CheckCircle2 size={16} className="opt-icon-right" />}
                        {isWrong && <XCircle size={16} className="opt-icon-wrong" />}
                      </button>
                    );
                  })}
                </div>

                <div className="pyq-card-footer">
                  <div className="pyq-tags">
                    <span className="muted-text" style={{ fontSize: '0.8rem' }}>
                      {item.inSyllabus === false
                        ? `${item.paperLabel} · Outside Code 400 syllabus (${item.unmatchedCategory || 'Extra'})`
                        : `${item.paperLabel} · Matched to TNPSC Code 400 Unit ${unitRomanByNum[item.unitNumber] || item.unitNumber}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setRevealed((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                  >
                    {isRevealed ? 'Hide Answer & Explanation' : 'View Answer & Explanation'}
                  </button>
                </div>

                {isRevealed && (
                  <div className="pyq-solution-box">
                    <div className="solution-header">
                      <div>
                        <strong>Verified Answer: </strong>
                        {answerKey ? (
                          <span className="answer-pill">Option ({answerKey})</span>
                        ) : (
                          <span className="badge badge-gray">Check Original Crop</span>
                        )}
                      </div>
                      {chosen && answerKey && (
                        <span className={chosen === answerKey ? 'status-pass' : 'status-fail'}>
                          {chosen === answerKey ? 'Your Answer: Correct' : 'Your Answer: Incorrect'}
                        </span>
                      )}
                    </div>
                    {item.explanation && (
                      <div className="solution-explanation">
                        <strong>Technical Explanation:</strong>
                        <MathText text={item.explanation} />
                      </div>
                    )}
                    <PyqPdfCropBlock
                      source={{
                        paperSlug: item.paperSlug,
                        driveFileId: item.driveFileId,
                        source_pdf: item.sourcePdf,
                        pdf_page: item.pdfPage,
                        question_number: item.questionNumber,
                        y0: item.y0,
                        y1: item.y1
                      }}
                      autoOpen={true}
                      variant="answer"
                      label="Original Scanned Question Crop"
                      onOpenFullPage={(payload) => setPdfModal(payload)}
                    />
                    <TeacherExplainBox
                      q={{
                        id: `extra-${item.id}`,
                        question: item.questionText || item.question || '',
                        options: item.options || {},
                        correctKey: answerKey || '',
                        explanation: item.explanation || '',
                        sourceLabel: item.paperLabel || ''
                      }}
                      unitTitle={
                        item.inSyllabus === false
                          ? item.unmatchedCategory || 'Extra Drive PYQ'
                          : `Unit ${unitRomanByNum[item.unitNumber] || item.unitNumber}`
                      }
                      topicTitle={item.paperLabel || ''}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={15} /> Previous
          </button>
          <span>
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      )}

      {pdfModal && <PyqPdfPageModal modal={pdfModal} onClose={() => setPdfModal(null)} />}
    </div>
  );
}
