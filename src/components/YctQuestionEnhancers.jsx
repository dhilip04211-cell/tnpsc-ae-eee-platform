import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  GraduationCap,
  Lightbulb,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
  Zap
} from 'lucide-react';

export const SOURCE_PDF_FALLBACK = {
  'Vol-I': {
    title: 'YCT Electrical Engineering Vol-I',
    driveFileId: '1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO',
    viewUrl: 'https://drive.google.com/file/d/1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO/view',
    previewUrl: 'https://drive.google.com/file/d/1--sEfKOr6IlIF32cNueNNTnz6CBGVZaO/preview'
  },
  'Vol-II': {
    title: 'YCT Electrical Engineering Vol-II',
    driveFileId: '1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY',
    viewUrl: 'https://drive.google.com/file/d/1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY/view',
    previewUrl: 'https://drive.google.com/file/d/1gFi-yhQ1mdPn9B_lErdRfOrn4vkcGHKY/preview'
  }
};

export function resolveSourcePdf(volume, sourcePdfs) {
  const key = String(volume || '').includes('II') ? 'Vol-II' : 'Vol-I';
  return (sourcePdfs && sourcePdfs[key]) || SOURCE_PDF_FALLBACK[key];
}

export function classifyQuestionStructure(q) {
  const text = String(q?.question || '');
  const exp = String(q?.explanation || '');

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
    /(shown in (?:the )?(?:fig|diagram|circuit|graph|curve|waveform)|given (?:circuit|figure|network|diagram|block diagram)|following (?:circuit|figure|diagram|waveform|block diagram|characteristic)|in the fig(?:ure)?\b|above (?:circuit|figure|diagram)|below (?:circuit|figure|diagram)|circuit shown|network shown)/i.test(text);

  const isDerivation =
    /(calculate|find the|determine|value of|ratio of|efficiency|current supplied|voltage across|impedance|power factor|speed of|torque|emf|slip|equivalent resistance|thevenin|norton)/i.test(text) ||
    /=/.test(exp);

  const isShortExp = exp.trim().length > 0 && exp.trim().length < 180;
  const isTricky = isDiagram || isMultiStatement || isMatch || isAssertion;

  return { isAssertion, isMatch, isMultiStatement, isDiagram, isDerivation, isShortExp, isTricky };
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
  // Pattern 1: Statement I / Statement II / Statement 1 / Statement 2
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

  // Pattern 2: (i) ... (ii) ... (iii) ...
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

  // Pattern 3: 1. ... 2. ... 3. ... (only when preceded by whitespace and not a decimal like 1.5)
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

  // Split List-I / List-II rows or A. / B. / C. / D. markers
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
  if (meta.isAssertion) tags.push({ key: 'assert', label: 'Assertion–Reason', cls: 'assert' });
  if (meta.isMatch) tags.push({ key: 'match', label: 'Match List', cls: 'match' });
  if (meta.isMultiStatement) tags.push({ key: 'stmt', label: 'Multi-Statement', cls: 'stmt' });
  if (meta.isShortExp && meta.isDerivation) tags.push({ key: 'deriv', label: 'Short YCT · Needs Derivation', cls: 'deriv' });
  else if (meta.isShortExp) tags.push({ key: 'short', label: 'Short YCT Answer', cls: 'short' });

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

// Client-side memory cache so switching questions or language tabs stays instant
const explainCache = new Map();

export function TeacherExplainBox({ q, unitTitle = '', topicTitle = '', meta }) {
  const [lang, setLang] = useState('en'); // 'en' | 'ta-en'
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

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/explain', {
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

export function PdfPagePreviewModal({ modal, onClose }) {
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, onClose]);

  if (!modal) return null;

  return (
    <div className="yct-pdf-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className={`yct-pdf-modal ${fullscreen ? 'fullscreen' : ''}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="yct-pdf-modal-bar">
          <div className="yct-pdf-modal-title">
            <strong>{modal.title}</strong>
            <span>
              Go to PDF <strong>Page {modal.page}</strong>
              {modal.yctNumber ? ` · YCT Q${modal.yctNumber}` : ''}
            </span>
          </div>
          <div className="yct-pdf-modal-actions">
            <a
              href={modal.viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink size={14} /> Open in Drive
            </a>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setFullscreen(f => !f)}
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              {fullscreen ? 'Restore' : 'Fullscreen'}
            </button>
            <button
              type="button"
              className="yctn-icon-btn"
              onClick={onClose}
              aria-label="Close PDF viewer"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <iframe
          src={modal.previewUrl}
          title={`${modal.title} — Page ${modal.page}`}
          className="yct-pdf-modal-iframe"
          allow="autoplay; fullscreen"
        />
      </div>
    </div>
  );
}
