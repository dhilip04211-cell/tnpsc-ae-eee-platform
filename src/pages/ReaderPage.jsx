import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Maximize,
  Minimize,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  RotateCcw,
  StickyNote,
  ExternalLink,
  Download,
  Loader2,
  AlertCircle,
  Trash2,
  Plus,
  X,
  HardDriveDownload,
  ScrollText,
  File
} from 'lucide-react';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { GoogleConnectScreen } from '../components/GoogleSignInButton';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  downloadDriveFileContent,
  getCachedDriveFile,
  putCachedDriveFile
} from '../utils/googleDrive';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_OFFLINE_CACHE_BYTES = 25 * 1024 * 1024; // 25 MB

/**
 * Lazy-rendered individual PDF page for silky continuous scrolling.
 * Renders only when near the viewport and maintains exact aspect ratio height
 * so scroll position and page jump stay rock-solid.
 */
function LazyPdfPage({
  pdfDoc,
  pageNumber,
  totalPages,
  containerWidth,
  fitWidthMode,
  zoomScale,
  baseAspectRatio,
  scrollRootRef,
  registerPageEl,
  showPageHeader
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);
  const [renderedHeight, setRenderedHeight] = useState(0);
  const [pageRatio, setPageRatio] = useState(baseAspectRatio || 1.414);
  const [rendering, setRendering] = useState(false);

  // Register DOM node for scroll spy & page jumping
  useEffect(() => {
    const el = wrapRef.current;
    registerPageEl(pageNumber, el);
    return () => registerPageEl(pageNumber, null);
  }, [pageNumber, registerPageEl]);

  // Lazy-mount canvas rendering when within 900px of viewport
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldRender(true);
          } else {
            // Keep adjacent pages warm; release far-away canvases on very long PDFs
            const rect = entry.boundingClientRect;
            if (Math.abs(rect.top) > 4500 && totalPages > 12) {
              setShouldRender(false);
            }
          }
        }
      },
      {
        root: scrollRootRef.current || null,
        rootMargin: '900px 0px 900px 0px',
        threshold: 0
      }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollRootRef, totalPages]);

  // Render crisp high-DPI canvas when visible and dimensions change
  useEffect(() => {
    if (!shouldRender || !pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    async function draw() {
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore cancel error
        }
      }
      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const ratio = baseViewport.height / baseViewport.width;
        setPageRatio(ratio);

        const targetWidth = Math.max(260, containerWidth);
        const computedScale = fitWidthMode
          ? Math.min(4.0, Math.max(0.55, targetWidth / baseViewport.width))
          : zoomScale;

        const viewport = page.getViewport({ scale: computedScale });
        const rawDpr = Math.min(window.devicePixelRatio || 1, 3.5);
        const maxDprForMemory = Math.sqrt(24_000_000 / Math.max(1, viewport.width * viewport.height));
        const dpr = Math.max(1, Math.min(rawDpr, maxDprForMemory));
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const ctx = canvas.getContext('2d');
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        setRenderedHeight(Math.floor(viewport.height));

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          // Ignore transient cancel races
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    draw();
    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [shouldRender, pdfDoc, pageNumber, containerWidth, fitWidthMode, zoomScale]);

  const estimatedWidth = fitWidthMode
    ? Math.max(260, containerWidth)
    : Math.max(260, Math.min(2000, Math.round(612 * zoomScale)));
  const placeholderHeight = renderedHeight || Math.round(estimatedWidth * pageRatio);

  return (
    <div
      ref={wrapRef}
      data-page-number={pageNumber}
      className="pdf-scroll-page"
    >
      {showPageHeader && (
        <div className="pdf-page-label">
          <span>Page {pageNumber} of {totalPages}</span>
          {rendering && <Loader2 size={12} className="spin-icon" />}
        </div>
      )}
      {shouldRender ? (
        <canvas
          ref={canvasRef}
          className="pdf-page-canvas"
          style={{ minHeight: renderedHeight ? undefined : `${placeholderHeight}px` }}
        />
      ) : (
        <div
          className="pdf-page-placeholder"
          style={{ width: `${estimatedWidth}px`, height: `${placeholderHeight}px` }}
        >
          <span>Page {pageNumber}</span>
        </div>
      )}
    </div>
  );
}

export default function ReaderPage() {
  const { fileId: rawFileId } = useParams();
  const [searchParams] = useSearchParams();
  const fileId = decodeURIComponent(rawFileId || '');
  const queryPage = Number(searchParams.get('page') || 0);

  const {
    accessToken,
    isAuthenticated,
    isCheckingAuth,
    isLoggingIn,
    authNotice,
    store,
    signIn,
    recordReadProgress,
    saveNote,
    deleteNote,
    toggleDriveBookmark,
    toggleDriveRevision,
    handleApiError
  } = useGoogleWorkspace();

  const file = useMemo(() => {
    const fromCatalog = (store.catalog?.files || []).find((f) => f.id === fileId);
    if (fromCatalog) return fromCatalog;
    const fromProg = store.readingProgress?.[fileId];
    if (fromProg) {
      return {
        id: fileId,
        name: fromProg.fileName || 'Study Document',
        subject: fromProg.subject || 'General',
        category: fromProg.category || 'notes',
        mimeType: 'application/pdf',
        webViewLink: `https://drive.google.com/file/d/${fileId}/view`
      };
    }
    return {
      id: fileId,
      name: 'Study Document',
      subject: 'General',
      category: 'notes',
      mimeType: 'application/pdf',
      webViewLink: `https://drive.google.com/file/d/${fileId}/view`
    };
  }, [fileId, store.catalog, store.readingProgress]);

  const savedProgress = store.readingProgress?.[fileId] || null;
  const isBookmarked = useMemo(
    () => (store.driveBookmarks || []).some((b) => b.itemId === fileId),
    [store.driveBookmarks, fileId]
  );
  const inRevision = useMemo(
    () => (store.driveRevision || []).includes(fileId),
    [store.driveRevision, fileId]
  );
  const fileNotes = useMemo(
    () => (store.notes || []).filter((n) => n.targetId === fileId),
    [store.notes, fileId]
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [docKind, setDocKind] = useState(''); // 'pdf' | 'text' | 'csv' | 'binary'
  const [textContent, setTextContent] = useState('');
  const [blobUrl, setBlobUrl] = useState('');
  const [isCachedOffline, setIsCachedOffline] = useState(false);
  const [viewMode, setViewMode] = useState('builtin'); // 'builtin' | 'drive_preview'
  const [scrollMode, setScrollMode] = useState('continuous'); // 'continuous' | 'single'

  // Full screen & immersive chrome state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);

  // PDF viewer state
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [baseAspectRatio, setBaseAspectRatio] = useState(1.414);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoomScale, setZoomScale] = useState(1.15);
  const [fitWidthMode, setFitWidthMode] = useState(true);
  const [containerWidth, setContainerWidth] = useState(780);
  const [renderingSingle, setRenderingSingle] = useState(false);

  // Notes panel state
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [pinPage, setPinPage] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const shellRef = useRef(null);
  const singleCanvasRef = useRef(null);
  const viewerWrapRef = useRef(null);
  const singleRenderTaskRef = useRef(null);
  const pdfDocRef = useRef(null);
  const pageElsRef = useRef(new Map());
  const startTimeRef = useRef(Date.now());
  const fileRef = useRef(file);
  const progressTimerRef = useRef(null);
  const didInitialScrollRef = useRef(false);
  const numPagesRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);

  useEffect(() => {
    fileRef.current = file;
  }, [file]);

  useEffect(() => {
    numPagesRef.current = numPages;
  }, [numPages]);

  const registerPageEl = useCallback((pageNum, el) => {
    if (el) pageElsRef.current.set(pageNum, el);
    else pageElsRef.current.delete(pageNum);
  }, []);

  // Debounced progress saving during continuous scrolling
  const saveProgressDebounced = useCallback(
    (pageNum, total) => {
      if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
      progressTimerRef.current = setTimeout(() => {
        recordReadProgress(fileRef.current, { lastPage: pageNum, totalPages: total });
      }, 650);
    },
    [recordReadProgress]
  );

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
    };
  }, []);

  // Measure viewport width accurately for responsive PDF fit-width rendering
  const measureWidth = useCallback(() => {
    const el = viewerWrapRef.current;
    if (!el) return;
    const pad = window.innerWidth <= 600 ? 12 : isFullscreen ? 24 : 32;
    const nextW = Math.max(260, Math.min(isFullscreen ? 1200 : 1020, el.clientWidth - pad));
    setContainerWidth((prev) => (Math.abs(prev - nextW) > 6 ? nextW : prev));
  }, [isFullscreen]);

  useEffect(() => {
    measureWidth();
    const el = viewerWrapRef.current;
    let ro;
    if (typeof ResizeObserver !== 'undefined' && el) {
      ro = new ResizeObserver(() => measureWidth());
      ro.observe(el);
    }
    window.addEventListener('resize', measureWidth);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measureWidth);
    };
  }, [measureWidth, notesOpen, loading]);

  // Toggle Full Screen (CSS full-viewport overlay + native Fullscreen API with safe fallback)
  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    if (next) {
      setIsFullscreen(true);
      setChromeHidden(false);
      try {
        if (shellRef.current?.requestFullscreen && !document.fullscreenElement) {
          await shellRef.current.requestFullscreen();
        }
      } catch {
        // Fallback CSS fullscreen overlay stays active seamlessly
      }
    } else {
      setIsFullscreen(false);
      setChromeHidden(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
    }
  }, [isFullscreen]);

  // Sync state if user exits native fullscreen via Esc / Android back gesture
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => (prev ? false : prev));
        setChromeHidden(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Prevent background body scroll while fullscreen overlay is active
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  // Clean up PDF document on unmount / change
  useEffect(() => {
    return () => {
      if (singleRenderTaskRef.current) {
        try {
          singleRenderTaskRef.current.cancel();
        } catch {
          // Ignore
        }
      }
      if (pdfDocRef.current) {
        try {
          pdfDocRef.current.destroy();
        } catch {
          // Ignore
        }
        pdfDocRef.current = null;
      }
    };
  }, [fileId]);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  // Load file from IndexedDB cache first, otherwise download from Google Drive
  useEffect(() => {
    let cancelled = false;
    didInitialScrollRef.current = false;

    async function loadContent() {
      setLoading(true);
      setLoadError('');
      setPdfDoc(null);
      setTextContent('');
      setDocKind('');
      setNumPages(0);
      pageElsRef.current.clear();

      // 1. Check offline IndexedDB cache first
      const cached = await getCachedDriveFile(fileId);
      if (cancelled) return;

      let loaded = null;
      if (cached) {
        setIsCachedOffline(true);
        loaded = cached;
      } else if (accessToken) {
        setIsCachedOffline(false);
        try {
          const downloaded = await downloadDriveFileContent(accessToken, fileRef.current);
          if (cancelled) return;
          loaded = downloaded;
          // Auto-cache files <= 25 MB for instant offline / Android reading
          if (downloaded.kind === 'pdf' && downloaded.blob && downloaded.blob.size <= MAX_OFFLINE_CACHE_BYTES) {
            const buf = await downloaded.blob.arrayBuffer();
            await putCachedDriveFile(fileId, {
              kind: 'pdf',
              mimeType: downloaded.mimeType,
              buffer: buf,
              name: fileRef.current.name
            });
            loaded = { kind: 'pdf', mimeType: downloaded.mimeType, buffer: buf };
            setIsCachedOffline(true);
          } else if (downloaded.kind === 'text' || downloaded.kind === 'csv') {
            await putCachedDriveFile(fileId, {
              kind: downloaded.kind,
              mimeType: downloaded.mimeType,
              text: downloaded.text,
              name: fileRef.current.name
            });
            setIsCachedOffline(true);
          }
        } catch (err) {
          if (cancelled) return;
          const isAuthErr = handleApiError(err, 'scan');
          if (!isAuthErr) {
            setLoadError(
              err?.status === 403
                ? 'Permission denied while reading this file from Drive. Verify your account has view access.'
                : err?.message || 'Could not load this file from Google Drive.'
            );
          }
          setLoading(false);
          return;
        }
      } else {
        setLoading(false);
        return;
      }

      if (loaded.kind === 'pdf') {
        try {
          const rawBuf = loaded.buffer
            ? loaded.buffer.slice(0)
            : await loaded.blob.arrayBuffer();
          const url = URL.createObjectURL(new Blob([rawBuf], { type: 'application/pdf' }));
          if (cancelled) {
            URL.revokeObjectURL(url);
            return;
          }
          setBlobUrl(url);

          const { getPdfDocumentOptions } = await import('../utils/pdfjsConfig');
          const task = pdfjsLib.getDocument(getPdfDocumentOptions({ data: new Uint8Array(rawBuf) }));
          const doc = await task.promise;
          if (cancelled) {
            doc.destroy();
            return;
          }

          // Inspect page 1 aspect ratio for accurate scroll placeholders
          try {
            const p1 = await doc.getPage(1);
            const vp = p1.getViewport({ scale: 1 });
            if (vp.width > 0 && vp.height > 0) {
              setBaseAspectRatio(vp.height / vp.width);
            }
          } catch {
            // Keep default A4 aspect ratio
          }

          pdfDocRef.current = doc;
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          setDocKind('pdf');

          const preferredPage = Number.isFinite(queryPage) && queryPage >= 1
            ? queryPage
            : Number(store.readingProgress?.[fileId]?.lastPage || 1);
          const resumePage = Math.min(doc.numPages, Math.max(1, preferredPage));
          setCurrentPage(resumePage);
          setPageInput(String(resumePage));
          recordReadProgress(fileRef.current, {
            lastPage: resumePage,
            totalPages: doc.numPages
          });
        } catch {
          if (!cancelled) {
            setDocKind('pdf');
            setViewMode('drive_preview');
            setLoadError('Built-in PDF canvas failed to parse this file. Switched to Google Drive Preview.');
          }
        }
      } else if (loaded.kind === 'text' || loaded.kind === 'csv') {
        setDocKind(loaded.kind);
        setTextContent(loaded.text || '');
        recordReadProgress(fileRef.current, {
          lastPage: 1,
          totalPages: 1,
          percent: store.readingProgress?.[fileId]?.status === 'completed' ? 100 : 50
        });
      } else {
        if (loaded.blob) {
          const url = URL.createObjectURL(loaded.blob);
          setBlobUrl(url);
        }
        setDocKind('binary');
        setViewMode('drive_preview');
      }

      setLoading(false);
    }

    loadContent();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId, accessToken]);

  // Auto-scroll to saved resume page once continuous pages mount
  useEffect(() => {
    if (
      loading ||
      !pdfDoc ||
      scrollMode !== 'continuous' ||
      viewMode !== 'builtin' ||
      didInitialScrollRef.current
    ) {
      return;
    }
    didInitialScrollRef.current = true;
    if (currentPage > 1) {
      const timer = setTimeout(() => {
        const el = pageElsRef.current.get(currentPage);
        if (el && viewerWrapRef.current) {
          isProgrammaticScrollRef.current = true;
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 250);
        }
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [loading, pdfDoc, scrollMode, viewMode, currentPage]);

  // Track active page while smoothly scrolling in continuous mode
  useEffect(() => {
    if (scrollMode !== 'continuous' || viewMode !== 'builtin' || !pdfDoc) return;
    const root = viewerWrapRef.current;
    if (!root) return;

    let rafId = 0;
    const updateActivePage = () => {
      if (isProgrammaticScrollRef.current) return;
      const rootRect = root.getBoundingClientRect();
      const targetY = rootRect.top + rootRect.height * 0.32;
      let bestPage = currentPage;
      let bestDist = Infinity;

      for (const [pNum, el] of pageElsRef.current.entries()) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < rootRect.top || rect.top > rootRect.bottom) continue;
        const dist =
          targetY >= rect.top && targetY <= rect.bottom
            ? 0
            : Math.min(Math.abs(rect.top - targetY), Math.abs(rect.bottom - targetY));
        if (dist < bestDist) {
          bestDist = dist;
          bestPage = pNum;
        }
      }

      if (bestPage !== currentPage) {
        setCurrentPage(bestPage);
        setPageInput(String(bestPage));
        saveProgressDebounced(bestPage, numPagesRef.current);
      }
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActivePage);
    };

    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      root.removeEventListener('scroll', onScroll);
    };
  }, [scrollMode, viewMode, pdfDoc, currentPage, saveProgressDebounced]);

  // Track reading duration every 30s and on unmount
  useEffect(() => {
    startTimeRef.current = Date.now();
    const flushTime = () => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      if (elapsed >= 5) {
        startTimeRef.current = Date.now();
        recordReadProgress(fileRef.current, { addSeconds: elapsed });
      }
    };
    const timer = setInterval(flushTime, 30000);
    return () => {
      clearInterval(timer);
      flushTime();
    };
  }, [fileId, recordReadProgress]);

  // Render active page when in Single Page mode
  const renderSinglePage = useCallback(
    async (pageNum) => {
      if (!pdfDoc || !singleCanvasRef.current || viewMode !== 'builtin' || scrollMode !== 'single') {
        return;
      }
      if (singleRenderTaskRef.current) {
        try {
          singleRenderTaskRef.current.cancel();
        } catch {
          // Ignore cancel error
        }
      }

      setRenderingSingle(true);
      try {
        const page = await pdfDoc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const computedScale = fitWidthMode
          ? Math.min(4.0, Math.max(0.55, containerWidth / baseViewport.width))
          : zoomScale;

        const viewport = page.getViewport({ scale: computedScale });
        const rawDpr = Math.min(window.devicePixelRatio || 1, 3.5);
        const maxDprForMemory = Math.sqrt(24_000_000 / Math.max(1, viewport.width * viewport.height));
        const dpr = Math.max(1, Math.min(rawDpr, maxDprForMemory));
        const canvas = singleCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        singleRenderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          // Ignore harmless cancellation races
        }
      } finally {
        setRenderingSingle(false);
      }
    },
    [pdfDoc, fitWidthMode, zoomScale, viewMode, scrollMode, containerWidth]
  );

  useEffect(() => {
    renderSinglePage(currentPage);
  }, [currentPage, renderSinglePage]);

  const goToPage = useCallback(
    (targetPage, instant = false) => {
      if (!numPages) return;
      const clamped = Math.min(numPages, Math.max(1, targetPage));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      recordReadProgress(fileRef.current, { lastPage: clamped, totalPages: numPages });

      if (scrollMode === 'continuous' && viewMode === 'builtin') {
        const el = pageElsRef.current.get(clamped);
        if (el) {
          isProgrammaticScrollRef.current = true;
          el.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' });
          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 550);
        }
      } else {
        viewerWrapRef.current?.scrollTo({ top: 0, behavior: instant ? 'auto' : 'smooth' });
      }
    },
    [numPages, scrollMode, viewMode, recordReadProgress]
  );

  // Keyboard shortcuts for comfortable desktop reading
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        toggleFullscreen();
      } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
      } else if (docKind === 'pdf' && viewMode === 'builtin' && scrollMode === 'single') {
        if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          goToPage(currentPage + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          goToPage(currentPage - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, toggleFullscreen, docKind, viewMode, scrollMode, currentPage, goToPage]);

  const handleToggleComplete = () => {
    const isDone = savedProgress?.status === 'completed';
    recordReadProgress(file, {
      status: isDone ? 'reading' : 'completed',
      percent: isDone ? (numPages ? Math.round((currentPage / numPages) * 100) : 50) : 100,
      lastPage: currentPage,
      totalPages: numPages || 1
    });
  };

  const handleSaveInlineNote = (e) => {
    e.preventDefault();
    if (!noteContent.trim() && !noteTitle.trim()) return;
    saveNote({
      targetType: 'file',
      targetId: fileId,
      subject: file.subject || 'General',
      page: docKind === 'pdf' && pinPage ? currentPage : null,
      title: noteTitle.trim() || `${file.name}${docKind === 'pdf' && pinPage ? ` (p.${currentPage})` : ''}`,
      content: noteContent.trim()
    });
    setNoteTitle('');
    setNoteContent('');
  };

  const handleSurfaceClick = (e) => {
    if (!isFullscreen) return;
    if (e.target.closest('button, a, input, form, textarea, iframe')) return;
    setChromeHidden((prev) => !prev);
  };

  const isCompleted = savedProgress?.status === 'completed';
  const progressPct =
    docKind === 'pdf' && numPages > 0
      ? Math.round((currentPage / numPages) * 100)
      : savedProgress?.percent || 0;

  const pageNumbers = useMemo(() => {
    if (!numPages) return [];
    return Array.from({ length: numPages }, (_, i) => i + 1);
  }, [numPages]);

  // Gate strictly if not cached offline and not authenticated
  if (!isCachedOffline && !loading && (isCheckingAuth || !isAuthenticated)) {
    return (
      <GoogleConnectScreen
        title="Sign in to Read Drive Study Material"
        subtitle="Sign in with Google to open this file inside the built-in reader and automatically save your reading progress and notes to Google Sheets."
        checking={isCheckingAuth}
        loading={isLoggingIn}
        notice={authNotice}
        onSignIn={signIn}
      />
    );
  }

  return (
    <div
      ref={shellRef}
      className={`reader-shell ${isFullscreen ? 'is-fullscreen' : ''} ${chromeHidden ? 'chrome-hidden' : ''}`}
    >
      {/* Compact Sticky Reader Toolbar */}
      <header className="reader-toolbar">
        <div className="reader-toolbar-left">
          {isFullscreen ? (
            <button
              type="button"
              className="icon-btn reader-back-btn"
              onClick={toggleFullscreen}
              aria-label="Exit full screen"
              title="Exit Full Screen (Esc)"
            >
              <Minimize size={19} />
            </button>
          ) : (
            <Link to="/library" className="icon-btn reader-back-btn" aria-label="Back to Drive Library">
              <ArrowLeft size={19} />
            </Link>
          )}
          <div className="reader-file-heading">
            <h1 title={file.name}>{file.name}</h1>
            <div className="reader-file-sub">
              <span>{file.subject}</span>
              {isCachedOffline && (
                <span className="offline-cached-pill">
                  <HardDriveDownload size={11} /> Offline Ready
                </span>
              )}
              {progressPct > 0 && <span>· {progressPct}%</span>}
            </div>
          </div>
        </div>

        <div className="reader-toolbar-actions">
          <button
            type="button"
            className={`btn btn-sm ${isFullscreen ? 'btn-primary' : 'btn-secondary'} reader-fs-btn`}
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Full Screen (F / Esc)' : 'Full Screen Reading (F)'}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
            <span className="hide-xs">{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>

          <button
            type="button"
            className={`icon-btn ${isCompleted ? 'active-done' : ''}`}
            onClick={handleToggleComplete}
            title={isCompleted ? 'Completed — click to mark unread' : 'Mark as completed'}
            aria-label={isCompleted ? 'Mark unread' : 'Mark completed'}
          >
            {isCompleted ? <CheckCircle2 size={18} /> : <Circle size={18} />}
          </button>
          <button
            type="button"
            className={`icon-btn hide-xs ${isBookmarked ? 'active-bookmark' : ''}`}
            onClick={() => toggleDriveBookmark(file)}
            title={isBookmarked ? 'Bookmarked' : 'Bookmark'}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
          >
            {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </button>
          <button
            type="button"
            className={`icon-btn hide-xs ${inRevision ? 'active-rev' : ''}`}
            onClick={() => toggleDriveRevision(file)}
            title={inRevision ? 'In Revision Queue' : 'Add to Revision'}
            aria-label={inRevision ? 'Remove from revision' : 'Add to revision'}
          >
            <RotateCcw size={17} />
          </button>
          <button
            type="button"
            className={`btn btn-sm ${notesOpen ? 'btn-primary' : 'btn-secondary'} reader-notes-btn`}
            onClick={() => setNotesOpen((v) => !v)}
          >
            <StickyNote size={15} />
            <span className="hide-xs">Notes</span>
            {fileNotes.length > 0 && <span className="notes-count-dot">{fileNotes.length}</span>}
          </button>
        </div>
      </header>

      {/* Progress Strip */}
      <div className="reader-progress-strip">
        <div className={`reader-progress-fill ${isCompleted ? 'done' : ''}`} style={{ width: `${progressPct}%` }} />
      </div>

      {/* Main Split Workspace */}
      <div className={`reader-workspace ${notesOpen ? 'notes-open' : ''}`}>
        <div className="reader-main-pane">
          {/* Sub-controls for PDF / Drive Preview */}
          {!loading && docKind === 'pdf' && (
            <div className="pdf-controls-bar">
              <div className="pdf-page-controls">
                <button
                  type="button"
                  className="icon-btn"
                  disabled={currentPage <= 1 || viewMode !== 'builtin'}
                  onClick={() => goToPage(currentPage - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={18} />
                </button>
                <form
                  className="pdf-page-jump"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const p = Number(pageInput);
                    if (Number.isFinite(p)) goToPage(p);
                  }}
                >
                  <input
                    type="number"
                    min={1}
                    max={numPages || 1}
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    disabled={viewMode !== 'builtin'}
                    aria-label="Current page number"
                  />
                  <span>/ {numPages || '—'}</span>
                </form>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={!numPages || currentPage >= numPages || viewMode !== 'builtin'}
                  onClick={() => goToPage(currentPage + 1)}
                  aria-label="Next page"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="pdf-zoom-controls">
                {viewMode === 'builtin' && (
                  <>
                    <button
                      type="button"
                      className={`btn btn-sm ${scrollMode === 'continuous' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => {
                        const nextMode = scrollMode === 'continuous' ? 'single' : 'continuous';
                        setScrollMode(nextMode);
                        if (nextMode === 'continuous') {
                          setTimeout(() => goToPage(currentPage, true), 100);
                        }
                      }}
                      title={scrollMode === 'continuous' ? 'Switch to Single Page view' : 'Switch to Continuous Scroll view'}
                    >
                      {scrollMode === 'continuous' ? <ScrollText size={14} /> : <File size={14} />}
                      <span className="hide-xs">
                        {scrollMode === 'continuous' ? 'Scroll' : 'Single'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setFitWidthMode(false);
                        setZoomScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))));
                      }}
                      aria-label="Zoom out"
                    >
                      <ZoomOut size={17} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${fitWidthMode ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setFitWidthMode(true)}
                    >
                      <Maximize2 size={13} /> Fit
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setFitWidthMode(false);
                        setZoomScale((s) => Math.min(4.0, Number((s + 0.25).toFixed(2))));
                      }}
                      aria-label="Zoom in"
                    >
                      <ZoomIn size={17} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="btn btn-sm btn-secondary hide-xs"
                  onClick={() => setViewMode((m) => (m === 'builtin' ? 'drive_preview' : 'builtin'))}
                >
                  {viewMode === 'builtin' ? 'Drive Preview' : 'Built-In'}
                </button>

                {blobUrl && (
                  <a
                    href={blobUrl}
                    download={file.name}
                    className="icon-btn hide-xs"
                    title="Download PDF"
                    aria-label="Download file"
                  >
                    <Download size={17} />
                  </a>
                )}
                <a
                  href={file.webViewLink || `https://drive.google.com/file/d/${fileId}/view`}
                  target="_blank"
                  rel="noreferrer"
                  className="icon-btn"
                  title="Open in Google Drive"
                  aria-label="Open in Google Drive"
                >
                  <ExternalLink size={17} />
                </a>
              </div>
            </div>
          )}

          {/* Content Surface */}
          <div
            className="reader-viewport"
            ref={viewerWrapRef}
            onClick={handleSurfaceClick}
          >
            {loading ? (
              <div className="reader-state-box">
                <Loader2 size={28} className="spin-icon text-primary" />
                <p>Loading study document from Google Drive...</p>
              </div>
            ) : loadError && viewMode !== 'drive_preview' ? (
              <div className="reader-state-box">
                <AlertCircle size={28} className="text-danger" />
                <p>{loadError}</p>
                <div className="reader-state-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setViewMode('drive_preview')}
                  >
                    Try Drive Preview
                  </button>
                  <a
                    href={file.webViewLink || `https://drive.google.com/file/d/${fileId}/view`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Open in Drive <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            ) : viewMode === 'drive_preview' ? (
              <iframe
                title={file.name}
                src={`https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`}
                className="drive-preview-iframe"
                allow="autoplay"
              />
            ) : docKind === 'pdf' && scrollMode === 'continuous' ? (
              <div className="pdf-continuous-stack">
                {pageNumbers.map((pNum) => (
                  <LazyPdfPage
                    key={`${fileId}-${pNum}`}
                    pdfDoc={pdfDoc}
                    pageNumber={pNum}
                    totalPages={numPages}
                    containerWidth={containerWidth}
                    fitWidthMode={fitWidthMode}
                    zoomScale={zoomScale}
                    baseAspectRatio={baseAspectRatio}
                    scrollRootRef={viewerWrapRef}
                    registerPageEl={registerPageEl}
                    showPageHeader={!isFullscreen || !chromeHidden}
                  />
                ))}
              </div>
            ) : docKind === 'pdf' ? (
              <div className="pdf-canvas-stage">
                {renderingSingle && (
                  <div className="pdf-rendering-pill">
                    <Loader2 size={13} className="spin-icon" /> Rendering page {currentPage}...
                  </div>
                )}
                <canvas ref={singleCanvasRef} className="pdf-page-canvas" />
                <div className="single-page-nav-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={currentPage <= 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    <ChevronLeft size={15} /> Previous
                  </button>
                  <span className="muted-text small">Page {currentPage} / {numPages}</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={currentPage >= numPages}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            ) : docKind === 'text' || docKind === 'csv' ? (
              <div className="text-reader-surface">
                <pre className="text-reader-pre">{textContent || '(Empty document)'}</pre>
              </div>
            ) : (
              <div className="reader-state-box">
                <p>This file type opens best in Google Drive Preview or direct download.</p>
                <a
                  href={file.webViewLink || `https://drive.google.com/file/d/${fileId}/view`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  Open in Google Drive <ExternalLink size={14} />
                </a>
              </div>
            )}
          </div>

          {/* Floating quick pill inside Full Screen mode */}
          {isFullscreen && docKind === 'pdf' && !loading && (
            <div className="fs-floating-pill">
              <button
                type="button"
                className="fs-pill-btn"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className="fs-pill-page"
                onClick={() => setChromeHidden((prev) => !prev)}
                title="Tap to show or hide reader toolbar"
              >
                {currentPage} / {numPages}
              </button>
              <button
                type="button"
                className="fs-pill-btn"
                disabled={currentPage >= numPages}
                onClick={() => goToPage(currentPage + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
              <span className="fs-pill-divider" />
              <button
                type="button"
                className="fs-pill-btn"
                onClick={toggleFullscreen}
                aria-label="Exit full screen"
                title="Exit Full Screen"
              >
                <Minimize size={16} />
              </button>
            </div>
          )}

          {isFullscreen && docKind !== 'pdf' && (
            <button
              type="button"
              className="fs-exit-fab"
              onClick={toggleFullscreen}
              aria-label="Exit full screen"
            >
              <Minimize size={16} />
              <span>Exit Full Screen</span>
            </button>
          )}
        </div>

        {/* Notes Side Drawer / Mobile Bottom Sheet */}
        {notesOpen && (
          <>
            <div className="reader-notes-backdrop" onClick={() => setNotesOpen(false)} aria-hidden="true" />
            <aside className="reader-notes-drawer" aria-label="File Notes">
              <div className="reader-notes-header">
                <div>
                  <h3>Study Notes</h3>
                  <span className="muted-text small">Saved locally &amp; synced to Google Sheets</span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setNotesOpen(false)}
                  aria-label="Close notes"
                >
                  <X size={18} />
                </button>
              </div>

              <form className="reader-note-form" onSubmit={handleSaveInlineNote}>
                <input
                  type="text"
                  className="text-input"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Optional title..."
                />
                <textarea
                  className="note-textarea"
                  rows={3}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write a note, formula, or doubt for this page..."
                  required
                />
                <div className="reader-note-form-foot">
                  {docKind === 'pdf' && (
                    <label className="pin-page-check">
                      <input
                        type="checkbox"
                        checked={pinPage}
                        onChange={(e) => setPinPage(e.target.checked)}
                      />
                      <span>Pin to Page {currentPage}</span>
                    </label>
                  )}
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} /> Save
                  </button>
                </div>
              </form>

              <div className="reader-notes-list">
                {fileNotes.length === 0 ? (
                  <p className="muted-text small">No notes pinned to this file yet.</p>
                ) : (
                  fileNotes.map((note) => (
                    <div key={note.id} className="reader-note-item">
                      <div className="reader-note-item-top">
                        <strong>{note.title}</strong>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => setDeleteTarget(note)}
                          aria-label="Delete note"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {note.page != null && docKind === 'pdf' && (
                        <button
                          type="button"
                          className="note-page-jump"
                          onClick={() => goToPage(note.page)}
                        >
                          Jump to Page {note.page}
                        </button>
                      )}
                      <p>{note.content}</p>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Study Note?"
        description={`Remove "${deleteTarget?.title || 'this note'}"? This deletion will also sync to your linked Google Sheet.`}
        confirmLabel="Delete Note"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) deleteNote(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
