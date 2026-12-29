import React, { useEffect, useMemo, useState } from 'react';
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
  XCircle
} from 'lucide-react';
import {
  PYQ_DRIVE_FOLDER_URL,
  PYQ_NEW_PAPERS,
  getPyqDrivePreviewUrl,
  getPyqDriveViewUrl
} from '../data/pyqDrivePapers';
import { PyqPdfCropBlock, PyqPdfPageModal } from './PyqPdfEnhancers';
import { getApiBase, isApiAvailable } from '../utils/runtimeEnv';
import MathText from './MathText';

const PAGE_SIZE = 15;

export default function ExtraDrivePyqsSection({ units = [] }) {
  const [data, setData] = useState({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
  const [loading, setLoading] = useState(true);
  const [matchTab, setMatchTab] = useState('matched'); // 'matched' | 'unmatched'
  const [paperFilter, setPaperFilter] = useState('all');
  const [unitFilter, setUnitFilter] = useState('all');
  const [q, setQ] = useState('');
  const [showAllCrops, setShowAllCrops] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [revealed, setRevealed] = useState({});
  const [pdfModal, setPdfModal] = useState(null);

  useEffect(() => {
    let active = true;
    const url = isApiAvailable() ? `${getApiBase()}/pyq/extra` : '/data/tnpsc-extra-pyqs.json';
    fetch(url, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : fetch('/data/tnpsc-extra-pyqs.json').then((r2) => r2.json())))
      .then((json) => {
        if (!active) return;
        setData({
          generatedAt: json?.generatedAt || null,
          papers: json?.papers || {},
          unmatchedPapers: json?.unmatchedPapers || {},
          questions: Array.isArray(json?.questions) ? json.questions : []
        });
      })
      .catch(() => {
        if (active) setData({ generatedAt: null, papers: {}, unmatchedPapers: {}, questions: [] });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const matchedAll = useMemo(
    () => data.questions.filter((item) => item.inSyllabus !== false),
    [data.questions]
  );
  const unmatchedAll = useMemo(
    () => data.questions.filter((item) => item.inSyllabus === false),
    [data.questions]
  );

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
            <h2>7 New Official TNPSC Drive Booklets</h2>
            <p className="muted-text">
              Syllabus-matched EEE questions extracted with exact cropped original question + official ✓ tick answer visible underneath.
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
            const matchedCount = Number(data.papers?.[p.slug] || 0);
            const unmatchedCount = Number(data.unmatchedPapers?.[p.slug] || 0);
            const totalPaperCount = matchedCount + unmatchedCount;
            const active = paperFilter === p.slug;
            return (
              <div key={p.slug} className={`extra-paper-card ${active ? 'active' : ''}`}>
                <div className="extra-paper-top">
                  <span className="badge badge-blue">{p.category}</span>
                  <span className="extra-paper-size">{p.sizeLabel}</span>
                </div>
                <strong>{p.title}</strong>
                <div className="extra-paper-meta">
                  <span>{p.defaultPages} pages</span>
                  <span>•</span>
                  {totalPaperCount > 0 ? (
                    <span className="extra-paper-count">
                      {matchedCount} matched{unmatchedCount > 0 ? ` · ${unmatchedCount} unmatched` : ''}
                    </span>
                  ) : (
                    <span className="muted-text">Original viewer ready</span>
                  )}
                </div>
                <div className="extra-paper-actions">
                  {totalPaperCount > 0 && (
                    <button
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => {
                        setPaperFilter(active ? 'all' : p.slug);
                        setPage(1);
                      }}
                    >
                      {active ? 'Showing Qs' : `View ${totalPaperCount} Qs`}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openPaperViewer(p, 1)}
                  >
                    <FileImage size={13} /> Open PDF Viewer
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

      {/* Syllabus Matched vs Syllabus Unmatched Tabs */}
      <div className="pyq-bank-tabs" role="tablist" style={{ marginTop: 14, marginBottom: 8 }}>
        <button
          type="button"
          role="tab"
          aria-selected={matchTab === 'matched'}
          className={`pyq-bank-tab ${matchTab === 'matched' ? 'active' : ''}`}
          onClick={() => {
            setMatchTab('matched');
            setPage(1);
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
          }}
        >
          <XCircle size={15} /> Syllabus Unmatched ({unmatchedAll.length})
        </button>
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
              }}
            >
              <option value="all">
                All Extracted Papers ({matchTab === 'unmatched' ? unmatchedAll.length : matchedAll.length} Qs)
              </option>
              {PYQ_NEW_PAPERS.filter((p) =>
                matchTab === 'unmatched'
                  ? (data.unmatchedPapers?.[p.slug] || 0) > 0
                  : (data.papers?.[p.slug] || 0) > 0
              ).map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.shortLabel} ({matchTab === 'unmatched' ? data.unmatchedPapers[p.slug] : data.papers[p.slug]} Qs)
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
                    {official && (
                      <span className="badge badge-green">
                        <CheckCircle2 size={13} /> Official Tick: ({official})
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
