import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Shuffle,
  AlertCircle,
  Bookmark,
  Filter,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Layers,
  Eye,
  CheckCircle2,
  XCircle,
  Play,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';
import PyqCard from '../components/PyqCard';
import DrivePyqCard from '../components/DrivePyqCard';
import ExtraDrivePyqsSection from '../components/ExtraDrivePyqsSection';
import { PyqPdfPageModal } from '../components/PyqPdfEnhancers';
import { loadExtraDrivePyqs } from '../utils/extraPyqLoader';
import { loadExtraPyqProgress } from '../utils/extraPyqProgress';
import { buildRepeatClusters } from '../utils/pyqAnalytics';

const PAGE_SIZE = 15;

const CORE_YEAR_TALLIES = [
  { year: '2024', label: '2024 Code 400 Paper', matched: 200, unmatched: 0 },
  { year: '2025', label: '2025 Code 400 Paper', matched: 200, unmatched: 0 },
  { year: '2026', label: '2026 Code 400 Paper', matched: 200, unmatched: 0 }
];

function resolveTabFromParams(searchParams) {
  const t = searchParams.get('tab');
  if (t === 'drive') return 'drive';
  if (t === 'core') return 'core';
  return 'all';
}

export default function PyqBankPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(() => resolveTabFromParams(searchParams));
  const [allSourceFilter, setAllSourceFilter] = useState('all'); // all | core | drive
  const [year, setYear] = useState(searchParams.get('year') || 'all');
  const [unit, setUnit] = useState(searchParams.get('unit') || 'all');
  const [topicId, setTopicId] = useState(searchParams.get('topicId') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [verification, setVerification] = useState(searchParams.get('verification') || 'all');
  const [coreMatchTab, setCoreMatchTab] = useState(
    searchParams.get('coreMatch') === 'unmatched' ? 'unmatched' : 'matched'
  );
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [diagramOnly, setDiagramOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [topicsIndex, setTopicsIndex] = useState([]);
  const [units, setUnits] = useState([]);

  // Core API result (paginated from server/localBackend)
  const [coreResult, setCoreResult] = useState({ total: 0, page: 1, totalPages: 1, items: [] });
  const [coreLoading, setCoreLoading] = useState(true);

  // Unified 'all' tab extra states
  const [driveMatchedAll, setDriveMatchedAll] = useState([]);
  const [driveLoading, setDriveLoading] = useState(true);
  const [driveProgress, setDriveProgress] = useState(() => loadExtraPyqProgress());
  const [driveFilterSnap, setDriveFilterSnap] = useState(() => loadExtraPyqProgress());
  const [drivePdfModal, setDrivePdfModal] = useState(null);

  // Overlapping Core items when on the unified 'all' tab boundary page
  const [allCoreItems, setAllCoreItems] = useState([]);
  const [allCoreTotal, setAllCoreTotal] = useState(0);

  useEffect(() => {
    setActiveTab(resolveTabFromParams(searchParams));
    const yParam = searchParams.get('year');
    const uParam = searchParams.get('unit');
    const tParam = searchParams.get('topicId');
    const sParam = searchParams.get('status');
    const vParam = searchParams.get('verification');
    const mParam = searchParams.get('coreMatch');
    setYear(yParam || 'all');
    setUnit(uParam || 'all');
    setTopicId(tParam || 'all');
    setStatus(sParam || 'all');
    setVerification(vParam || 'all');
    setCoreMatchTab(mParam === 'unmatched' ? 'unmatched' : 'matched');
    setDriveFilterSnap(loadExtraPyqProgress());
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    api.getUnits().then(d => setUnits(d.units || [])).catch(() => {});
    api.getTopicsIndex().then(d => setTopicsIndex(d.topics || [])).catch(() => {});

    let active = true;
    setDriveLoading(true);
    loadExtraDrivePyqs()
      .then((bank) => {
        if (!active) return;
        const matched = (bank?.questions || []).filter((item) => item && item.inSyllabus !== false);
        setDriveMatchedAll(matched);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDriveLoading(false);
      });

    const syncProgress = () => {
      const fresh = loadExtraPyqProgress();
      setDriveProgress((prev) => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
    };
    window.addEventListener('ae-eee-state-changed', syncProgress);
    window.addEventListener('ae-eee-account-switched', syncProgress);
    return () => {
      active = false;
      window.removeEventListener('ae-eee-state-changed', syncProgress);
      window.removeEventListener('ae-eee-account-switched', syncProgress);
    };
  }, []);

  const unitRomanByNum = useMemo(() => {
    const map = {};
    for (const u of units) map[u.unitNumber] = u.romanNumeral;
    return map;
  }, [units]);

  // Filter matched 7 Drive PYQs (used in unified 'all' tab)
  const driveFiltered = useMemo(() => {
    const query = q.trim().toLowerCase();
    // If user explicitly picked a specific syllabus topic (Core topicId), keep Drive items only when topicId === 'all'
    if (activeTab === 'all' && topicId !== 'all') return [];
    // If user explicitly filtered by Core exam year (2024/2025/2026), keep Drive items matching that exam year or hide if none
    return driveMatchedAll.filter((item) => {
      if (unit !== 'all' && String(item.unitNumber) !== String(unit)) return false;
      if (year !== 'all' && String(item.examYear || '') !== String(year)) return false;
      if (verification === 'disputed' || verification === 'unverified') return false;
      if (verification === 'verified' && item.verificationStatus !== 'verified') return false;
      if (diagramOnly && !item.hasDiagram) return false;

      const att = driveFilterSnap.attempts?.[item.id];
      const isBm = Boolean(driveFilterSnap.bookmarks?.[item.id]);
      const isRev = Boolean(driveFilterSnap.revision?.[item.id]);
      if (status === 'attempted' && !att) return false;
      if (status === 'unattempted' && att) return false;
      if (status === 'correct' && !(att && att.isCorrect)) return false;
      if (status === 'incorrect' && !(att && !att.isCorrect)) return false;
      if (status === 'bookmarked' && !isBm) return false;
      if (status === 'revision' && !isRev) return false;

      if (query) {
        const qNumMatch = /^\d+$/.test(query) && String(item.questionNumber) === query;
        const hay = `${item.questionNumber} ${item.questionText || ''} ${item.options?.A || ''} ${
          item.options?.B || ''
        } ${item.options?.C || ''} ${item.options?.D || ''} ${item.paperLabel || ''}`.toLowerCase();
        if (!qNumMatch && !hay.includes(query)) return false;
      }
      return true;
    });
  }, [activeTab, driveMatchedAll, unit, year, topicId, verification, diagramOnly, status, driveFilterSnap, q]);

  const driveDiagramCount = useMemo(
    () => driveMatchedAll.filter((item) => Boolean(item.hasDiagram)).length,
    [driveMatchedAll]
  );

  const fetchCoreForCoreTab = (pg = page, { silent = false } = {}) => {
    if (coreMatchTab === 'unmatched') {
      setCoreResult({ total: 0, page: 1, totalPages: 1, items: [] });
      setCoreLoading(false);
      return;
    }
    if (!silent) setCoreLoading(true);
    api.getPyqs({ year, unit, topicId, status, verification, hasDiagram: diagramOnly ? '1' : '', q, page: pg, limit: PAGE_SIZE })
      .then(setCoreResult)
      .catch(console.error)
      .finally(() => {
        if (!silent) setCoreLoading(false);
      });
  };

  // Fetch Core items for unified 'all' tab (supports boundary page overlap between Core & Drive)
  const fetchCoreForAllTab = async (pg = page) => {
    if (allSourceFilter === 'drive') {
      setAllCoreItems([]);
      setCoreLoading(false);
      return;
    }
    setCoreLoading(true);
    try {
      const start = (pg - 1) * PAGE_SIZE;
      const apiPage = Math.floor(start / PAGE_SIZE) + 1;
      const res = await api.getPyqs({
        year,
        unit,
        topicId,
        status: status === 'revision' ? 'all' : status,
        verification,
        hasDiagram: diagramOnly ? '1' : '',
        q,
        page: apiPage,
        limit: PAGE_SIZE
      });
      setAllCoreTotal(status === 'revision' ? 0 : Number(res?.total || 0));
      setAllCoreItems(status === 'revision' ? [] : Array.isArray(res?.items) ? res.items : []);
    } catch (e) {
      console.error(e);
      setAllCoreItems([]);
    } finally {
      setCoreLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'core') {
      fetchCoreForCoreTab(page);
    } else if (activeTab === 'all') {
      fetchCoreForAllTab(page);
    }
  }, [activeTab, allSourceFilter, year, unit, topicId, status, verification, diagramOnly, coreMatchTab, page, q]);

  const repeatClusters = useMemo(
    () => buildRepeatClusters(driveMatchedAll, allCoreItems.length ? allCoreItems : coreResult.items),
    [driveMatchedAll, allCoreItems, coreResult.items]
  );

  const handleCardStatusChange = (patch) => {
    if (!patch?.id) return;
    const applyPatch = (list) =>
      (list || []).map((it) => {
        if (it.id !== patch.id) return it;
        if (patch.type === 'attempt') {
          return {
            ...it,
            latestAttempt: {
              ...(it.latestAttempt || {}),
              selected_option: patch.selectedOption,
              is_correct: patch.isCorrect ? 1 : 0,
              attempted_at: new Date().toISOString()
            }
          };
        }
        if (patch.type === 'bookmark') {
          return { ...it, bookmarked: patch.active };
        }
        if (patch.type === 'revision') {
          return { ...it, inRevision: patch.active };
        }
        return it;
      });

    setCoreResult((prev) => ({ ...prev, items: applyPatch(prev.items) }));
    setAllCoreItems((prev) => applyPatch(prev));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQ(searchInput);
    setDriveFilterSnap(driveProgress);
    setPage(1);
  };

  const launchMode = async (mode, extra = {}) => {
    try {
      const res = await api.createPracticeExam({ mode, ...extra });
      navigate(`/exam/${res.attemptId}`);
    } catch (e) {
      showToast(e.message || 'Could not launch practice test.', 'error');
    }
  };

  const filteredTopics = unit === 'all'
    ? topicsIndex
    : topicsIndex.filter(t => String(t.unit_number) === String(unit));

  const coreMatchedCount = year === 'all' ? 600 : 200;

  // Build unified page items for 'all' tab (unifies Core 36 + Drive 74 = 110 diagram Qs when Has Diagram is active)
  const effectiveAllCoreTotal = allCoreTotal;
  const unifiedTotal =
    allSourceFilter === 'core'
      ? effectiveAllCoreTotal
      : allSourceFilter === 'drive'
      ? driveFiltered.length
      : effectiveAllCoreTotal + driveFiltered.length;
  const unifiedTotalPages = Math.max(1, Math.ceil(unifiedTotal / PAGE_SIZE));
  const safeUnifiedPage = Math.min(page, unifiedTotalPages);

  const unifiedPageEntries = useMemo(() => {
    if (activeTab !== 'all') return [];
    const start = (safeUnifiedPage - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    const entries = [];

    if (allSourceFilter === 'drive') {
      const slice = driveFiltered.slice(start, end);
      slice.forEach((item, i) => entries.push({ type: 'drive', item, globalIndex: start + i }));
      return entries;
    }

    // Core segment first: [0, effectiveAllCoreTotal)
    if (start < effectiveAllCoreTotal) {
      allCoreItems.slice(0, PAGE_SIZE).forEach((item, i) => {
        entries.push({ type: 'core', item, globalIndex: start + i });
      });
    }

    // Drive segment follows Core immediately (fills boundary page if needed)
    if (allSourceFilter === 'all' && entries.length < PAGE_SIZE) {
      const remaining = PAGE_SIZE - entries.length;
      const driveStart = Math.max(0, start - effectiveAllCoreTotal);
      const slice = driveFiltered.slice(driveStart, driveStart + remaining);
      slice.forEach((item, i) => {
        entries.push({ type: 'drive', item, globalIndex: effectiveAllCoreTotal + driveStart + i });
      });
    }
    return entries;
  }, [activeTab, allSourceFilter, safeUnifiedPage, effectiveAllCoreTotal, allCoreItems, driveFiltered]);

  const driveFilterDirty = status !== 'all' && driveFilterSnap !== driveProgress;

  const switchMainTab = (nextTab) => {
    setActiveTab(nextTab);
    setPage(1);
    setDriveFilterSnap(loadExtraPyqProgress());
    const nextParams = {};
    if (nextTab !== 'all') nextParams.tab = nextTab;
    if (unit !== 'all') nextParams.unit = unit;
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="pyq-bank-page">
      <div className="page-header-row">
        <div>
          <h1>Previous-Year Question Bank (Core 2024–2026 + 7 Drive PYQs)</h1>
          <p className="muted-text">
            All syllabus-matched questions from the 3 Core TNPSC Code 400 papers (600 Qs) and the 7 official Drive booklets ({driveMatchedAll.length.toLocaleString()} matched Qs) unified together with PDF crops &amp; Teacher Explanation.
          </p>
        </div>
        <div className="quick-mode-btns">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => launchMode('mixed', { count: 25, sourceMix: 'all_pyq_combined', unitNumbers: unit !== 'all' ? [Number(unit)] : [1,2,3,4,5,6,7,8,9,10] })}
          >
            <Shuffle size={15} /> Random 25 PYQs (All 10 Papers)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => launchMode('incorrect', { count: 30 })}
          >
            <AlertCircle size={15} /> Incorrect Revision
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => launchMode('bookmarked', { count: 30 })}
          >
            <Bookmark size={15} /> Bookmarked Practice
          </button>
        </div>
      </div>

      <div className="pyq-bank-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          className={`pyq-bank-tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => switchMainTab('all')}
        >
          <Sparkles size={15} /> All Matched PYQs ({(600 + driveMatchedAll.length).toLocaleString()} Qs · Core + 7 Drive)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'core'}
          className={`pyq-bank-tab ${activeTab === 'core' ? 'active' : ''}`}
          onClick={() => switchMainTab('core')}
        >
          <Layers size={15} /> Core 2024–2026 Bank (600 Qs)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'drive'}
          className={`pyq-bank-tab ${activeTab === 'drive' ? 'active' : ''}`}
          onClick={() => switchMainTab('drive')}
        >
          <FolderOpen size={15} /> 7 Drive PYQs (1,400 Qs · Matched &amp; Unmatched)
        </button>
      </div>

      {activeTab === 'drive' ? (
        <ExtraDrivePyqsSection units={units} />
      ) : activeTab === 'all' ? (
        <>
          {/* Unified Filters Bar */}
          <div className="filter-panel">
            <form onSubmit={handleSearchSubmit} className="search-row">
              <div className="search-input-wrap flex-1">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search across all Core + 7 Drive matched PYQs by keyword, formula, or Q number..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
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
                title="Filter to questions that contain circuit diagrams, waveforms, or figures"
              >
                Has Diagram ({36 + driveDiagramCount})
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
                  value={allSourceFilter}
                  onChange={e => {
                    setAllSourceFilter(e.target.value);
                    setDriveFilterSnap(driveProgress);
                    setPage(1);
                  }}
                >
                  <option value="all">All Matched (Core + 7 Drive)</option>
                  <option value="core">Core 2024–2026 Only</option>
                  <option value="drive">7 Drive PYQs Only (Matched)</option>
                </select>
              </label>

              <label>
                <span>Unit (I – X)</span>
                <select
                  value={unit}
                  onChange={e => {
                    setUnit(e.target.value);
                    setTopicId('all');
                    setDriveFilterSnap(driveProgress);
                    setPage(1);
                    setSearchParams(e.target.value === 'all' ? {} : { unit: e.target.value }, { replace: true });
                  }}
                >
                  <option value="all">All 10 Units</option>
                  {units.map(u => (
                    <option key={u.unitNumber} value={u.unitNumber}>
                      Unit {u.romanNumeral} – {u.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Exam Year</span>
                <select
                  value={year}
                  onChange={e => {
                    setYear(e.target.value);
                    setDriveFilterSnap(driveProgress);
                    setPage(1);
                  }}
                >
                  <option value="all">All Years</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                </select>
              </label>

              <label>
                <span>Syllabus Topic (Core)</span>
                <select
                  value={topicId}
                  onChange={e => {
                    setTopicId(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All Topics (Core + Drive)</option>
                  {filteredTopics.map(t => (
                    <option key={t.id} value={t.id}>
                      U{t.roman_numeral}: {t.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Practice Status</span>
                <select
                  value={status}
                  onChange={e => {
                    setStatus(e.target.value);
                    setDriveFilterSnap(driveProgress);
                    setPage(1);
                  }}
                >
                  <option value="all">All Questions</option>
                  <option value="unattempted">Unattempted</option>
                  <option value="attempted">Attempted</option>
                  <option value="correct">Correctly Solved</option>
                  <option value="incorrect">Incorrect (Needs Review)</option>
                  <option value="bookmarked">Bookmarked</option>
                  <option value="revision">In Revision (Drive)</option>
                </select>
              </label>

              <label>
                <span>Verification Status</span>
                <select
                  value={verification}
                  onChange={e => {
                    setVerification(e.target.value);
                    setDriveFilterSnap(driveProgress);
                    setPage(1);
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="verified">Exclude Disputed / Incomplete (Verified Only)</option>
                  <option value="disputed">Disputed / Errata (44)</option>
                  <option value="unverified">Unverified / Incomplete (1)</option>
                </select>
              </label>
            </div>
          </div>

          <div className="results-bar">
            <span>
              Showing <strong>{unifiedPageEntries.length}</strong> of <strong>{unifiedTotal.toLocaleString()}</strong> matched questions
              {' '}({allSourceFilter === 'drive' ? 0 : effectiveAllCoreTotal} Core + {allSourceFilter === 'core' ? 0 : driveFiltered.length} 7 Drive) — Page {safeUnifiedPage} of {unifiedTotalPages}
            </span>
            {driveFilterDirty && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setDriveFilterSnap(driveProgress);
                  fetchCoreForAllTab(1);
                  setPage(1);
                }}
              >
                <RotateCcw size={13} /> Refresh List
              </button>
            )}
          </div>

          {(coreLoading && allSourceFilter !== 'drive') || (driveLoading && allSourceFilter !== 'core') ? (
            <div className="loading-state">Loading matched Core &amp; 7 Drive PYQs...</div>
          ) : unifiedPageEntries.length === 0 ? (
            <div className="empty-state">
              No matched PYQs found for your current filters. Try switching Paper Source or resetting a filter.
            </div>
          ) : (
            <div className="pyq-list">
              {unifiedPageEntries.map((entry) =>
                entry.type === 'core' ? (
                  <PyqCard
                    key={`core-${entry.item.id}`}
                    pyq={entry.item}
                    indexLabel={`#${entry.globalIndex + 1}`}
                    defaultShowCrop={showAllCrops}
                    repeatInfo={repeatClusters.get(`core:${entry.item.id}`) || null}
                    onStatusChange={handleCardStatusChange}
                  />
                ) : (
                  <DrivePyqCard
                    key={`drive-${entry.item.id}`}
                    item={entry.item}
                    indexLabel={`#${entry.globalIndex + 1}`}
                    unitRoman={unitRomanByNum[entry.item.unitNumber] || entry.item.unitNumber}
                    progress={driveProgress}
                    onProgressChange={setDriveProgress}
                    onOpenPdfModal={setDrivePdfModal}
                    defaultShowCrop={showAllCrops}
                    repeatInfo={repeatClusters.get(`drive:${entry.item.id}`) || null}
                    extraBadges={<span className="badge badge-gray">7 Drive PYQ</span>}
                  />
                )
              )}
            </div>
          )}

          {unifiedTotalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safeUnifiedPage <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <span>Page {safeUnifiedPage} of {unifiedTotalPages}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={safeUnifiedPage >= unifiedTotalPages}
                onClick={() => setPage(p => Math.min(unifiedTotalPages, p + 1))}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          )}

          {drivePdfModal && <PyqPdfPageModal modal={drivePdfModal} onClose={() => setDrivePdfModal(null)} />}
        </>
      ) : (
        <>
          {/* Core 3 Papers Summary Tally */}
          <div className="extra-pyq-library" style={{ marginBottom: 14 }}>
            <div className="extra-pyq-lib-head">
              <div>
                <h2>3 Core TNPSC Code 400 Booklets — Complete 200-Q Tally</h2>
                <p className="muted-text">
                  All 3 official Code 400 papers are 100% syllabus matched (600 matched + 0 unmatched = <strong>600 / 600</strong> Qs).
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => launchMode('mixed', { count: 50, sourceMix: 'pyq_only', unitNumbers: [1,2,3,4,5,6,7,8,9,10] })}
              >
                <Play size={14} /> Mock Test (Core 600)
              </button>
            </div>
            <div className="extra-paper-grid">
              {CORE_YEAR_TALLIES.map((p) => {
                const isActive = year === p.year;
                return (
                  <div key={p.year} className={`extra-paper-card ${isActive ? 'active' : ''}`}>
                    <div className="extra-paper-top">
                      <span className="badge badge-blue">SUB Code 400 Non-Interview</span>
                      <span className="badge badge-green">200/200 Qs</span>
                    </div>
                    <strong>{p.label}</strong>
                    <div className="extra-paper-tally-row">
                      <button
                        type="button"
                        className={`extra-tally-btn ${isActive && coreMatchTab === 'matched' ? 'active' : ''}`}
                        onClick={() => {
                          setCoreMatchTab('matched');
                          setYear(p.year);
                          setPage(1);
                        }}
                      >
                        <CheckCircle2 size={12} /> Matched: {p.matched}
                      </button>
                      <button
                        type="button"
                        className={`extra-tally-btn is-unmatched ${isActive && coreMatchTab === 'unmatched' ? 'active' : ''}`}
                        onClick={() => {
                          setCoreMatchTab('unmatched');
                          setYear(p.year);
                          setPage(1);
                        }}
                      >
                        <XCircle size={12} /> Unmatched: {p.unmatched}
                      </button>
                    </div>
                    <div className="extra-paper-actions">
                      <button
                        type="button"
                        className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => {
                          setYear(isActive ? 'all' : p.year);
                          setCoreMatchTab('matched');
                          setPage(1);
                        }}
                      >
                        {isActive ? 'All Years' : 'Filter (200)'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => launchMode('year_pyq', { year: Number(p.year) })}
                      >
                        <Play size={13} /> Test Paper
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Core Matched vs Unmatched Tabs */}
          <div className="pyq-bank-tabs" role="tablist" style={{ marginBottom: 10 }}>
            <button
              type="button"
              role="tab"
              aria-selected={coreMatchTab === 'matched'}
              className={`pyq-bank-tab ${coreMatchTab === 'matched' ? 'active' : ''}`}
              onClick={() => {
                setCoreMatchTab('matched');
                setPage(1);
              }}
            >
              <CheckCircle2 size={15} /> Syllabus Matched ({coreMatchedCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={coreMatchTab === 'unmatched'}
              className={`pyq-bank-tab ${coreMatchTab === 'unmatched' ? 'active' : ''}`}
              onClick={() => {
                setCoreMatchTab('unmatched');
                setPage(1);
              }}
            >
              <XCircle size={15} /> Syllabus Unmatched (0)
            </button>
          </div>

          {/* Filters Bar */}
          <div className="filter-panel">
            <form onSubmit={handleSearchSubmit} className="search-row">
              <div className="search-input-wrap flex-1">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search by keyword, formula, or exact question number (e.g., 194, Sumpner, 8255)..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary">Search</button>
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
                <span><Filter size={12} /> Exam Year</span>
                <select value={year} onChange={e => { setYear(e.target.value); setPage(1); }}>
                  <option value="all">All Years (2024–2026)</option>
                  <option value="2024">2024 Paper</option>
                  <option value="2025">2025 Paper</option>
                  <option value="2026">2026 Paper</option>
                </select>
              </label>

              <label>
                <span>Syllabus Match</span>
                <select
                  value={coreMatchTab}
                  onChange={e => {
                    setCoreMatchTab(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="matched">Syllabus Matched ({coreMatchedCount})</option>
                  <option value="unmatched">Syllabus Unmatched (0)</option>
                </select>
              </label>

              <label>
                <span>Unit (I – X)</span>
                <select
                  value={unit}
                  onChange={e => {
                    setUnit(e.target.value);
                    setTopicId('all');
                    setPage(1);
                    setSearchParams(e.target.value === 'all' ? { tab: 'core' } : { tab: 'core', unit: e.target.value });
                  }}
                >
                  <option value="all">All 10 Units</option>
                  {units.map(u => (
                    <option key={u.unitNumber} value={u.unitNumber}>
                      Unit {u.romanNumeral} – {u.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Syllabus Topic</span>
                <select value={topicId} onChange={e => { setTopicId(e.target.value); setPage(1); }}>
                  <option value="all">All Topics</option>
                  {filteredTopics.map(t => (
                    <option key={t.id} value={t.id}>
                      U{t.roman_numeral}: {t.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Practice Status</span>
                <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
                  <option value="all">All Questions</option>
                  <option value="unattempted">Unattempted</option>
                  <option value="attempted">Attempted</option>
                  <option value="correct">Correctly Solved</option>
                  <option value="incorrect">Incorrect (Needs Review)</option>
                  <option value="bookmarked">Bookmarked</option>
                </select>
              </label>

              <label>
                <span>Verification Status</span>
                <select value={verification} onChange={e => { setVerification(e.target.value); setPage(1); }}>
                  <option value="all">All Statuses</option>
                  <option value="verified">Exclude Disputed / Incomplete (Verified Only)</option>
                  <option value="disputed">Disputed / Errata (44)</option>
                  <option value="unverified">Unverified / Incomplete (1)</option>
                </select>
              </label>
            </div>
          </div>

          {/* Results Header */}
          <div className="results-bar">
            <span>
              Showing <strong>{coreResult.items.length}</strong> of <strong>{coreResult.total}</strong>{' '}
              {coreMatchTab === 'unmatched' ? 'syllabus-unmatched' : 'syllabus-matched'} questions (Page {coreResult.page} of {coreResult.totalPages})
            </span>
          </div>

          {coreMatchTab === 'unmatched' ? (
            <div className="empty-state">
              All 600 questions from the Core 2024, 2025, and 2026 Code 400 papers are 100% matched to Units I–X (0 unmatched questions). Switch to <strong>7 Drive PYQs</strong> to view the 132 unmatched questions from the extra booklets.
            </div>
          ) : coreLoading ? (
            <div className="loading-state">Loading PYQs...</div>
          ) : coreResult.items.length === 0 ? (
            <div className="empty-state">No PYQs matched your current filters. Try resetting a filter or clearing the search box.</div>
          ) : (
            <div className="pyq-list">
              {coreResult.items.map((item, idx) => (
                <PyqCard
                  key={item.id}
                  pyq={item}
                  indexLabel={`#${(coreResult.page - 1) * PAGE_SIZE + idx + 1}`}
                  defaultShowCrop={showAllCrops}
                  onStatusChange={handleCardStatusChange}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {coreMatchTab === 'matched' && coreResult.totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <span>Page {coreResult.page} of {coreResult.totalPages}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= coreResult.totalPages}
                onClick={() => setPage(p => Math.min(coreResult.totalPages, p + 1))}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
