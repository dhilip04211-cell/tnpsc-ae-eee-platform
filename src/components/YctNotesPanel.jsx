import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileImage,
  FileText,
  Loader2,
  LogIn,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { emitSyllabusStateChanged } from '../utils/studyStore';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { clearClientPdfCache, openDrivePdfById } from '../utils/clientYctPdf';

const NOTES_PROGRESS_KEY = 'ae_eee_yct_notes_v1';
const ZOOM_LEVELS = [1, 1.25, 1.5, 2, 2.5, 3];
const MAX_CANVAS_PIXELS = 24_000_000;

function loadNotesProgress() {
  try {
    const raw = localStorage.getItem(NOTES_PROGRESS_KEY);
    if (!raw) return { readPages: {}, bookmarks: {} };
    const p = JSON.parse(raw);
    return {
      readPages: p && typeof p.readPages === 'object' ? p.readPages : {},
      bookmarks: p && typeof p.bookmarks === 'object' ? p.bookmarks : {}
    };
  } catch {
    return { readPages: {}, bookmarks: {} };
  }
}

function saveNotesProgress(val) {
  try {
    let existingMastery = {};
    const prevRaw = localStorage.getItem(NOTES_PROGRESS_KEY);
    if (prevRaw) {
      const prev = JSON.parse(prevRaw);
      if (prev && typeof prev.cheatMastery === 'object') {
        existingMastery = prev.cheatMastery;
      }
    }
    localStorage.setItem(
      NOTES_PROGRESS_KEY,
      JSON.stringify({ ...val, cheatMastery: existingMastery })
    );
  } catch {
    // ignore storage limits
  }
}

function renderFormattedLine(text, idx) {
  const isBullet = /^[•▪◦\-–]/.test(text);
  const isRemember = /remember point|important point|note\s*:/i.test(text);
  const cls = isRemember
    ? 'yctn-line yctn-remember'
    : isBullet
    ? 'yctn-line yctn-bullet'
    : 'yctn-line';
  return (
    <div key={idx} className={cls}>
      {text}
    </div>
  );
}

function getPageImageUrl(indexData, pageNum) {
  const tpl = indexData?.imagePathTemplate || '/data/yct-notes/pages/p-{page}.webp';
  return tpl.replace('{page}', String(pageNum));
}

export default function YctNotesPanel({
  fixedUnitNumber = null,
  initialPage = null,
  onIndexLoaded,
  onOpenCheatSheet = null
}) {
  const workspace = useGoogleWorkspace();
  const accessToken = workspace?.accessToken || null;
  const [indexData, setIndexData] = useState(null);
  const [indexError, setIndexError] = useState('');
  const [loadingIndex, setLoadingIndex] = useState(true);

  const [selectedUnitNum, setSelectedUnitNum] = useState(
    fixedUnitNumber ? Number(fixedUnitNumber) : 1
  );
  const cacheRef = useRef({});
  const [unitData, setUnitData] = useState(null);
  const [loadingUnit, setLoadingUnit] = useState(false);

  // Default to Exact PDF Page view; prefers Original HD vector PDF from Google Drive when connected
  const [viewMode, setViewMode] = useState('page'); // page | text
  const [preferHdPdf, setPreferHdPdf] = useState(true);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [activePageNum, setActivePageNum] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pageFullscreen, setPageFullscreen] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Live Original PDF.js vector rendering state
  const [hdStatus, setHdStatus] = useState('idle'); // idle | loading | ready | error
  const [hdError, setHdError] = useState('');
  const [hdRetryTick, setHdRetryTick] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(860);
  const viewportRef = useRef(null);
  const hdCanvasRef = useRef(null);
  const hdRenderTaskRef = useRef(null);

  const [progress, setProgress] = useState(() => loadNotesProgress());

  useEffect(() => {
    if (fixedUnitNumber) {
      setSelectedUnitNum(Number(fixedUnitNumber));
      setActiveChapterIdx(0);
      setActivePageNum(null);
      setSearchQuery('');
      setZoom(1);
    }
  }, [fixedUnitNumber]);

  const isSwitchingNotesRef = useRef(false);

  useEffect(() => {
    if (isSwitchingNotesRef.current) {
      isSwitchingNotesRef.current = false;
      return;
    }
    saveNotesProgress(progress);
    emitSyllabusStateChanged('yct_notes');
  }, [progress]);

  useEffect(() => {
    const onAccountSwitch = () => {
      isSwitchingNotesRef.current = true;
      setProgress(loadNotesProgress());
    };
    window.addEventListener('ae-eee-account-switched', onAccountSwitch);
    return () => window.removeEventListener('ae-eee-account-switched', onAccountSwitch);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingIndex(true);
    fetch('/data/yct-notes/index.json')
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load YCT Notes index (${r.status})`);
        return r.json();
      })
      .then(d => {
        if (cancelled) return;
        setIndexData(d);
        setLoadingIndex(false);
        if (onIndexLoaded) onIndexLoaded(d);
      })
      .catch(err => {
        if (cancelled) return;
        setIndexError(err.message || 'Unable to load YCT Capsule Notes.');
        setLoadingIndex(false);
      });
    return () => { cancelled = true; };
  }, [onIndexLoaded]);

  useEffect(() => {
    if (!indexData || !selectedUnitNum) return;
    setActiveChapterIdx(0);
    setActivePageNum(null);
    setSearchQuery('');
    setZoom(1);

    if (cacheRef.current[selectedUnitNum]) {
      setUnitData(cacheRef.current[selectedUnitNum]);
      return;
    }

    let cancelled = false;
    setLoadingUnit(true);
    fetch(`/data/yct-notes/unit-${selectedUnitNum}.json`)
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load Unit ${selectedUnitNum} notes`);
        return r.json();
      })
      .then(d => {
        if (cancelled) return;
        cacheRef.current[selectedUnitNum] = d;
        setUnitData(d);
        setLoadingUnit(false);
      })
      .catch(() => {
        if (!cancelled) {
          setUnitData(null);
          setLoadingUnit(false);
        }
      });
    return () => { cancelled = true; };
  }, [indexData, selectedUnitNum]);

  useEffect(() => {
    if (!initialPage || !unitData?.chapters?.length) return;
    const target = Number(initialPage);
    if (!Number.isFinite(target) || target <= 0) return;
    for (let i = 0; i < unitData.chapters.length; i += 1) {
      const ch = unitData.chapters[i];
      if ((ch.pages || []).some((p) => Number(p.page) === target)) {
        setActiveChapterIdx(i);
        setActivePageNum(target);
        return;
      }
    }
  }, [initialPage, unitData]);

  const activeChapter = unitData?.chapters?.[activeChapterIdx] || unitData?.chapters?.[0] || null;
  const chapterPages = activeChapter?.pages || [];
  const currentPageObj = useMemo(() => {
    if (!chapterPages.length) return null;
    if (activePageNum !== null) {
      return chapterPages.find(p => p.page === activePageNum) || chapterPages[0];
    }
    return chapterPages[0];
  }, [chapterPages, activePageNum]);

  const currentPageIdx = currentPageObj
    ? chapterPages.findIndex(p => p.page === currentPageObj.page)
    : 0;

  useEffect(() => {
    setImgError(false);
  }, [currentPageObj?.page]);

  // Measure viewport width so live vector PDF renders at exact screen pixels x zoom x DPR
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;
    const update = () => {
      const pad = pageFullscreen ? 0 : 32;
      const w = Math.max(280, el.clientWidth - pad);
      setViewportWidth((prev) => (Math.abs(prev - w) > 8 ? w : prev));
    };
    update();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(el);
    }
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [pageFullscreen, viewMode, loadingUnit]);

  const driveFileIdForRender = indexData?.driveFileId || '';
  const targetHdPageNum = currentPageObj?.page || activeChapter?.startPage || 1;
  const shouldRenderHdPdf =
    viewMode === 'page' && preferHdPdf && Boolean(accessToken) && Boolean(driveFileIdForRender);

  // Stream & render the exact original PDF page vectorially with PDF.js (zero lossy compression)
  useEffect(() => {
    if (!shouldRenderHdPdf) {
      setHdStatus('idle');
      setHdError('');
      return undefined;
    }

    let cancelled = false;
    setHdStatus('loading');
    setHdError('');

    async function drawOriginalPage() {
      if (hdRenderTaskRef.current) {
        try {
          hdRenderTaskRef.current.cancel();
        } catch {
          // ignore cancel race
        }
        hdRenderTaskRef.current = null;
      }

      try {
        const doc = await openDrivePdfById(
          driveFileIdForRender,
          accessToken,
          'YCT Capsule Notes'
        );
        if (cancelled) return;
        const clampedPage = Math.max(1, Math.min(doc.numPages, Number(targetHdPageNum)));
        const page = await doc.getPage(clampedPage);
        if (cancelled) return;

        const baseVp = page.getViewport({ scale: 1 });
        const canvas = hdCanvasRef.current;
        if (!canvas || cancelled) return;

        const maxDisplayW = pageFullscreen
          ? Math.max(300, window.innerWidth)
          : Math.min(920, viewportWidth);
        const fitScale = pageFullscreen
          ? Math.min(
              maxDisplayW / baseVp.width,
              Math.max(300, window.innerHeight - 12) / baseVp.height
            )
          : maxDisplayW / baseVp.width;
        const cssScale = Math.max(0.4, fitScale * zoom);
        const cssVp = page.getViewport({ scale: cssScale });

        const rawDpr = Math.min(window.devicePixelRatio || 1, 3.5);
        const safeDprLimit = Math.sqrt(
          MAX_CANVAS_PIXELS / Math.max(1, cssVp.width * cssVp.height)
        );
        const dpr = Math.max(1, Math.min(rawDpr, safeDprLimit));

        const ctx = canvas.getContext('2d', { alpha: false });
        canvas.width = Math.max(1, Math.floor(cssVp.width * dpr));
        canvas.height = Math.max(1, Math.floor(cssVp.height * dpr));
        canvas.style.width = `${Math.floor(cssVp.width)}px`;
        canvas.style.height = `${Math.floor(cssVp.height)}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cssVp.width, cssVp.height);

        const task = page.render({ canvasContext: ctx, viewport: cssVp });
        hdRenderTaskRef.current = task;
        await task.promise;
        if (!cancelled) setHdStatus('ready');
      } catch (err) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        setHdStatus('error');
        setHdError(err?.message || 'Could not stream original PDF from Google Drive.');
      }
    }

    drawOriginalPage();
    return () => {
      cancelled = true;
      if (hdRenderTaskRef.current) {
        try {
          hdRenderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        hdRenderTaskRef.current = null;
      }
    };
  }, [
    shouldRenderHdPdf,
    driveFileIdForRender,
    accessToken,
    targetHdPageNum,
    viewportWidth,
    zoom,
    pageFullscreen,
    hdRetryTick
  ]);

  const handleConnectDriveForHd = async () => {
    setHdError('');
    const action = workspace?.user ? workspace?.refreshDriveAuth : workspace?.signIn;
    if (!action) {
      setHdError('Google Drive sign-in is unavailable right now.');
      return;
    }
    const ok = await action();
    if (ok) {
      clearClientPdfCache();
      setPreferHdPdf(true);
      setHdStatus('loading');
      setHdRetryTick((t) => t + 1);
    }
  };

  // Keyboard navigation in Exact Page fullscreen (Esc exits, Left/Right flips pages)
  useEffect(() => {
    if (!pageFullscreen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setPageFullscreen(false);
      } else if (e.key === 'ArrowRight' && currentPageIdx < chapterPages.length - 1) {
        setActivePageNum(chapterPages[currentPageIdx + 1].page);
      } else if (e.key === 'ArrowLeft' && currentPageIdx > 0) {
        setActivePageNum(chapterPages[currentPageIdx - 1].page);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pageFullscreen, currentPageIdx, chapterPages]);

  const toggleRead = (pageNum) => {
    setProgress(prev => {
      const next = { ...prev.readPages };
      if (next[pageNum]) delete next[pageNum];
      else next[pageNum] = true;
      return { ...prev, readPages: next };
    });
  };

  const toggleBookmark = (pageNum) => {
    setProgress(prev => {
      const next = { ...prev.bookmarks };
      if (next[pageNum]) delete next[pageNum];
      else next[pageNum] = true;
      return { ...prev, bookmarks: next };
    });
  };

  const unitReadStats = useMemo(() => {
    if (!unitData?.chapters) return { read: 0, total: 0, pct: 0 };
    let total = 0;
    let read = 0;
    for (const ch of unitData.chapters) {
      for (const pg of ch.pages) {
        total++;
        if (progress.readPages[pg.page]) read++;
      }
    }
    return { read, total, pct: total ? Math.round((read / total) * 100) : 0 };
  }, [unitData, progress.readPages]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !unitData?.chapters) return null;
    const hits = [];
    for (const ch of unitData.chapters) {
      for (const pg of ch.pages) {
        const lines = [...(pg.left || []), ...(pg.right || [])].filter(ln =>
          ln.toLowerCase().includes(q)
        );
        if (lines.length > 0) {
          hits.push({ chapterTitle: ch.title, page: pg.page, lines: lines.slice(0, 12) });
        }
      }
    }
    return hits;
  }, [searchQuery, unitData]);

  const stepZoom = (delta) => {
    setZoom(prev => {
      const idx = ZOOM_LEVELS.indexOf(prev);
      const nextIdx = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, (idx === -1 ? 0 : idx) + delta));
      return ZOOM_LEVELS[nextIdx];
    });
  };

  if (loadingIndex) {
    return (
      <div className="yct-loading-card">
        <div className="yct-spinner" />
        <p>Loading YCT Capsule Notes…</p>
      </div>
    );
  }

  if (indexError || !indexData) {
    return <div className="yct-error-card"><p>{indexError || 'Notes unavailable.'}</p></div>;
  }

  const currentPageNumber = currentPageObj?.page || activeChapter?.startPage || 1;
  const pageImgUrl = getPageImageUrl(indexData, currentPageNumber);
  const driveViewUrl = indexData.driveViewUrl;
  const readerDeepLink = indexData.driveFileId
    ? `/reader/${encodeURIComponent(indexData.driveFileId)}?page=${currentPageNumber}`
    : '';
  const showingHdPdf = shouldRenderHdPdf && hdStatus !== 'error';
  const isRead = Boolean(progress.readPages[currentPageNumber]);
  const isBookmarked = Boolean(progress.bookmarks[currentPageNumber]);

  return (
    <section className="yctn-panel">
      {/* Header Banner */}
      <div className="yct-hero">
        <div className="yct-hero-copy">
          <div className="yct-eyebrow">
            <BookOpen size={14} /> {indexData.syllabusRef} · YCT Capsule Notes
          </div>
          <h2>
            {unitData
              ? `YCT Capsule Notes — Unit ${unitData.romanNumeral}: ${unitData.title}`
              : 'YCT Electrical Engineering Capsule Notes'}
          </h2>
          <p>
            Original PDF vector viewer ({indexData.mappedPages} Code 400 pages across all 10 units) streamed
            directly at full screen DPI with zero compression blur, plus automatic offline preview fallback and
            Searchable Text mode.
          </p>
          {onOpenCheatSheet && (
            <div className="yctn-cheatsheet-cta-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onOpenCheatSheet}
              >
                <BookOpen size={14} /> Open 1-Page Unit Cheat Sheet
              </button>
              {[1, 2, 4, 10].includes(Number(selectedUnitNum)) && (
                <span className="yctn-cta-hint">
                  Includes expanded formulas, tables &amp; interactive diagram for this unit.
                </span>
              )}
              {Number(selectedUnitNum) === 6 && (
                <span className="yctn-cta-hint">
                  Splits all 41 pages into 6 bite-size revision sub-sections.
                </span>
              )}
            </div>
          )}
        </div>
        <div className="yct-stat-grid">
          <div className="yct-stat">
            <span className="yct-stat-val">{unitReadStats.total || indexData.mappedPages}</span>
            <span className="yct-stat-lbl">Pages</span>
          </div>
          <div className="yct-stat">
            <span className="yct-stat-val">{unitData?.chapters?.length || 10}</span>
            <span className="yct-stat-lbl">{unitData ? 'Chapters' : 'Units'}</span>
          </div>
          <div className="yct-stat">
            <span className="yct-stat-val">{unitReadStats.read}</span>
            <span className="yct-stat-lbl">Read</span>
          </div>
          <div className="yct-stat">
            <span className="yct-stat-val">{unitReadStats.pct}%</span>
            <span className="yct-stat-lbl">Progress</span>
          </div>
        </div>
      </div>

      {/* Unit Selector Strip (for RevisionPage / multi-unit view) */}
      {!fixedUnitNumber && (
        <div className="yct-unit-strip" role="tablist" aria-label="Choose unit notes">
          {indexData.units.map(u => (
            <button
              key={u.unitNumber}
              type="button"
              className={`yct-unit-pill ${selectedUnitNum === u.unitNumber ? 'active' : ''}`}
              onClick={() => setSelectedUnitNum(u.unitNumber)}
              title={u.title}
            >
              U{u.romanNumeral} <span>{u.totalPages}p</span>
            </button>
          ))}
        </div>
      )}

      {/* Mode Switch + Actions */}
      <div className="yct-toolbar">
        <div className="yct-seg-group">
          <button
            type="button"
            className={`yct-seg ${viewMode === 'page' ? 'active' : ''}`}
            onClick={() => setViewMode('page')}
          >
            <FileImage size={14} /> Exact PDF Page
          </button>
          <button
            type="button"
            className={`yct-seg ${viewMode === 'text' ? 'active' : ''}`}
            onClick={() => setViewMode('text')}
          >
            <FileText size={14} /> Searchable Text
          </button>
        </div>

        <div className="yct-toolbar-right">
          {viewMode === 'page' && accessToken && (
            <button
              type="button"
              className={`btn btn-sm ${preferHdPdf ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => setPreferHdPdf((v) => !v)}
              title="Toggle between original vector PDF quality and fast offline preview"
            >
              <Sparkles size={14} />
              {preferHdPdf ? 'HD Original PDF' : 'Switch to HD PDF'}
            </button>
          )}
          {viewMode === 'page' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setPageFullscreen(v => !v)}
            >
              {pageFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              {pageFullscreen ? 'Exit Fullscreen' : 'Fullscreen Page'}
            </button>
          )}
          {readerDeepLink && (
            <Link to={readerDeepLink} className="btn btn-secondary btn-sm">
              <BookOpen size={14} /> Full Reader
            </Link>
          )}
          <a
            href={driveViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={14} /> Drive PDF (p.{currentPageNumber})
          </a>
        </div>
      </div>

      {/* Chapter Picker inside the Unit */}
      {unitData?.chapters?.length > 0 && (
        <div className="yct-sub-filter-row">
          {unitData.chapters.map((ch, idx) => (
            <button
              key={ch.title}
              type="button"
              className={`yct-filter-chip ${activeChapterIdx === idx ? 'active' : ''}`}
              onClick={() => {
                setActiveChapterIdx(idx);
                setActivePageNum(ch.startPage);
                setSearchQuery('');
                setZoom(1);
              }}
            >
              {ch.title} (pp. {ch.startPage}–{ch.endPage})
            </button>
          ))}
        </div>
      )}

      {loadingUnit ? (
        <div className="yct-loading-card">
          <div className="yct-spinner" />
          <p>Loading Unit {selectedUnitNum} Capsule Notes…</p>
        </div>
      ) : viewMode === 'page' ? (
        /* Exact Rendered PDF Page Image Viewer */
        <div className={`yctn-img-shell ${pageFullscreen ? 'fullscreen' : ''}`}>
          {!pageFullscreen && (
            <div className="yctn-img-bar">
              <div className="yctn-img-bar-meta">
                <strong>{activeChapter?.title || 'YCT Capsule Notes'}</strong>
                <span className="yct-meta-tag">PDF Page {currentPageNumber}</span>
                <span className="yct-meta-tag">
                  {currentPageIdx + 1} / {chapterPages.length}
                </span>
                <span className={`yctn-hd-pill ${showingHdPdf ? 'is-hd' : 'is-preview'}`}>
                  {showingHdPdf
                    ? hdStatus === 'loading'
                      ? 'Loading Original HD…'
                      : 'Original PDF · HD'
                    : 'Offline Preview'}
                </span>
              </div>

              <div className="yctn-img-controls">
                <div className="yctn-zoom-group" role="group" aria-label="Zoom controls">
                  <button
                    type="button"
                    className="yctn-icon-btn"
                    disabled={zoom <= ZOOM_LEVELS[0]}
                    onClick={() => stepZoom(-1)}
                    title="Zoom out"
                  >
                    <ZoomOut size={15} />
                  </button>
                  <button
                    type="button"
                    className="yctn-zoom-readout"
                    onClick={() => setZoom(1)}
                    title="Reset zoom to fit"
                  >
                    {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
                  </button>
                  <button
                    type="button"
                    className="yctn-icon-btn"
                    disabled={zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
                    onClick={() => stepZoom(1)}
                    title="Zoom in"
                  >
                    <ZoomIn size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${isRead ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => toggleRead(currentPageNumber)}
                >
                  <CheckCircle2 size={14} />
                  {isRead ? 'Read' : 'Mark Read'}
                </button>

                <button
                  type="button"
                  className={`yct-bm-btn ${isBookmarked ? 'active' : ''}`}
                  onClick={() => toggleBookmark(currentPageNumber)}
                  title="Bookmark page"
                >
                  <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setPageFullscreen(true)}
                  title="View pure PDF page in fullscreen"
                >
                  <Maximize2 size={14} /> Fullscreen
                </button>
              </div>
            </div>
          )}

          {/* Quick page chips (hidden in fullscreen so only pure PDF displays) */}
          {!pageFullscreen && chapterPages.length > 1 && (
            <div className="yctn-page-strip" role="navigation" aria-label="Jump to PDF page">
              {chapterPages.map(pg => {
                const isActive = pg.page === currentPageNumber;
                const pgRead = Boolean(progress.readPages[pg.page]);
                const pgBm = Boolean(progress.bookmarks[pg.page]);
                return (
                  <button
                    key={pg.page}
                    type="button"
                    className={`yctn-page-chip ${isActive ? 'active' : ''} ${pgRead ? 'read' : ''} ${pgBm ? 'bm' : ''}`}
                    onClick={() => setActivePageNum(pg.page)}
                    title={`PDF Page ${pg.page}${pgRead ? ' (Read)' : ''}${pgBm ? ' (Bookmarked)' : ''}`}
                  >
                    {pg.page}
                  </button>
                );
              })}
            </div>
          )}

          {/* Subtle upgrade banner when falling back to 978px offline WebP */}
          {!pageFullscreen && !showingHdPdf && (
            <div className="yctn-hd-banner">
              <span>
                {hdStatus === 'error'
                  ? hdError || 'Could not load original HD PDF — showing offline preview.'
                  : 'Showing offline preview image. Connect Google Drive to stream the crisp original HD PDF.'}
              </span>
              <div className="yctn-hd-banner-actions">
                {hdStatus === 'error' && accessToken ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      clearClientPdfCache();
                      setPreferHdPdf(true);
                      setHdStatus('loading');
                      setHdRetryTick((t) => t + 1);
                    }}
                  >
                    <RefreshCw size={13} /> Retry HD PDF
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleConnectDriveForHd}
                    disabled={workspace?.isLoggingIn}
                  >
                    {workspace?.isLoggingIn ? <Loader2 size={13} className="yct-spin" /> : <LogIn size={13} />}
                    {workspace?.isLoggingIn ? 'Connecting…' : 'Load Original HD PDF'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Crisp Original PDF Vector Canvas (with automatic offline WebP fallback) */}
          <div ref={viewportRef} className={`yctn-img-viewport ${pageFullscreen ? 'pure-full' : ''}`}>
            {showingHdPdf ? (
              <div
                className={`yctn-img-sheet yctn-hd-sheet ${pageFullscreen ? 'pure-full' : ''}`}
                style={{ maxWidth: 'none', width: 'auto' }}
              >
                {hdStatus === 'loading' && (
                  <div className="yctn-hd-loading">
                    <Loader2 size={16} className="yct-spin" />
                    <span>Rendering original PDF page {currentPageNumber}…</span>
                  </div>
                )}
                <canvas
                  ref={hdCanvasRef}
                  className="yctn-hd-canvas"
                  aria-label={`YCT Capsule Notes — Original HD PDF Page ${currentPageNumber}`}
                />
              </div>
            ) : imgError ? (
              <div className="yctn-img-fallback">
                <p>Could not load preview image for PDF page {currentPageNumber}.</p>
                <div className="yctn-img-fallback-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setViewMode('text')}
                  >
                    View Searchable Text
                  </button>
                  <a
                    href={driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    <ExternalLink size={14} /> Open Original PDF
                  </a>
                </div>
              </div>
            ) : (
              <div
                className={`yctn-img-sheet ${pageFullscreen ? 'pure-full' : ''}`}
                style={zoom > 1 ? { width: `${zoom * 100}%`, maxWidth: 'none' } : undefined}
              >
                <img
                  key={pageImgUrl}
                  src={pageImgUrl}
                  alt={`YCT Capsule Notes — ${activeChapter?.title || ''} PDF Page ${currentPageNumber}`}
                  className={`yctn-page-img ${pageFullscreen && zoom === 1 ? 'contain-full' : ''}`}
                  onError={() => setImgError(true)}
                  loading="eager"
                />
              </div>
            )}

            {/* Prominent floating Close button shown in fullscreen */}
            {pageFullscreen && (
              <button
                type="button"
                className="yct-pdf-close-fab"
                onClick={() => { setPageFullscreen(false); setZoom(1); }}
                aria-label="Close fullscreen PDF"
                title="Close fullscreen (Esc)"
              >
                <X size={20} />
                <span>Close</span>
              </button>
            )}

            {/* Minimal floating control pill shown ONLY in fullscreen */}
            {pageFullscreen && (
              <div className="yctn-fs-pill" role="toolbar" aria-label="Fullscreen PDF controls">
                <button
                  type="button"
                  disabled={currentPageIdx <= 0}
                  onClick={() => setActivePageNum(chapterPages[currentPageIdx - 1].page)}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="yctn-fs-page">p.{currentPageNumber}</span>
                <button
                  type="button"
                  disabled={currentPageIdx >= chapterPages.length - 1}
                  onClick={() => setActivePageNum(chapterPages[currentPageIdx + 1].page)}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
                <span className="yctn-fs-sep" />
                <button
                  type="button"
                  disabled={zoom <= ZOOM_LEVELS[0]}
                  onClick={() => stepZoom(-1)}
                  aria-label="Zoom out"
                >
                  <ZoomOut size={15} />
                </button>
                <button
                  type="button"
                  className="yctn-fs-zoom"
                  onClick={() => setZoom(1)}
                  title="Reset zoom"
                >
                  {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
                </button>
                <button
                  type="button"
                  disabled={zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
                  onClick={() => stepZoom(1)}
                  aria-label="Zoom in"
                >
                  <ZoomIn size={15} />
                </button>
                <span className="yctn-fs-sep" />
                <button
                  type="button"
                  className="yctn-fs-exit"
                  onClick={() => { setPageFullscreen(false); setZoom(1); }}
                  aria-label="Exit fullscreen"
                  title="Exit fullscreen (Esc)"
                >
                  <Minimize2 size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Prev / Next Navigation Footer (hidden in fullscreen) */}
          {!pageFullscreen && (
            <div className="yctn-img-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentPageIdx <= 0}
                onClick={() => setActivePageNum(chapterPages[currentPageIdx - 1].page)}
              >
                <ChevronLeft size={15} /> Prev Page
              </button>
              <span className="yct-page-info">
                PDF Page <strong>{currentPageNumber}</strong> ({currentPageIdx + 1} of {chapterPages.length})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentPageIdx >= chapterPages.length - 1}
                onClick={() => setActivePageNum(chapterPages[currentPageIdx + 1].page)}
              >
                Next Page <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Searchable Structured Two-Column Text View */
        <div className="yctn-notes-wrap">
          <div className="yct-search-wrap">
            <Search size={15} className="yct-search-icon" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={`Search formulas, rules & concepts inside Unit ${unitData?.romanNumeral || ''} notes…`}
              className="yct-search-input"
            />
          </div>

          {searchMatches !== null ? (
            <div className="yct-qlist">
              <div className="yct-result-count">
                Found matches on {searchMatches.length} page(s)
              </div>
              {searchMatches.length === 0 ? (
                <div className="empty-mini">No matching lines found in this unit's notes.</div>
              ) : (
                searchMatches.map(hit => (
                  <article key={hit.page} className="yct-qcard">
                    <div className="yct-qcard-top">
                      <div className="yct-qcard-badges">
                        <span className="yct-qnum">PDF p.{hit.page}</span>
                        <span className="yct-meta-tag">{hit.chapterTitle}</span>
                      </div>
                      <div className="yctn-hit-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const idx = unitData.chapters.findIndex(c => c.title === hit.chapterTitle);
                            if (idx >= 0) setActiveChapterIdx(idx);
                            setActivePageNum(hit.page);
                            setSearchQuery('');
                            setViewMode('page');
                          }}
                        >
                          <FileImage size={13} /> Exact PDF Page
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const idx = unitData.chapters.findIndex(c => c.title === hit.chapterTitle);
                            if (idx >= 0) setActiveChapterIdx(idx);
                            setActivePageNum(hit.page);
                            setSearchQuery('');
                          }}
                        >
                          Text View
                        </button>
                      </div>
                    </div>
                    <div className="yctn-col-box">
                      {hit.lines.map((ln, i) => renderFormattedLine(ln, i))}
                    </div>
                  </article>
                ))
              )}
            </div>
          ) : currentPageObj ? (
            <article className="yctn-page-card">
              <div className="yctn-page-head">
                <div>
                  <span className="yct-topic-code">
                    {activeChapter?.title} · PDF Page {currentPageObj.page}
                  </span>
                </div>
                <div className="yctn-page-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setViewMode('page')}
                  >
                    <FileImage size={14} /> View Exact PDF Page
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${progress.readPages[currentPageObj.page] ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => toggleRead(currentPageObj.page)}
                  >
                    <CheckCircle2 size={14} />
                    {progress.readPages[currentPageObj.page] ? 'Read' : 'Mark Read'}
                  </button>
                  <button
                    type="button"
                    className={`yct-bm-btn ${progress.bookmarks[currentPageObj.page] ? 'active' : ''}`}
                    onClick={() => toggleBookmark(currentPageObj.page)}
                    title="Bookmark page"
                  >
                    <Bookmark size={15} fill={progress.bookmarks[currentPageObj.page] ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>

              <div className="yctn-two-col">
                <div className="yctn-col-box">
                  {(currentPageObj.left || []).map((ln, i) => renderFormattedLine(ln, i))}
                </div>
                <div className="yctn-col-box">
                  {(currentPageObj.right || []).map((ln, i) => renderFormattedLine(ln, i))}
                </div>
              </div>

              <div className="yct-pagination">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPageIdx <= 0}
                  onClick={() => setActivePageNum(chapterPages[currentPageIdx - 1].page)}
                >
                  <ChevronLeft size={15} /> Prev Page
                </button>
                <span className="yct-page-info">
                  PDF p.{currentPageObj.page} ({currentPageIdx + 1} / {chapterPages.length})
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPageIdx >= chapterPages.length - 1}
                  onClick={() => setActivePageNum(chapterPages[currentPageIdx + 1].page)}
                >
                  Next Page <ChevronRight size={15} />
                </button>
              </div>
            </article>
          ) : null}
        </div>
      )}
    </section>
  );
}
