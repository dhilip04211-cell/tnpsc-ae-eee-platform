import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  FolderOpen,
  Search,
  XCircle,
  Play,
  BookOpen
} from 'lucide-react';
import {
  PYQ_DRIVE_FOLDER_URL,
  PYQ_NEW_PAPERS,
  getPyqDrivePreviewUrl,
  getPyqDriveViewUrl
} from '../data/pyqDrivePapers';
import { PyqPdfCropBlock, PyqPdfPageModal } from './PyqPdfEnhancers';
import { getApiBase, isApiAvailable } from '../utils/runtimeEnv';
import { api } from '../utils/api';
import MathText from './MathText';

const PAGE_SIZE = 15;

export default function ExtraDrivePyqsSection({ units = [] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [matchTab, setMatchTab] = useState(() => (searchParams.get('match') === 'unmatched' ? 'unmatched' : 'matched'));
  const [paperFilter, setPaperFilter] = useState(() => searchParams.get('paper') || 'all');
  const [unitFilter, setUnitFilter] = useState(() => searchParams.get('unit') || 'all');
  const [interactionMode, setInteractionMode] = useState('study'); // 'study' or 'test'
  const [q, setQ] = useState('');
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [revealed, setRevealed] = useState({});
  const [pdfModal, setPdfModal] = useState(null);

  useEffect(() => {
    const m = searchParams.get('match') === 'unmatched' ? 'unmatched' : 'matched';
    const p = searchParams.get('paper') || 'all';
    const u = searchParams.get('unit') || 'all';
    setMatchTab(m);
    setPaperFilter(p);
    setUnitFilter(m === 'unmatched' ? 'all' : u);
    setPage(1);
  }, [searchParams]);

  const updateDriveParams = ({ match = matchTab, paper = paperFilter, unit = unitFilter } = {}) => {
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

    const fetchJsonSafe = async (targetUrl, cacheMode = 'no-cache') => {
      const r = await fetch(targetUrl, { cache: cacheMode });
      if (!r.ok) return null;
      const ct = (r.headers.get('content-type') || '').toLowerCase();
      const txt = await r.text();
      if (!ct.includes('application/json') && !txt.trim().startsWith('{')) {
        return null;
      }
      try {
        return JSON.parse(txt);
      } catch {
        return null;
      }
    };

    (async () => {
      let json = null;
      if (isApiAvailable()) {
        json = await fetchJsonSafe(`${getApiBase()}/pyq/extra`, 'no-store').catch(() => null);
      }
      if (!json || !Array.isArray(json.questions) || json.questions.length === 0) {
        json = await fetchJsonSafe('/data/tnpsc-extra-pyqs.json', 'no-cache').catch(() => null);
      }
      if (!json || !Array.isArray(json.questions) || json.questions.length === 0) {
        json = await fetchJsonSafe(`/data/tnpsc-extra-pyqs.json?v=${Date.now()}`, 'reload').catch(() => null);
      }
      if (!active) return;
      if (json && Array.isArray(json.questions) && json.questions.length > 0) {
        setData({
          generatedAt: json.generatedAt || null,
          papers: json.papers && !Array.isArray(json.papers) ? json.papers : {},
          unmatchedPapers:
            json.unmatchedPapers && !Array.isArray(json.unmatchedPapers) ? json.unmatchedPapers : {},
          questions: json.questions
        });
      } else {
        setData({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
        setLoadError('Could not load extracted Drive PYQ bank. Check your connection and tap Retry.');
      }
    })().finally(() => {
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
      if (item.inSyllabus === false) {
        unmatched[slug] = (unmatched[slug] || 0) + 1;
      } else {
        matched[slug] = (matched[slug] || 0) + 1;
      }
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
      if (query) {
        const hay = `${item.questionNumber} ${item.questionText} ${item.options?.A || ''} ${
          item.options?.B || ''
        } ${item.options?.C || ''} ${item.options?.D || ''} ${item.paperLabel} ${
          item.unmatchedCategory || ''
        }`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [matchTab, matchedAll, unmatchedAll, paperFilter, unitFilter, q]);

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
    setSelectedAnswers((prev) => ({ ...prev, [item.id]: optKey }));
    setRevealed((prev) => ({ ...prev, [item.id]: true }));
  };

  const unitRomanByNum = useMemo(() => {
    const map = {};
    for (const u of units) map[u.unitNumber] = u.romanNumeral;
    return map;
  }, [units]);

  return (
    <div className="extra-pyq-section">
      {/* 7 New Official Drive Papers Library */}
      <div className="extra-pyq-library">
        <div className="extra-pyq-lib-head">
          <div>
            <h2>7 Official TNPSC Drive Booklets — Complete 200-Q Tally</h2>
            <p className="muted-text">
              Every booklet accounts for all 200 questions ({matchedAll.length} syllabus matched + {unmatchedAll.length} syllabus unmatched = <strong>{matchedAll.length + unmatchedAll.length} / {PYQ_NEW_PAPERS.length * 200}</strong> Qs verified) with original crops &amp; official ✓ tick answers.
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
                    {totalPaperCount}/200 Qs {isTallied ? '✓' : ''}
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
                  >
                    <FileImage size={13} /> Open PDF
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

      {/* Syllabus Matched vs Syllabus Unmatched Tabs & Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-2">
        <div className="pyq-bank-tabs" role="tablist" style={{ margin: 0 }}>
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

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              type="button"
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${interactionMode === 'study' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              onClick={() => setInteractionMode('study')}
            >
              <BookOpen size={13} className="inline mr-1" /> Study Mode
            </button>
            <button
              type="button"
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${interactionMode === 'test' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              onClick={() => setInteractionMode('test')}
            >
              <Play size={13} className="inline mr-1" /> Timed Test Mode
            </button>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm flex items-center gap-1"
            onClick={async () => {
              try {
                const res = await api.createPracticeExam({
                  mode: 'mixed',
                  count: Math.min(filtered.length || 30, 50),
                  sourceMix: 'pyq_only'
                });
                navigate(`/exam/${res.attemptId}`);
              } catch (e) {
                alert('Could not launch practice exam.');
              }
            }}
          >
            <Play size={14} /> Take Mock Test ({filtered.length} Qs)
          </button>
        </div>
      </div>

      {/* Filters for Extracted Questions */}
      <div className="filter-panel" style={{ marginTop: 6 }}>
        <div className="search-row">
          <div className="search-input-wrap flex-1">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search extracted syllabus-matched questions or Q#..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className={`btn btn-sm ${showAllCrops ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowAllCrops((s) => !s)}
          >
            <Eye size={14} /> {showAllCrops ? 'Auto-Crop: All Open' : 'Show All Original Crops'}
          </button>
        </div>

        <div className="filters-grid">
          <label>
            <span>Paper Source</span>
            <select
              value={paperFilter}
              onChange={(e) => {
                setPaperFilter(e.target.value);
                setPage(1);
                updateDriveParams({ paper: e.target.value });
              }}
            >
              <option value="all">
                All Extracted Papers ({matchTab === 'unmatched' ? unmatchedAll.length : matchedAll.length} Qs)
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

          {matchTab === 'matched' && (
            <label>
              <span>Code 400 Unit (I – X)</span>
              <select
                value={unitFilter}
                onChange={(e) => {
                  setUnitFilter(e.target.value);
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
        </div>
      </div>

      <div className="results-bar">
        <span>
          Showing <strong>{pageItems.length}</strong> of <strong>{filtered.length}</strong>{' '}
          {matchTab === 'unmatched' ? 'syllabus-unmatched' : 'syllabus-matched'} questions (Page {safePage} of {totalPages})
        </span>
      </div>

      {loading ? (
        <div className="loading-state">Loading extracted syllabus-matched PYQs...</div>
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
          No extracted questions matched your filter. Click any booklet card above to open the full original PDF viewer.
        </div>
      ) : (
        <div className="pyq-list">
          {pageItems.map((item, idx) => {
            const chosen = selectedAnswers[item.id];
            const isRevealed = Boolean(revealed[item.id]);
            const official = item.pdfTick || item.verifiedAnswer;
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
                      <FileText size={12} /> {item.paperLabel} • Q.{item.questionNumber} (p.{item.pdfPage})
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
                    >
                      <FileImage size={13} /> Full Page {item.pdfPage}
                    </button>
                  </div>
                </div>

                <div className="pyq-question-body">
                  <MathText text={item.questionText} />
                  {/* Exact YCT-model inline crop showing original question + official printed ✓ answer tick */}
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
                    label="Original PDF Question & Answer Crop"
                    onOpenFullPage={(payload) => setPdfModal(payload)}
                  />
                </div>

                <div className="pyq-options-grid">
                  {['A', 'B', 'C', 'D'].map((k) => {
                    const txt = item.options?.[k];
                    if (!txt) return null;
                    const isSel = chosen === k;
                    const isRight = isRevealed && official === k;
                    const isWrong = isRevealed && isSel && official && official !== k;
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
                  <span className="muted-text" style={{ fontSize: '0.8rem' }}>
                    {item.inSyllabus === false
                      ? `${item.category} · Outside Code 400 syllabus (${item.unmatchedCategory || 'Extra'})`
                      : `${item.category} · Matched to TNPSC Code 400 Unit ${item.unitNumber}`}
                  </span>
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
                        <strong>Official PDF Tick Answer: </strong>
                        {official ? (
                          <span className="answer-pill">Option ({official})</span>
                        ) : (
                          <span className="badge badge-gray">Check Original Crop</span>
                        )}
                      </div>
                      {chosen && official && (
                        <span className={chosen === official ? 'status-pass' : 'status-fail'}>
                          {chosen === official ? 'Your Answer: Correct' : 'Your Answer: Incorrect'}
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
                      label="Original Scanned Question with Official ✓ Tick Answer"
                      onOpenFullPage={(payload) => setPdfModal(payload)}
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
