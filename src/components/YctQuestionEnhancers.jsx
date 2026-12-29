import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileImage,
  GraduationCap,
  Lightbulb,
  Loader2,
  LogIn,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
  Zap,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { getApiBase, isApiAvailable } from '../utils/runtimeEnv';
import { useGoogleWorkspace } from '../context/GoogleWorkspaceContext';
import { clearClientPdfCache, renderClientYctCrop, renderClientYctPage } from '../utils/clientYctPdf';

// Remember volumes whose server-side crop/page endpoint failed in this session so subsequent cards jump straight to browser Drive crop
const serverCropUnavailableVols = new Set();

export const SOURCE_PDF_FALLBACK = {
  'Vol-I': {
    title: 'YCT Electrical Engineering Vol-I',
    driveFileId: '1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO',
    viewUrl: 'https://drive.google.com/file/d/1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO/view',
    previewUrl: 'https://drive.google.com/file/d/1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO/preview',
    totalPages: 1296
  },
  'Vol-II': {
    title: 'YCT Electrical Engineering Vol-II',
    driveFileId: '1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY',
    viewUrl: 'https://drive.google.com/file/d/1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY/view',
    previewUrl: 'https://drive.google.com/file/d/1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY/preview',
    totalPages: 1328
  }
};

export function resolveSourcePdf(volume, sourcePdfs) {
  const key = String(volume || '').includes('II') ? 'Vol-II' : 'Vol-I';
  const base = (sourcePdfs && sourcePdfs[key]) || SOURCE_PDF_FALLBACK[key];
  return { ...base, volumeKey: key, totalPages: base.totalPages || SOURCE_PDF_FALLBACK[key].totalPages };
}

export function buildYctCropUrl(q, part = 'question') {
  const vol = String(q?.volume || '').includes('II') ? 'Vol-II' : 'Vol-I';
  const page = Number(q?.page || 0);
  const yct = Number(q?.yctNumber || 0);
  if (!page || !yct) return '';
  return `${getApiBase()}/yct/crop?vol=${encodeURIComponent(vol)}&page=${page}&yct=${yct}&part=${encodeURIComponent(part)}`;
}

export function buildYctPageUrl(volume, page) {
  const vol = String(volume || '').includes('II') ? 'Vol-II' : 'Vol-I';
  return `${getApiBase()}/yct/page?vol=${encodeURIComponent(vol)}&page=${Number(page || 1)}`;
}

export function classifyQuestionStructure(q) {
  const text = String(q?.question || '');
  const exp = String(q?.explanation || '');
  const optVals = Object.values(q?.options || {}).map(v => String(v || ''));
  const combined = `${text} ${optVals.join(' ')} ${exp}`;

  const isAssertion =
    /assertion\s*\(?a\)?\s*:/i.test(text) && /reason\s*\(?r\)?\s*:/i.test(text);

  const isMatch =
    /match\s+(list|the\s+following|column)/i.test(text) ||
    (/list[\s\-]*i\b/i.test(text) && /list[\s\-]*ii\b/i.test(text));

  const stmtMarkers = text.match(/(?:^|\s)(?:\([ivx]+\)|statement\s*(?:i|ii|iii|1|2|3)|\b[1-4]\.\s)/gi) || [];
  const isMultiStatement =
    !isAssertion &&
    !isMatch &&
    (stmtMarkers.length >= 2 ||
      /(consider the following|which of the following statements|statements?\s+(?:are|is)\s+(?:true|false|correct))/i.test(text));

  const isDiagram =
    /(shown in (?:the )?(?:fig|diagram|circuit|graph|curve|waveform)|given (?:circuit|figure|network|diagram|block diagram)|following (?:circuit|figure|diagram|waveform|block diagram|characteristic)|in the fig(?:ure)?\b|above (?:circuit|figure|diagram)|below (?:circuit|figure|diagram)|circuit shown|network shown|waveform shown)/i.test(text);

  // Detect complex math / vector / calculus / matrix / broken fraction extractions that read much better from original PDF crop
  const hasMathSymbols = /[∂∇∫∮∑∏√⎡⎤⎣⎦⎢⎥≤≥≠≈∞⇒⇔→←↔]|\uFFFD|[\uE000-\uF8FF]/.test(combined);
  const hasGarbledFraction =
    /(\b[A-Za-z]\s+){3,}[A-Za-z]\b/.test(text) ||
    /\bcosLL|\bsinLL|\b3V\s+I\b/i.test(text) ||
    optVals.some(v => v.trim().length === 0 || /[∂∇∫∑√\uFFFD]|[\uE000-\uF8FF]/.test(v));
  const hasComplexText = hasMathSymbols || hasGarbledFraction;

  const isDerivation =
    /(calculate|find the|determine|value of|ratio of|efficiency|current supplied|voltage across|impedance|power factor|speed of|torque|emf|slip|equivalent resistance|thevenin|norton)/i.test(text) ||
    /=/.test(exp);

  const isShortExp = exp.trim().length > 0 && exp.trim().length < 180;
  const shouldAutoCropQ = isDiagram || isMatch || hasComplexText;
  const shouldAutoCropA = isDiagram || isMatch || hasComplexText || (isDerivation && exp.includes('/'));
  const isTricky = isDiagram || isMultiStatement || isMatch || isAssertion || hasComplexText;

  return {
    isAssertion,
    isMatch,
    isMultiStatement,
    isDiagram,
    hasComplexText,
    isDerivation,
    isShortExp,
    shouldAutoCropQ,
    shouldAutoCropA,
    isTricky
  };
}

function splitAssertionReason(text) {
  const m = text.match(/^(.*?)assertion\s*\(?a\)?\s*:\s*(.*?)\s*reason\s*\(?r\)?\s*:\s*(.*)$/is);
  if (!m) return null;
  return {
    type: 'assertion',
    lead: m[1].trim(),
    assertion: m[2].trim(),
    reason: m[3].trim()
  };
}

function splitStatements(text) {
  if (/statement\s*(?:i|ii|iii|iv|1|2|3|4)\s*[:.\-]/i.test(text)) {
    const parts = text.split(/(?=\bstatement\s*(?:i|ii|iii|iv|1|2|3|4)\s*[:.\-])/i);
    if (parts.length >= 3) {
      const lead = parts[0].trim();
      const rawItems = parts.slice(1);
      const last = rawItems[rawItems.length - 1];
      let tail = '';
      const tailMatch = last.match(/^(.*?)\s+((?:which|select|choose|both|only|the above|correct|codes?)\b.*?\??)$/i);
      if (tailMatch && tailMatch[1].length > 8) {
        rawItems[rawItems.length - 1] = tailMatch[1].trim();
        tail = tailMatch[2].trim();
      }
      const items = rawItems
        .map(s => {
          const im = s.match(/^(statement\s*(?:i|ii|iii|iv|1|2|3|4)\s*[:.\-]?)\s*(.*)$/i);
          return im ? { marker: im[1].trim(), text: im[2].trim() } : { marker: '•', text: s.trim() };
        })
        .filter(x => x.text);
      if (items.length >= 2) return { type: 'statements', lead, items, tail };
    }
  }

  const romanParts = text.split(/(?=\(\s*(?:i|ii|iii|iv|v)\s*\))/i);
  if (romanParts.length >= 3) {
    const lead = romanParts[0].trim();
    const rawItems = romanParts.slice(1);
    const last = rawItems[rawItems.length - 1];
    let tail = '';
    const tailMatch = last.match(/^(.*?)\s+((?:which of the above|select the correct|choose the correct|the correct|code[s]?\s*:).*?\??)$/i);
    if (tailMatch && tailMatch[1].length > 6) {
      rawItems[rawItems.length - 1] = tailMatch[1].trim();
      tail = tailMatch[2].trim();
    }
    const items = rawItems
      .map(s => {
        const im = s.match(/^(\(\s*(?:i|ii|iii|iv|v)\s*\))\s*(.*)$/i);
        return im ? { marker: im[1].replace(/\s+/g, ''), text: im[2].trim() } : { marker: '•', text: s.trim() };
      })
      .filter(x => x.text);
    if (items.length >= 2) return { type: 'statements', lead, items, tail };
  }

  const numParts = text.split(/(?:^|\s+)(?=[1-5]\.\s+[A-Za-z(α-ωΑ-Ω])/);
  if (numParts.length >= 3) {
    const lead = numParts[0].trim();
    const rawItems = numParts.slice(1);
    const last = rawItems[rawItems.length - 1];
    let tail = '';
    const tailMatch = last.match(/^(.*?)\s+((?:which of the (?:above|following)|select the correct|choose the correct|the correct (?:statements?|answer|option|codes?)|codes?\s*:).*?\??)$/i);
    if (tailMatch && tailMatch[1].length > 5) {
      rawItems[rawItems.length - 1] = tailMatch[1].trim();
      tail = tailMatch[2].trim();
    }
    const items = rawItems
      .map(s => {
        const im = s.match(/^([1-5]\.)\s*(.*)$/);
        return im ? { marker: im[1], text: im[2].trim() } : { marker: '•', text: s.trim() };
      })
      .filter(x => x.text);
    if (items.length >= 2) return { type: 'statements', lead, items, tail };
  }

  return null;
}

function splitMatchQuestion(text) {
  let tail = '';
  let body = text.trim();
  const codesMatch = body.match(/^(.*?)\s+(codes?\s*:?\s*(?:A\s+B\s+C(?:\s+D)?)?.*?)$/i);
  if (codesMatch && codesMatch[1].length > 20) {
    body = codesMatch[1].trim();
    tail = codesMatch[2].trim();
  }

  const parts = body.split(/(?=\b[A-F]\.\s+[A-Za-z0-9ΔΩφμπαβ∇(])/);
  if (parts.length >= 3) {
    const lead = parts[0].replace(/list[\s\-]*i\s+list[\s\-]*ii/i, 'List-I  ⇄  List-II').trim();
    const items = parts.slice(1).map(s => {
      const m = s.match(/^([A-F]\.)\s*(.*)$/);
      return m ? { marker: m[1], text: m[2].trim() } : { marker: '•', text: s.trim() };
    });
    return { type: 'match', lead, items, tail };
  }

  return null;
}

export function StructuredQuestionStem({ question, meta }) {
  const text = String(question || '').trim();
  const info = meta || classifyQuestionStructure({ question: text, explanation: '' });

  let parsed = null;
  if (info.isAssertion) parsed = splitAssertionReason(text);
  else if (info.isMatch) parsed = splitMatchQuestion(text);
  else if (info.isMultiStatement) parsed = splitStatements(text);

  if (!parsed) {
    return <p className="yct-qstem">{text}</p>;
  }

  if (parsed.type === 'assertion') {
    return (
      <div className="yct-struct-stem">
        {parsed.lead && <p className="yct-struct-lead">{parsed.lead}</p>}
        <div className="yct-struct-row assertion">
          <span className="yct-struct-marker">Assertion (A)</span>
          <span className="yct-struct-text">{parsed.assertion}</span>
        </div>
        <div className="yct-struct-row reason">
          <span className="yct-struct-marker">Reason (R)</span>
          <span className="yct-struct-text">{parsed.reason}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="yct-struct-stem">
      {parsed.lead && <p className="yct-struct-lead">{parsed.lead}</p>}
      <div className={`yct-struct-list ${parsed.type === 'match' ? 'match' : ''}`}>
        {parsed.items.map((item, idx) => (
          <div key={idx} className="yct-struct-row">
            <span className="yct-struct-marker">{item.marker}</span>
            <span className="yct-struct-text">{item.text}</span>
          </div>
        ))}
      </div>
      {parsed.tail && <p className="yct-struct-tail">{parsed.tail}</p>}
    </div>
  );
}

export function QuestionTypeTags({ meta }) {
  if (!meta) return null;
  const tags = [];
  if (meta.isDiagram) tags.push({ key: 'diag', label: 'Diagram / Circuit', cls: 'diag' });
  if (meta.hasComplexText && !meta.isMatch) tags.push({ key: 'math', label: 'Complex Formula', cls: 'match' });
  if (meta.isAssertion) tags.push({ key: 'assert', label: 'Assertion–Reason', cls: 'assert' });
  if (meta.isMatch) tags.push({ key: 'match', label: 'Match List', cls: 'match' });
  if (meta.isMultiStatement) tags.push({ key: 'stmt', label: 'Multi-Statement', cls: 'stmt' });
  if (meta.isShortExp && meta.isDerivation) tags.push({ key: 'deriv', label: 'Short YCT · Derive', cls: 'deriv' });

  if (!tags.length) return null;
  return (
    <>
      {tags.map(t => (
        <span key={t.key} className={`yct-type-tag ${t.cls}`}>
          {t.label}
        </span>
      ))}
    </>
  );
}

/**
 * Exact cropped PDF image for a YCT question or answer block.
 * Auto-shown for diagram, match, and complex-equation items; click-to-toggle for others.
 */
export function YctPdfCropBlock({ q, part = 'question', autoOpen = false, onOpenFullPage }) {
  const workspace = useGoogleWorkspace();
  const drivePdf = resolveSourcePdf(q.volume);
  const apiReady = isApiAvailable();
  const initialMode = apiReady && !serverCropUnavailableVols.has(drivePdf.volumeKey) ? 'server' : 'browser';

  const [open, setOpen] = useState(Boolean(autoOpen));
  const [cropMode, setCropMode] = useState(initialMode); // 'server' | 'browser'
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsDriveAuth, setNeedsDriveAuth] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [clientCropUrl, setClientCropUrl] = useState('');
  const [clientLoading, setClientLoading] = useState(false);

  const baseCropUrl = buildYctCropUrl(q, part);
  const accessToken = workspace?.accessToken || null;

  useEffect(() => {
    const nextMode = apiReady && !serverCropUnavailableVols.has(drivePdf.volumeKey) ? 'server' : 'browser';
    setOpen(Boolean(autoOpen));
    setCropMode(nextMode);
    setLoaded(false);
    setFailed(false);
    setErrorMsg('');
    setNeedsDriveAuth(false);
    setClientCropUrl('');
    setClientLoading(false);
    setRetryTick(0);
  }, [q.id, part, autoOpen, apiReady, drivePdf.volumeKey]);

  // Browser-side live cropping from Google Drive (used on static hosts OR whenever server crop is unavailable)
  useEffect(() => {
    if (!open || cropMode !== 'browser' || !baseCropUrl) return undefined;
    let active = true;

    if (!accessToken) {
      setClientLoading(false);
      setNeedsDriveAuth(true);
      setFailed(true);
      setErrorMsg(
        workspace?.user
          ? 'Google Drive access is needed (~1 hr session). Tap "Connect Google Drive" to crop in your browser.'
          : 'Sign in with Google Drive to crop this exact question right in your browser.'
      );
      return undefined;
    }

    setClientLoading(true);
    setFailed(false);
    setLoaded(false);
    setNeedsDriveAuth(false);
    setErrorMsg('');

    renderClientYctCrop({
      vol: q.volume,
      page: q.page,
      yctNumber: q.yctNumber,
      part,
      accessToken
    })
      .then((blobUrl) => {
        if (!active) return;
        setClientCropUrl(blobUrl);
        setClientLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setClientLoading(false);
        setFailed(true);
        if (err?.code === 'NEED_DRIVE_AUTH') {
          setNeedsDriveAuth(true);
          setErrorMsg(err.message || 'Drive access expired. Tap "Connect Google Drive" to load live crops.');
        } else {
          setNeedsDriveAuth(false);
          setErrorMsg(err?.message || `Could not crop p.${q.page} Q${q.yctNumber}.`);
        }
      });

    return () => {
      active = false;
    };
  }, [open, cropMode, baseCropUrl, accessToken, q.volume, q.page, q.yctNumber, part, retryTick, workspace?.user]);

  if (!baseCropUrl) return null;
  const imgSrc =
    cropMode === 'server'
      ? retryTick > 0
        ? `${baseCropUrl}&r=${retryTick}`
        : baseCropUrl
      : clientCropUrl;

  const isAnswer = part === 'answer';
  const label = isAnswer
    ? 'Original PDF Answer & Derivation Crop'
    : 'Original PDF Question & Diagram Crop';

  const handleConnectDrive = async () => {
    setErrorMsg('');
    const action = workspace?.user ? workspace?.refreshDriveAuth : workspace?.signIn;
    if (!action) {
      setErrorMsg('Google Drive login is unavailable in this session.');
      return;
    }
    const ok = await action();
    if (ok) {
      clearClientPdfCache();
      setCropMode('browser');
      setNeedsDriveAuth(false);
      setFailed(false);
      setClientCropUrl('');
      setRetryTick((t) => t + 1);
    } else if (workspace?.authNotice) {
      setErrorMsg(workspace.authNotice);
    }
  };

  const handleRetryCrop = () => {
    if (cropMode === 'browser') {
      clearClientPdfCache();
    }
    setFailed(false);
    setLoaded(false);
    setErrorMsg('');
    setRetryTick((t) => t + 1);
  };

  return (
    <div className={`yct-crop-box ${isAnswer ? 'is-answer' : 'is-question'}`}>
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
              onClick={() => onOpenFullPage(q)}
            >
              <FileImage size={12} /> Full Page {q.page}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="yct-crop-stage">
          {((cropMode === 'server' && !loaded && !failed) || (cropMode === 'browser' && clientLoading && !failed)) && (
            <div className="yct-crop-loading">
              <Loader2 size={15} className="yct-spin" /> Cropping exact {isAnswer ? 'answer' : 'question'} from {q.volume || 'PDF'} p.{q.page}{cropMode === 'browser' ? ' (via Google Drive)' : ''}…
            </div>
          )}
          {failed ? (
            <div className="yct-crop-error">
              <span>{errorMsg || `Could not load crop for p.${q.page} Q${q.yctNumber}.`}</span>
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
              <button type="button" onClick={handleRetryCrop}>
                <RefreshCw size={12} /> Retry
              </button>
              {onOpenFullPage && (
                <button type="button" onClick={() => onOpenFullPage(q)}>
                  Preview Page {q.page}
                </button>
              )}
              <a href={drivePdf.viewUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={12} /> Open {drivePdf.volumeKey} in Drive
              </a>
            </div>
          ) : imgSrc ? (
            <button
              type="button"
              className={`yct-crop-img-btn ${loaded ? 'ready' : 'loading'}`}
              onClick={() => onOpenFullPage && onOpenFullPage(q)}
              title={`Click to open exact ${q.volume || 'PDF'} Page ${q.page}`}
            >
              <img
                src={imgSrc}
                alt={`${label} — ${q.volume || ''} p.${q.page} Q${q.yctNumber}`}
                className="yct-crop-img"
                onLoad={() => setLoaded(true)}
                onError={() => {
                  if (cropMode === 'server') {
                    // Auto-fallback to browser-side Google Drive cropping right here!
                    serverCropUnavailableVols.add(drivePdf.volumeKey);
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
                        ? `Could not display browser crop for p.${q.page} Q${q.yctNumber}.`
                        : 'Connect Google Drive to crop this question directly in your browser.'
                    );
                  }
                }}
                loading="lazy"
              />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

// Client-side memory cache so switching questions or language tabs stays instant
const explainCache = new Map();

export function TeacherExplainBox({ q, unitTitle = '', topicTitle = '', meta }) {
  const [lang, setLang] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(() => explainCache.get(`${q.id}|en`) || null);

  useEffect(() => {
    setData(explainCache.get(`${q.id}|${lang}`) || null);
    setError('');
  }, [q.id, lang]);

  const fetchExplanation = async (targetLang = lang, forceRefresh = false) => {
    const cacheKey = `${q.id}|${targetLang}`;
    if (!forceRefresh && explainCache.has(cacheKey)) {
      setData(explainCache.get(cacheKey));
      setError('');
      return;
    }

    if (!isApiAvailable()) {
      setError('Detailed teacher explanations require the backend server (not available on static hosting).');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${getApiBase()}/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: q.id,
          question: q.question,
          options: q.options,
          correctKey: q.correctKey,
          shortExplanation: q.explanation,
          unitTitle,
          topicTitle,
          subtopic: q.subtopic,
          chapter: q.chapter,
          bookPart: q.bookPart,
          language: targetLang,
          forceRefresh
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || `Explanation request failed (${res.status})`);
      }
      if (!json?.explanation) {
        throw new Error('Server returned an empty teacher explanation.');
      }
      explainCache.set(cacheKey, json.explanation);
      setData(json.explanation);
    } catch (err) {
      setError(err.message || 'Could not load deep teacher explanation.');
    } finally {
      setLoading(false);
    }
  };

  const ctaLabel = meta?.isDerivation || meta?.isShortExp
    ? 'Connect the Dots & Derive Why'
    : 'Explain Like a Real Teacher';

  return (
    <div className="yct-teacher-wrap">
      <div className="yct-teacher-bar">
        <div className="yct-teacher-lang" role="group" aria-label="Explanation language">
          <button
            type="button"
            className={`yct-lang-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            English
          </button>
          <button
            type="button"
            className={`yct-lang-btn ${lang === 'ta-en' ? 'active' : ''}`}
            onClick={() => setLang('ta-en')}
          >
            தமிழ் + Eng
          </button>
        </div>

        {!data ? (
          <button
            type="button"
            className="yct-teacher-btn"
            disabled={loading}
            onClick={() => fetchExplanation(lang, false)}
          >
            {loading ? <Loader2 size={14} className="yct-spin" /> : <GraduationCap size={15} />}
            {loading ? 'Preparing lesson…' : ctaLabel}
          </button>
        ) : (
          <button
            type="button"
            className="yct-teacher-refresh"
            disabled={loading}
            onClick={() => fetchExplanation(lang, true)}
            title="Regenerate explanation"
          >
            {loading ? <Loader2 size={13} className="yct-spin" /> : <RefreshCw size={13} />}
            Refresh
          </button>
        )}
      </div>

      {error && (
        <div className="yct-teacher-error" role="alert">
          <AlertCircle size={15} />
          <span>{error}</span>
          <button type="button" onClick={() => fetchExplanation(lang, false)}>Retry</button>
        </div>
      )}

      {data && (
        <div className="yct-teacher-card">
          <div className="yct-teacher-head">
            <GraduationCap size={16} />
            <span>
              Real-Teacher Deep Breakdown ({lang === 'ta-en' ? 'Tamil + English' : 'English'})
            </span>
          </div>

          {data.hook && (
            <div className="yct-tsec">
              <div className="yct-tsec-title">
                <Lightbulb size={13} /> Intuition First
              </div>
              <p>{data.hook}</p>
            </div>
          )}

          {data.conceptBridge && (
            <div className="yct-tsec bridge">
              <div className="yct-tsec-title">Connect the Dots — Why This Answer Comes</div>
              <p>{data.conceptBridge}</p>
            </div>
          )}

          {data.relatedFormula && (
            <div className="yct-tsec formula">
              <div className="yct-tsec-title">Core Formula / Rule</div>
              <code>{data.relatedFormula}</code>
            </div>
          )}

          {data.stepByStep?.length > 0 && (
            <div className="yct-tsec">
              <div className="yct-tsec-title">
                {meta?.isMultiStatement
                  ? 'Statement-by-Statement Check'
                  : meta?.isMatch
                  ? 'List-I ⇄ List-II Matching & Reason'
                  : meta?.isAssertion
                  ? 'Assertion & Reason Verification'
                  : 'Step-by-Step Derivation'}
              </div>
              <ol className="yct-tsec-steps">
                {data.stepByStep.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {data.whyOthersWrong?.length > 0 && (
            <div className="yct-tsec traps">
              <div className="yct-tsec-title">Why the Other Options Are Wrong</div>
              <ul className="yct-tsec-list">
                {data.whyOthersWrong.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {data.examShortcut && (
            <div className="yct-tsec shortcut">
              <div className="yct-tsec-title">
                <Zap size={13} /> 10-Second AE Exam Shortcut
              </div>
              <p>{data.examShortcut}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const ZOOM_LEVELS = [1, 1.25, 1.5, 2];

/**
 * Exact-Page PDF Viewer Modal: opens DIRECTLY on the exact requested page (via /api/yct/page)
 * with Prev/Next navigation, direct page jump, zoom, pure fullscreen (PDF only), and Drive fallback.
 */
export function PdfPagePreviewModal({ modal, onClose }) {
  const workspace = useGoogleWorkspace();
  const apiReady = isApiAvailable();
  const accessToken = workspace?.accessToken || null;
  const totalPages = Number(modal?.totalPages || 1328);
  const volKey = modal?.volumeKey || 'Vol-I';

  const [pageNum, setPageNum] = useState(Number(modal?.page || 1));
  const [pageInput, setPageInput] = useState(String(modal?.page || 1));
  const [pageMode, setPageMode] = useState(
    apiReady && !serverCropUnavailableVols.has(volKey) ? 'server' : 'browser'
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
    const startMode = apiReady && !serverCropUnavailableVols.has(volKey) ? 'server' : 'browser';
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
  }, [modal, totalPages, apiReady, accessToken, volKey]);

  useEffect(() => {
    setImgLoaded(false);
    setClientPageUrl('');
    setBrowserErr('');
    setUseIframeFallback(false);
    setImgFailed(pageMode === 'browser' && !accessToken);
    setPageInput(String(pageNum));
  }, [pageNum, volKey, pageMode, accessToken, retryTick]);

  // Browser-side exact page rendering via Google Drive (works on Vercel & when server PDF is unavailable)
  useEffect(() => {
    if (!modal || pageMode !== 'browser' || useIframeFallback) return undefined;
    if (!accessToken) {
      setImgFailed(true);
      setBrowserErr('Connect Google Drive to view this exact page directly in your browser.');
      return undefined;
    }
    let active = true;
    setImgFailed(false);
    setImgLoaded(false);
    setBrowserErr('');
    renderClientYctPage({ vol: volKey, page: pageNum, accessToken })
      .then((blobUrl) => {
        if (!active) return;
        setClientPageUrl(blobUrl);
      })
      .catch((err) => {
        if (!active) return;
        setImgFailed(true);
        setBrowserErr(err?.message || `Could not render ${volKey} page ${pageNum} from Google Drive.`);
      });
    return () => {
      active = false;
    };
  }, [modal, pageMode, useIframeFallback, accessToken, volKey, pageNum, retryTick]);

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

  const pageUrl = pageMode === 'server' ? buildYctPageUrl(volKey, pageNum) : clientPageUrl;

  const handleModalConnectDrive = async () => {
    const action = workspace?.user ? workspace?.refreshDriveAuth : workspace?.signIn;
    if (!action) return;
    const ok = await action();
    if (ok) {
      clearClientPdfCache();
      setPageMode('browser');
      setUseIframeFallback(false);
      setImgFailed(false);
      setBrowserErr('');
      setRetryTick((t) => t + 1);
    }
  };
  const stepZoom = (delta) => {
    setZoom(prev => {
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
    <div className={`yct-pdf-backdrop ${fullscreen ? 'pure-full' : ''}`} role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className={`yct-pdf-modal ${fullscreen ? 'fullscreen' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        {!fullscreen && (
          <div className="yct-pdf-modal-bar">
            <div className="yct-pdf-modal-top">
              <div className="yct-pdf-modal-title">
                <strong>{modal.title}</strong>
                <span>
                  Exact Page <strong>{pageNum}</strong> / {totalPages}
                  {modal.yctNumber && pageNum === Number(modal.page) ? ` · YCT Q${modal.yctNumber}` : ''}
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
                  onChange={e => setPageInput(e.target.value)}
                  aria-label="Jump to page number"
                />
                <button type="submit">Go</button>
              </form>
              <div className="yctn-zoom-group">
                <button type="button" className="yctn-icon-btn" disabled={zoom <= 1} onClick={() => stepZoom(-1)} title="Zoom out">
                  <ZoomOut size={14} />
                </button>
                <button type="button" className="yctn-zoom-readout" onClick={() => setZoom(1)}>
                  {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
                </button>
                <button type="button" className="yctn-icon-btn" disabled={zoom >= 2} onClick={() => stepZoom(1)} title="Zoom in">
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
              <Loader2 size={16} className="yct-spin" /> Loading exact {volKey} page {pageNum}…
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
              <h3>Open Exact {volKey} Page {pageNum}</h3>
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
                    serverCropUnavailableVols.add(volKey);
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
              <button type="button" disabled={pageNum <= 1} onClick={() => setPageNum(p => p - 1)} aria-label="Previous page">
                <ChevronLeft size={16} />
              </button>
              <span className="yctn-fs-page">{volKey} · p.{pageNum}</span>
              <button type="button" disabled={pageNum >= totalPages} onClick={() => setPageNum(p => p + 1)} aria-label="Next page">
                <ChevronRight size={16} />
              </button>
              <span className="yctn-fs-sep" />
              <button type="button" disabled={zoom <= 1} onClick={() => stepZoom(-1)} aria-label="Zoom out">
                <ZoomOut size={15} />
              </button>
              <button type="button" className="yctn-fs-zoom" onClick={() => setZoom(1)}>
                {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
              </button>
              <button type="button" disabled={zoom >= 2} onClick={() => stepZoom(1)} aria-label="Zoom in">
                <ZoomIn size={15} />
              </button>
              <span className="yctn-fs-sep" />
              <button type="button" onClick={() => { setFullscreen(false); setZoom(1); }} aria-label="Exit fullscreen" title="Exit fullscreen">
                <Minimize2 size={15} />
              </button>
              <button type="button" className="yctn-fs-exit" onClick={onClose} aria-label="Close PDF viewer" title="Close PDF">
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
              onClick={() => setPageNum(p => p - 1)}
            >
              <ChevronLeft size={15} /> Prev Page
            </button>
            <span className="yct-page-info">
              {volKey} · Exact Page <strong>{pageNum}</strong> of {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pageNum >= totalPages}
              onClick={() => setPageNum(p => p + 1)}
            >
              Next Page <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
