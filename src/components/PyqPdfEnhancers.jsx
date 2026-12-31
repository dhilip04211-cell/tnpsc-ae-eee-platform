import React, { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileImage,
  Loader2,
  LogIn,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { getApiBase, isApiAvailable } from '../utils/runtimeEnv';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { configurePdfJs, getPdfDocumentOptions } from '../utils/pdfjsConfig';
import {
  getPyqDrivePreviewUrl,
  getPyqDriveViewUrl,
  resolvePyqPaper
} from '../data/pyqDrivePapers';

configurePdfJs(pdfjsLib);

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const ZOOM_LEVELS = [1, 1.25, 1.5, 2];

// Track papers whose server endpoint failed in this session so cards jump straight to Drive/browser mode
const serverUnavailablePapers = new Set();
const drivePdfDocCache = new Map(); // `${driveFileId}:${token}` -> Promise<PDFDocumentProxy>
const browserImgCache = new Map(); // `${driveFileId}:${page}:${y0}:${y1}` -> blobUrl
let crops600Promise = null;

function load600Crops() {
  if (!crops600Promise) {
    crops600Promise = fetch('/data/pyq-600-crops.json')
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return crops600Promise;
}

export function buildPyqCropUrl(paperSlug, page, y0, y1, qNum) {
  const p = Number(page || 0);
  if (!paperSlug || !p) return '';
  const hasBand = Number.isFinite(Number(y0)) && Number.isFinite(Number(y1)) && Number(y1) > Number(y0);
  const qs = new URLSearchParams({ paper: paperSlug, page: String(p) });
  if (qNum) qs.set('q', String(qNum));
  if (hasBand) {
    qs.set('y0', String(Number(y0).toFixed(3)));
    qs.set('y1', String(Number(y1).toFixed(3)));
  }
  return `${getApiBase()}/pyq/crop?${qs.toString()}`;
}

export function buildPyqPageUrl(paperSlug, page) {
  const p = Number(page || 1);
  if (!paperSlug) return '';
  return `${getApiBase()}/pyq/page?paper=${encodeURIComponent(paperSlug)}&page=${p}`;
}

async function getBrowserDrivePdfDoc(driveFileId, accessToken) {
  const key = `${driveFileId}:${accessToken}`;
  if (drivePdfDocCache.has(key)) return drivePdfDocCache.get(key);
  const promise = (async () => {
    const res = await fetch(
      `${DRIVE_API}/files/${encodeURIComponent(driveFileId)}?alt=media&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (res.status === 401 || res.status === 403) {
      const err = new Error('Google Drive session expired. Tap "Connect Google Drive" to continue.');
      err.code = 'NEED_DRIVE_AUTH';
      throw err;
    }
    if (!res.ok) throw new Error(`Google Drive returned HTTP ${res.status}.`);
    const data = new Uint8Array(await res.arrayBuffer());
    return pdfjsLib.getDocument(getPdfDocumentOptions({ data, verbosity: 0 })).promise;
  })();
  drivePdfDocCache.set(key, promise);
  promise.catch(() => drivePdfDocCache.delete(key));
  return promise;
}

function isCanvasMostlyBlank(canvas) {
  try {
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return true;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, w, h).data;
    const stepX = Math.max(1, Math.floor(w / 60));
    const stepY = Math.max(1, Math.floor(h / 80));
    for (let y = 0; y < h; y += stepY) {
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x += stepX) {
        const i = rowOff + x * 4;
        if (data[i] < 248 || data[i + 1] < 248 || data[i + 2] < 248) {
          return false;
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function renderBrowserPyqBand({ driveFileId, page, y0, y1, accessToken }) {
  const hasBand = Number.isFinite(Number(y0)) && Number.isFinite(Number(y1)) && Number(y1) > Number(y0);
  const cacheKey = `${driveFileId}:${page}:${hasBand ? `${Number(y0).toFixed(3)}-${Number(y1).toFixed(3)}` : 'full'}`;
  if (browserImgCache.has(cacheKey)) return browserImgCache.get(cacheKey);

  const doc = await getBrowserDrivePdfDoc(driveFileId, accessToken);
  const pageNum = Math.max(1, Math.min(doc.numPages, Math.floor(Number(page || 1))));
  const pdfPage = await doc.getPage(pageNum);
  const baseVp = pdfPage.getViewport({ scale: 1 });
  const maxSafeScale = Math.sqrt(20_000_000 / Math.max(1, baseVp.width * baseVp.height));
  const vp = pdfPage.getViewport({ scale: Math.min(2.6, maxSafeScale) });

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = Math.ceil(vp.width);
  fullCanvas.height = Math.ceil(vp.height);
  const ctx = fullCanvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, fullCanvas.width, fullCanvas.height);
  await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;

  if (isCanvasMostlyBlank(fullCanvas)) {
    const ops = await pdfPage.getOperatorList().catch(() => null);
    if (ops && Array.isArray(ops.fnArray) && ops.fnArray.length > 0) {
      throw new Error('Could not decode scanned PDF page in browser. Tap Retry or open Drive Preview.');
    }
  }

  let outCanvas = fullCanvas;
  if (hasBand) {
    const sy0 = Math.max(0, Math.floor(fullCanvas.height * Math.max(0, Number(y0))));
    const sy1 = Math.min(fullCanvas.height, Math.ceil(fullCanvas.height * Math.min(1, Number(y1))));
    const sh = Math.max(40, sy1 - sy0);
    outCanvas = document.createElement('canvas');
    outCanvas.width = fullCanvas.width;
    outCanvas.height = sh;
    outCanvas.getContext('2d', { alpha: false }).drawImage(
      fullCanvas,
      0,
      sy0,
      fullCanvas.width,
      sh,
      0,
      0,
      fullCanvas.width,
      sh
    );
  }

  const blobUrl = await new Promise((resolve) => {
    outCanvas.toBlob(
      (blob) => resolve(blob ? URL.createObjectURL(blob) : outCanvas.toDataURL('image/png')),
      'image/png'
    );
  });
  browserImgCache.set(cacheKey, blobUrl);
  return blobUrl;
}

/**
 * Exact YCT-model inline PDF crop block for TNPSC official PYQs.
 * Shows the original scanned question WITH its official printed ✓ tick mark answer visible.
 */
export function PyqPdfCropBlock({
  source,
  autoOpen = false,
  label = 'Original PDF Question & Answer Crop',
  variant = 'question',
  onOpenFullPage
}) {
  const workspace = useGoogleWorkspace();
  const paper = resolvePyqPaper(source);
  const pageNum = Math.max(1, Number(source?.pdf_page || source?.pdfPage || 1));
  const y0 = source?.y0;
  const y1 = source?.y1;
  const qNum = source?.question_number ?? source?.questionNumber ?? '';
  const apiReady = isApiAvailable();
  const hasExplicitBand =
    Number.isFinite(Number(y0)) && Number.isFinite(Number(y1)) && Number(y1) > Number(y0);

  const initialMode = apiReady && !serverUnavailablePapers.has(paper.slug) ? 'server' : 'browser';
  const [open, setOpen] = useState(Boolean(autoOpen));
  const [cropMode, setCropMode] = useState(initialMode);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsDriveAuth, setNeedsDriveAuth] = useState(false);
  const [clientUrl, setClientUrl] = useState('');
  const [clientLoading, setClientLoading] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const accessToken = workspace?.accessToken || null;
  const serverUrl = buildPyqCropUrl(
    paper.slug,
    pageNum,
    hasExplicitBand ? y0 : undefined,
    hasExplicitBand ? y1 : undefined,
    qNum
  );
  const driveViewUrl = getPyqDriveViewUrl(paper.driveFileId);

  useEffect(() => {
    setOpen(Boolean(autoOpen));
    setCropMode(apiReady && !serverUnavailablePapers.has(paper.slug) ? 'server' : 'browser');
    setLoaded(false);
    setFailed(false);
    setErrorMsg('');
    setNeedsDriveAuth(false);
    setClientUrl('');
    setClientLoading(false);
    setRetryTick(0);
  }, [paper.slug, pageNum, qNum, y0, y1, autoOpen, apiReady]);

  // Browser-side Drive fallback (used on static hosts or if server proxy fails)
  useEffect(() => {
    if (!open || cropMode !== 'browser') return undefined;
    let active = true;
    if (!accessToken) {
      setClientLoading(false);
      setNeedsDriveAuth(true);
      setFailed(true);
      setErrorMsg('Connect Google Drive to view & crop this original page in your browser.');
      return undefined;
    }
    setClientLoading(true);
    setFailed(false);
    setLoaded(false);
    setNeedsDriveAuth(false);
    setErrorMsg('');

    (async () => {
      let bandY0 = hasExplicitBand ? y0 : undefined;
      let bandY1 = hasExplicitBand ? y1 : undefined;
      if (!hasExplicitBand && qNum && paper.year) {
        const crops = await load600Crops();
        const found = crops?.[`${paper.year}:${Number(qNum)}:${pageNum}`];
        if (Array.isArray(found) && found.length === 2) {
          bandY0 = found[0];
          bandY1 = found[1];
        }
      }
      return renderBrowserPyqBand({
        driveFileId: paper.driveFileId,
        page: pageNum,
        y0: bandY0,
        y1: bandY1,
        accessToken
      });
    })()
      .then((url) => {
        if (!active) return;
        setClientUrl(url);
        setClientLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setClientLoading(false);
        setFailed(true);
        setNeedsDriveAuth(err?.code === 'NEED_DRIVE_AUTH');
        setErrorMsg(err?.message || `Could not load ${paper.shortLabel} p.${pageNum}.`);
      });

    return () => {
      active = false;
    };
  }, [open, cropMode, accessToken, paper.driveFileId, paper.shortLabel, paper.year, pageNum, qNum, hasExplicitBand, y0, y1, retryTick]);

  const imgSrc =
    cropMode === 'server'
      ? retryTick > 0
        ? `${serverUrl}&r=${retryTick}`
        : serverUrl
      : clientUrl;

  const handleConnectDrive = async () => {
    setErrorMsg('');
    const action = workspace?.user ? workspace?.refreshDriveAuth : workspace?.signIn;
    if (!action) {
      setErrorMsg('Google Drive login is unavailable right now.');
      return;
    }
    const ok = await action();
    if (ok) {
      drivePdfDocCache.clear();
      setCropMode('browser');
      setNeedsDriveAuth(false);
      setFailed(false);
      setClientUrl('');
      setRetryTick((t) => t + 1);
    }
  };

  const handleRetry = () => {
    setFailed(false);
    setLoaded(false);
    setErrorMsg('');
    if (apiReady) {
      serverUnavailablePapers.delete(paper.slug);
      setCropMode('server');
    } else {
      drivePdfDocCache.clear();
    }
    setRetryTick((t) => t + 1);
  };

  const openModalPayload = {
    paperSlug: paper.slug,
    title: paper.title,
    shortLabel: paper.shortLabel,
    page: pageNum,
    totalPages: paper.defaultPages || 64,
    questionNumber: qNum,
    driveFileId: paper.driveFileId,
    viewUrl: driveViewUrl,
    previewUrl: getPyqDrivePreviewUrl(paper.driveFileId)
  };

  return (
    <div className={`yct-crop-box ${variant === 'answer' ? 'is-answer' : 'is-question'}`}>
      <div className="yct-crop-head">
        <button
          type="button"
          className="yct-crop-toggle"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <EyeOff size={13} /> : <Eye size={13} />}
          <span>{open ? `Hide ${label}` : `Show ${label}`}</span>
        </button>
        <div className="yct-crop-head-actions">
          {open && cropMode === 'browser' && !accessToken && (
            <button
              type="button"
              className="yct-crop-drive-link"
              onClick={handleConnectDrive}
              disabled={workspace?.isLoggingIn}
            >
              <LogIn size={12} /> {workspace?.isLoggingIn ? 'Connecting…' : 'Connect Drive'}
            </button>
          )}
          {onOpenFullPage && (
            <button
              type="button"
              className="yct-crop-page-link"
              onClick={() => onOpenFullPage(openModalPayload)}
            >
              <FileImage size={12} /> Full Page {pageNum}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="yct-crop-stage">
          {((cropMode === 'server' && !loaded && !failed) ||
            (cropMode === 'browser' && clientLoading && !failed)) && (
            <div className="yct-crop-loading">
              <Loader2 size={15} className="yct-spin" /> Loading original {paper.shortLabel} p.{pageNum}
              {hasExplicitBand && qNum ? ` Q.${qNum}` : ''}…
            </div>
          )}

          {failed ? (
            <div className="yct-crop-error">
              <span>{errorMsg || `Could not load crop for ${paper.shortLabel} p.${pageNum}.`}</span>
              {(needsDriveAuth || !accessToken) && (
                <button
                  type="button"
                  className="yct-drive-login-btn"
                  onClick={handleConnectDrive}
                  disabled={workspace?.isLoggingIn}
                >
                  {workspace?.isLoggingIn ? <Loader2 size={12} className="yct-spin" /> : <LogIn size={12} />}
                  {workspace?.isLoggingIn
                    ? 'Connecting Drive…'
                    : workspace?.user
                    ? 'Connect Google Drive'
                    : 'Login with Google Drive'}
                </button>
              )}
              <button type="button" onClick={handleRetry}>
                <RefreshCw size={12} /> Retry
              </button>
              {onOpenFullPage && (
                <button type="button" onClick={() => onOpenFullPage(openModalPayload)}>
                  Preview Page {pageNum}
                </button>
              )}
              <a href={driveViewUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={12} /> Open in Drive
              </a>
            </div>
          ) : imgSrc ? (
            <button
              type="button"
              className={`yct-crop-img-btn ${loaded ? 'ready' : 'loading'}`}
              onClick={() => onOpenFullPage && onOpenFullPage(openModalPayload)}
              title={`Click to open full ${paper.shortLabel} Page ${pageNum}`}
            >
              <img
                src={imgSrc}
                alt={`Original ${paper.shortLabel} p.${pageNum}${qNum ? ` Q.${qNum}` : ''} with official answer`}
                className="yct-crop-img"
                onLoad={() => setLoaded(true)}
                onError={() => {
                  if (cropMode === 'server') {
                    serverUnavailablePapers.add(paper.slug);
                    setLoaded(false);
                    setFailed(false);
                    setErrorMsg('');
                    setCropMode('browser');
                    setRetryTick((t) => t + 1);
                  } else {
                    setFailed(true);
                    setNeedsDriveAuth(!accessToken);
                    setErrorMsg(
                      accessToken
                        ? `Could not display crop for ${paper.shortLabel} p.${pageNum}.`
                        : 'Connect Google Drive to view original scanned pages.'
                    );
                  }
                }}
              />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

/**
 * Exact YCT-model full-page PDF viewer modal for official TNPSC PYQ booklets.
 * Supports direct page jump, zoom, pure fullscreen, keyboard nav, Drive embed & Drive login fallback.
 */
export function PyqPdfPageModal({ modal, onClose }) {
  const workspace = useGoogleWorkspace();
  const apiReady = isApiAvailable();
  const accessToken = workspace?.accessToken || null;
  const paperSlug = modal?.paperSlug || 'sub-400-2024';
  const totalPages = Math.max(1, Number(modal?.totalPages || 64));

  const [pageNum, setPageNum] = useState(Number(modal?.page || 1));
  const [pageInput, setPageInput] = useState(String(modal?.page || 1));
  const [pageMode, setPageMode] = useState(
    apiReady && !serverUnavailablePapers.has(paperSlug) ? 'server' : 'browser'
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [useIframeFallback, setUseIframeFallback] = useState(false);
  const [browserErr, setBrowserErr] = useState('');
  const [clientPageUrl, setClientPageUrl] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (!modal) return;
    const p = Math.max(1, Math.min(totalPages, Number(modal.page || 1)));
    const startMode = apiReady && !serverUnavailablePapers.has(paperSlug) ? 'server' : 'browser';
    setPageNum(p);
    setPageInput(String(p));
    setPageMode(startMode);
    setZoom(1);
    setFullscreen(false);
    setImgLoaded(false);
    setClientPageUrl('');
    setBrowserErr('');
    setUseIframeFallback(false);
    setImgFailed(startMode === 'browser' && !accessToken);
  }, [modal, totalPages, apiReady, accessToken, paperSlug]);

  useEffect(() => {
    setImgLoaded(false);
    setClientPageUrl('');
    setBrowserErr('');
    setUseIframeFallback(false);
    setImgFailed(pageMode === 'browser' && !accessToken);
    setPageInput(String(pageNum));
  }, [pageNum, paperSlug, pageMode, accessToken, retryTick]);

  useEffect(() => {
    if (!modal || pageMode !== 'browser' || useIframeFallback) return undefined;
    if (!accessToken) {
      setImgFailed(true);
      setBrowserErr('Connect Google Drive to render this exact page directly in your browser.');
      return undefined;
    }
    let active = true;
    setImgFailed(false);
    setImgLoaded(false);
    setBrowserErr('');
    renderBrowserPyqBand({
      driveFileId: modal.driveFileId,
      page: pageNum,
      accessToken
    })
      .then((blobUrl) => {
        if (!active) return;
        setClientPageUrl(blobUrl);
      })
      .catch((err) => {
        if (!active) return;
        setImgFailed(true);
        setBrowserErr(err?.message || `Could not render ${modal.shortLabel} page ${pageNum}.`);
      });
    return () => {
      active = false;
    };
  }, [modal, pageMode, useIframeFallback, accessToken, pageNum, retryTick]);

  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (fullscreen) setFullscreen(false);
        else onClose();
      } else if (e.key === 'ArrowRight' && pageNum < totalPages) {
        setPageNum((p) => p + 1);
      } else if (e.key === 'ArrowLeft' && pageNum > 1) {
        setPageNum((p) => p - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, fullscreen, pageNum, totalPages, onClose]);

  if (!modal) return null;

  const pageUrl = pageMode === 'server' ? buildPyqPageUrl(paperSlug, pageNum) : clientPageUrl;

  const handleModalConnectDrive = async () => {
    const action = workspace?.user ? workspace?.refreshDriveAuth : workspace?.signIn;
    if (!action) return;
    const ok = await action();
    if (ok) {
      drivePdfDocCache.clear();
      setPageMode('browser');
      setUseIframeFallback(false);
      setImgFailed(false);
      setBrowserErr('');
      setRetryTick((t) => t + 1);
    }
  };

  const stepZoom = (delta) => {
    setZoom((prev) => {
      const idx = ZOOM_LEVELS.indexOf(prev);
      return ZOOM_LEVELS[Math.max(0, Math.min(ZOOM_LEVELS.length - 1, (idx === -1 ? 0 : idx) + delta))];
    });
  };

  const handleJump = (e) => {
    e.preventDefault();
    const target = Math.floor(Number(pageInput));
    if (Number.isFinite(target) && target >= 1 && target <= totalPages) {
      setPageNum(target);
    }
  };

  return (
    <div
      className={`yct-pdf-backdrop ${fullscreen ? 'pure-full' : ''}`}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`yct-pdf-modal ${fullscreen ? 'fullscreen' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {!fullscreen && (
          <div className="yct-pdf-modal-bar">
            <div className="yct-pdf-modal-top">
              <div className="yct-pdf-modal-title">
                <strong>{modal.title}</strong>
                <span>
                  Exact Page <strong>{pageNum}</strong> / {totalPages}
                  {modal.questionNumber && pageNum === Number(modal.page)
                    ? ` · Q.${modal.questionNumber}`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                className="yct-pdf-modal-close"
                onClick={onClose}
                aria-label="Close PDF viewer"
                title="Close (Esc)"
              >
                <X size={20} />
                <span className="yct-pdf-close-label">Close</span>
              </button>
            </div>
            <div className="yct-pdf-modal-actions">
              <form className="yct-pdf-jump" onSubmit={handleJump}>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  aria-label="Jump to page number"
                />
                <button type="submit">Go</button>
              </form>
              <div className="yctn-zoom-group">
                <button
                  type="button"
                  className="yctn-icon-btn"
                  disabled={zoom <= 1}
                  onClick={() => stepZoom(-1)}
                  title="Zoom out"
                >
                  <ZoomOut size={14} />
                </button>
                <button type="button" className="yctn-zoom-readout" onClick={() => setZoom(1)}>
                  {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
                </button>
                <button
                  type="button"
                  className="yctn-icon-btn"
                  disabled={zoom >= 2}
                  onClick={() => stepZoom(1)}
                  title="Zoom in"
                >
                  <ZoomIn size={14} />
                </button>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setFullscreen(true)}
                title="Show only PDF page in fullscreen"
              >
                <Maximize2 size={14} /> Fullscreen
              </button>
              <a
                href={modal.viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={14} /> Drive
              </a>
            </div>
          </div>
        )}

        {fullscreen && (
          <button
            type="button"
            className="yct-pdf-close-fab"
            onClick={onClose}
            aria-label="Close full page PDF"
            title="Close PDF (Esc)"
          >
            <X size={20} />
            <span>Close</span>
          </button>
        )}

        <div className={`yctn-img-viewport ${fullscreen ? 'pure-full' : ''}`}>
          {!imgLoaded && !imgFailed && (
            <div className="yct-page-loading-pill">
              <Loader2 size={16} className="yct-spin" /> Loading exact {modal.shortLabel} page {pageNum}…
            </div>
          )}

          {useIframeFallback ? (
            <iframe
              src={modal.previewUrl}
              title={`${modal.title} — Page ${pageNum}`}
              className="yct-pdf-modal-iframe"
              allow="autoplay; fullscreen"
            />
          ) : imgFailed ? (
            <div className="yct-pdf-auth-card">
              <FileImage size={34} />
              <h3>Open Exact {modal.shortLabel} Page {pageNum}</h3>
              <p>
                {browserErr ||
                  'Connect your Google Drive account to render this exact page directly inside your browser.'}
              </p>
              <div className="yct-pdf-auth-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleModalConnectDrive}
                  disabled={workspace?.isLoggingIn}
                >
                  {workspace?.isLoggingIn ? <Loader2 size={15} className="yct-spin" /> : <LogIn size={15} />}
                  {workspace?.isLoggingIn
                    ? 'Connecting Drive…'
                    : workspace?.user
                    ? 'Connect Google Drive'
                    : 'Login with Google Drive'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setImgFailed(false);
                    setImgLoaded(false);
                    setBrowserErr('');
                    if (apiReady) {
                      serverUnavailablePapers.delete(paperSlug);
                      setPageMode('server');
                    } else {
                      drivePdfDocCache.clear();
                    }
                    setRetryTick((t) => t + 1);
                  }}
                >
                  <RefreshCw size={14} /> Retry
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setUseIframeFallback(true)}
                >
                  Drive Embed Preview
                </button>
                <a
                  href={modal.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <ExternalLink size={14} /> Open in Drive
                </a>
              </div>
            </div>
          ) : pageUrl ? (
            <div
              className={`yctn-img-sheet ${fullscreen ? 'pure-full' : ''}`}
              style={zoom > 1 ? { width: `${zoom * 100}%`, maxWidth: 'none' } : undefined}
            >
              <img
                key={pageUrl}
                src={pageUrl}
                alt={`${modal.title} — Exact PDF Page ${pageNum}`}
                className={`yctn-page-img ${fullscreen && zoom === 1 ? 'contain-full' : ''}`}
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  if (pageMode === 'server') {
                    serverUnavailablePapers.add(paperSlug);
                    setImgLoaded(false);
                    setPageMode('browser');
                  } else {
                    setImgFailed(true);
                  }
                }}
              />
            </div>
          ) : null}

          {fullscreen && (
            <div className="yctn-fs-pill" role="toolbar" aria-label="Fullscreen PDF controls">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="yctn-fs-page">
                {modal.shortLabel} · p.{pageNum}
              </span>
              <button
                type="button"
                disabled={pageNum >= totalPages}
                onClick={() => setPageNum((p) => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
              <span className="yctn-fs-sep" />
              <button
                type="button"
                disabled={zoom <= 1}
                onClick={() => stepZoom(-1)}
                aria-label="Zoom out"
              >
                <ZoomOut size={15} />
              </button>
              <button type="button" className="yctn-fs-zoom" onClick={() => setZoom(1)}>
                {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
              </button>
              <button
                type="button"
                disabled={zoom >= 2}
                onClick={() => stepZoom(1)}
                aria-label="Zoom in"
              >
                <ZoomIn size={15} />
              </button>
              <span className="yctn-fs-sep" />
              <button
                type="button"
                onClick={() => {
                  setFullscreen(false);
                  setZoom(1);
                }}
                aria-label="Exit fullscreen"
                title="Exit fullscreen"
              >
                <Minimize2 size={15} />
              </button>
              <button
                type="button"
                className="yctn-fs-exit"
                onClick={onClose}
                aria-label="Close PDF viewer"
                title="Close PDF"
              >
                <X size={15} />
              </button>
            </div>
          )}
        </div>

        {!fullscreen && (
          <div className="yctn-img-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pageNum <= 1}
              onClick={() => setPageNum((p) => p - 1)}
            >
              <ChevronLeft size={15} /> Prev Page
            </button>
            <span className="yct-page-info">
              {modal.shortLabel} · Exact Page <strong>{pageNum}</strong> of {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pageNum >= totalPages}
              onClick={() => setPageNum((p) => p + 1)}
            >
              Next Page <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
