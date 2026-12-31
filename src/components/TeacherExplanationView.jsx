import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Database,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Table2,
  XCircle,
  Zap
} from 'lucide-react';
import { getExplainApiBase, isApiAvailable } from '../utils/runtimeEnv';
import { getLocalTeacherEntry, saveLocalTeacherEntry } from '../utils/teacherLocalDb';

// Session memory cache keyed by `${questionId}|${lang}` so switching views is instantaneous
const explainMemoryCache = new Map();

const TONE_PALETTE = {
  blue: { bg: '#eff6ff', border: '#3b82f6', text: '#1d4ed8', badge: '#2563eb' },
  green: { bg: '#ecfdf5', border: '#10b981', text: '#047857', badge: '#059669' },
  amber: { bg: '#fffbeb', border: '#f59e0b', text: '#b45309', badge: '#d97706' },
  purple: { bg: '#f5f3ff', border: '#8b5cf6', text: '#6d28d9', badge: '#7c3aed' },
  rose: { bg: '#fff1f2', border: '#f43f5e', text: '#be123c', badge: '#e11d48' },
  teal: { bg: '#f0fdfa', border: '#14b8a6', text: '#0f766e', badge: '#0d9488' }
};

function renderSmartCell(raw) {
  const txt = String(raw ?? '').trim();
  if (/^(true|correct|yes|valid|right|matches?|pass)$/i.test(txt)) {
    return <span className="tchr-cell-chip is-true">{txt}</span>;
  }
  if (/^(false|wrong|incorrect|no|invalid|trap|fail)$/i.test(txt)) {
    return <span className="tchr-cell-chip is-false">{txt}</span>;
  }
  return txt;
}

function TeacherTable({ table, compact = false }) {
  if (!table || !Array.isArray(table.headers) || !table.headers.length || !Array.isArray(table.rows) || !table.rows.length) {
    return null;
  }
  return (
    <div className={`tchr-table-card ${compact ? 'is-compact' : ''}`}>
      <div className="tchr-section-label is-cyan">
        <Table2 size={13} />
        <span>{table.title || 'Structured Comparison Table'}</span>
      </div>
      <div className="tchr-table-scroll">
        <table className="tchr-table">
          <thead>
            <tr>
              {table.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri}>
                {table.headers.map((_, ci) => (
                  <td key={ci}>{renderSmartCell(row?.[ci] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WaveformSvg({ kind }) {
  // Crisp, XSS-safe classic EEE waveform schematics
  const W = 520;
  const H = 170;
  const midY = 92;

  const axis = (
    <>
      <line x1="36" y1="18" x2="36" y2={H - 22} stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="36" y1={midY} x2={W - 22} y2={midY} stroke="#94a3b8" strokeWidth="1.5" />
      <line x1="36" y1={midY} x2={W - 22} y2={midY} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 4" />
    </>
  );

  if (kind === 'phase_lead' || kind === 'phase_lag') {
    const isLead = kind === 'phase_lead';
    const ptsV = [];
    const ptsI = [];
    const shift = isLead ? 0.9 : -0.9;
    for (let x = 0; x <= 440; x += 6) {
      const th = (x / 440) * Math.PI * 3;
      ptsV.push(`${40 + x},${(midY - Math.sin(th) * 52).toFixed(1)}`);
      ptsI.push(`${40 + x},${(midY - Math.sin(th + shift) * 40).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label={kind}>
        {axis}
        <polyline points={ptsV.join(' ')} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
        <polyline points={ptsI.join(' ')} fill="none" stroke="#10b981" strokeWidth="2.8" strokeDasharray="7 4" strokeLinecap="round" />
        <rect x="330" y="14" width="166" height="28" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
        <line x1="342" y1="28" x2="362" y2="28" stroke="#2563eb" strokeWidth="3" />
        <text x="368" y="32" fontSize="11" fill="#1e293b" fontWeight="700">V (ref)</text>
        <line x1="414" y1="28" x2="434" y2="28" stroke="#10b981" strokeWidth="2.8" strokeDasharray="5 3" />
        <text x="440" y="32" fontSize="11" fill="#047857" fontWeight="700">{isLead ? 'I leads' : 'I lags'}</text>
        <text x="44" y="30" fontSize="11" fill="#475569" fontWeight="600">Amplitude</text>
        <text x={W - 48} y={H - 8} fontSize="11" fill="#475569" fontWeight="600">ωt →</text>
      </svg>
    );
  }

  if (kind === 'step_response') {
    const pts = [];
    for (let x = 0; x <= 440; x += 6) {
      const t = x / 70;
      const yVal = 1 - Math.exp(-0.55 * t) * Math.cos(1.8 * t);
      pts.push(`${40 + x},${(142 - yVal * 82).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Step response">
        <line x1="36" y1="18" x2="36" y2="146" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="36" y1="142" x2={W - 22} y2="142" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="36" y1="60" x2={W - 22} y2="60" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="6 4" />
        <polyline points={pts.join(' ')} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" />
        <text x="44" y="54" fontSize="11" fill="#b45309" fontWeight="700">Target / Steady State</text>
        <text x="155" y="29" fontSize="11" fill="#e11d48" fontWeight="700">Peak Overshoot</text>
        <text x={W - 48} y={H - 8} fontSize="11" fill="#475569" fontWeight="600">t →</text>
      </svg>
    );
  }

  if (kind === 'resonance') {
    const pts = [];
    for (let x = 0; x <= 440; x += 6) {
      const d = (x - 220) / 55;
      const yVal = 1 / (1 + d * d);
      pts.push(`${40 + x},${(142 - yVal * 108).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Resonance curve">
        <line x1="36" y1="18" x2="36" y2="146" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="36" y1="142" x2={W - 22} y2="142" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="260" y1="30" x2="260" y2="142" stroke="#10b981" strokeWidth="1.5" strokeDasharray="5 4" />
        <line x1="204" y1="65" x2="316" y2="65" stroke="#f59e0b" strokeWidth="2" />
        <polyline points={pts.join(' ')} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
        <text x="266" y="42" fontSize="11" fill="#047857" fontWeight="700">f₀ (Max I)</text>
        <text x="228" y="59" fontSize="10" fill="#b45309" fontWeight="700">BW = f₂ − f₁</text>
        <text x={W - 44} y={H - 8} fontSize="11" fill="#475569" fontWeight="600">f →</text>
      </svg>
    );
  }

  if (kind === 'bh_loop') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="B-H hysteresis loop">
        <line x1="260" y1="14" x2="260" y2="152" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="90" y1="84" x2="430" y2="84" stroke="#94a3b8" strokeWidth="1.5" />
        <path
          d="M 160 132 C 210 132 238 118 260 46 C 282 32 325 32 360 32 C 310 32 282 48 260 120 C 238 134 195 132 160 132 Z"
          fill="rgba(124, 58, 237, 0.14)"
          stroke="#7c3aed"
          strokeWidth="3"
        />
        <text x="268" y="26" fontSize="11" fill="#1e293b" fontWeight="700">+B</text>
        <text x="415" y="76" fontSize="11" fill="#1e293b" fontWeight="700">+H</text>
        <text x="268" y="54" fontSize="10" fill="#047857" fontWeight="700">Retentivity</text>
        <text x="172" y="78" fontSize="10" fill="#e11d48" fontWeight="700">Coercivity</text>
      </svg>
    );
  }

  if (kind === 'rectifier') {
    const pts = [];
    for (let x = 0; x <= 440; x += 5) {
      const th = (x / 440) * Math.PI * 4;
      const yVal = Math.abs(Math.sin(th));
      pts.push(`${40 + x},${(138 - yVal * 88).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Full-wave rectified output">
        <line x1="36" y1="20" x2="36" y2="146" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="36" y1="138" x2={W - 22} y2="138" stroke="#94a3b8" strokeWidth="1.5" />
        <polyline points={pts.join(' ')} fill="none" stroke="#0d9488" strokeWidth="3" strokeLinecap="round" />
        <text x="44" y="34" fontSize="11" fill="#0f766e" fontWeight="700">Full-Wave Output |sin(ωt)|</text>
        <text x={W - 48} y={H - 8} fontSize="11" fill="#475569" fontWeight="600">ωt →</text>
      </svg>
    );
  }

  if (kind === 'square') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Square wave">
        {axis}
        <polyline
          points="44,92 44,42 150,42 150,142 256,142 256,42 362,42 362,142 468,142 468,92"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <text x="48" y="32" fontSize="11" fill="#b45309" fontWeight="700">Switching / Pulse Waveform</text>
        <text x={W - 48} y={H - 8} fontSize="11" fill="#475569" fontWeight="600">t →</text>
      </svg>
    );
  }

  // Default: sine wave
  const pts = [];
  for (let x = 0; x <= 440; x += 6) {
    const th = (x / 440) * Math.PI * 3;
    pts.push(`${40 + x},${(midY - Math.sin(th) * 56).toFixed(1)}`);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="tchr-wave-svg" role="img" aria-label="Sine wave">
      {axis}
      <polyline points={pts.join(' ')} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
      <text x="44" y="28" fontSize="11" fill="#1d4ed8" fontWeight="700">Sinusoidal Reference</text>
      <text x={W - 48} y={H - 8} fontSize="11" fill="#475569" fontWeight="600">ωt →</text>
    </svg>
  );
}

function TeacherDiagram({ diagram }) {
  if (!diagram || diagram.type === 'none') return null;
  const nodes = Array.isArray(diagram.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram.edges) ? diagram.edges : [];
  const showWave = diagram.type === 'waveform' && diagram.waveformKind && diagram.waveformKind !== 'none';

  if (!showWave && nodes.length === 0) return null;

  return (
    <div className="tchr-diagram-card">
      <div className="tchr-section-label is-purple">
        <Sparkles size={13} />
        <span>{diagram.title || 'Visual Engineering Diagram'}</span>
      </div>

      {showWave && (
        <div className="tchr-wave-wrap">
          <WaveformSvg kind={diagram.waveformKind} />
        </div>
      )}

      {nodes.length > 0 && (
        <div className={`tchr-diagram-nodes is-${diagram.type === 'comparison' ? 'comparison' : 'flow'}`}>
          {nodes.map((node, idx) => {
            const p = TONE_PALETTE[node.tone] || TONE_PALETTE.blue;
            return (
              <React.Fragment key={idx}>
                <div
                  className="tchr-dnode"
                  style={{
                    background: p.bg,
                    borderColor: p.border,
                    color: p.text
                  }}
                >
                  <span className="tchr-dnode-num" style={{ background: p.badge }}>
                    {diagram.type === 'comparison' ? idx + 1 : idx + 1}
                  </span>
                  <strong className="tchr-dnode-title">{node.label}</strong>
                  {node.sublabel && <span className="tchr-dnode-sub">{node.sublabel}</span>}
                </div>
                {diagram.type !== 'comparison' && idx < nodes.length - 1 && (
                  <div className="tchr-dedge" aria-hidden="true">
                    {edges[idx] ? <span className="tchr-dedge-lbl">{edges[idx]}</span> : null}
                    <ArrowRight size={17} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {diagram.caption && <p className="tchr-diagram-cap">{diagram.caption}</p>}
    </div>
  );
}

/**
 * Normalize legacy v1 string steps / wrong options smoothly so old caches never break.
 */
function normalizeExplanationData(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const steps = Array.isArray(raw.stepByStep)
    ? raw.stepByStep.map((s) =>
        typeof s === 'string'
          ? { title: '', detail: s, highlight: '' }
          : { title: s?.title || '', detail: s?.detail || '', highlight: s?.highlight || '' }
      )
    : [];
  const wrongs = Array.isArray(raw.whyOthersWrong)
    ? raw.whyOthersWrong.map((w) => {
        if (typeof w === 'string') {
          const m = w.match(/^\(?([A-E])\)?[\s:.-]+(.*)$/i);
          return m ? { option: m[1].toUpperCase(), reason: m[2].trim() } : { option: '', reason: w };
        }
        return { option: w?.option || '', reason: w?.reason || '' };
      })
    : [];
  return {
    originReason: raw.originReason || '',
    hook: raw.hook || '',
    conceptBridge: raw.conceptBridge || '',
    relatedFormula: raw.relatedFormula || '',
    stepByStep: steps.filter((s) => s.detail),
    summaryTable: raw.summaryTable || null,
    diagram: raw.diagram || null,
    highlights: Array.isArray(raw.highlights) ? raw.highlights.filter(Boolean) : [],
    whyOthersWrong: wrongs.filter((w) => w.reason),
    examShortcut: raw.examShortcut || ''
  };
}

const DOUBT_CHIPS = [
  'Give a simple numerical example',
  'Why is this formula valid from origin?',
  'Compare with a similar tricky exam question',
  'Explain this simply in Tamil + English'
];

/**
 * High-impact, persistent AI Teacher Explanation + Follow-Up Extra Doubt Q&A widget.
 * Saves every explanation and every extra doubt permanently in local SQLite (`teacher_explanations` & `teacher_doubts`).
 */
export function TeacherExplainBox({ q, unitTitle = '', topicTitle = '', meta }) {
  const questionId = String(q?.id || '');
  const questionText = String(q?.question || q?.questionText || '').trim();
  const options = q?.options || {};
  const correctKey = String(q?.correctKey || q?.correctOption || q?.verifiedAnswer || '').toUpperCase().trim();
  const shortExplanation = String(q?.explanation || '');

  const [lang, setLang] = useState('en');
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entry, setEntry] = useState(() => explainMemoryCache.get(`${questionId}|en`) || null);
  const [savedExists, setSavedExists] = useState(() => explainMemoryCache.has(`${questionId}|en`));

  // Extra doubt Q&A state
  const [doubtInput, setDoubtInput] = useState('');
  const [askingDoubt, setAskingDoubt] = useState(false);
  const [doubtError, setDoubtError] = useState('');

  // Silently check saved explanation in browser IndexedDB first, then local SQLite server when available
  useEffect(() => {
    const cacheKey = `${questionId}|${lang}`;
    const mem = explainMemoryCache.get(cacheKey) || null;
    setEntry(mem);
    setSavedExists(Boolean(mem));
    setError('');
    setDoubtError('');

    if (mem || !questionText) return undefined;

    let cancelled = false;

    const applySaved = (payload) => {
      if (cancelled) return;
      explainMemoryCache.set(cacheKey, payload);
      setEntry(payload);
      setSavedExists(true);
    };

    getLocalTeacherEntry(questionId, questionText, lang)
      .then((localRow) => {
        if (cancelled) return;
        if (localRow?.explanation) {
          applySaved({
            explanationKey: localRow.explanationKey || '',
            explanation: normalizeExplanationData(localRow.explanation),
            doubts: Array.isArray(localRow.doubts) ? localRow.doubts : [],
            cached: true,
            savedAt: localRow.savedAt || ''
          });
          return;
        }
        if (!isApiAvailable()) return;
        const qs = new URLSearchParams({
          questionId,
          question: questionText.slice(0, 600),
          language: lang
        });
        return fetch(`${getExplainApiBase()}/explain/saved?${qs.toString()}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => {
            if (cancelled || !json?.found || !json?.explanation) return;
            const normalized = normalizeExplanationData(json.explanation);
            const doubtsList = Array.isArray(json.doubts) ? json.doubts : [];
            const payload = {
              explanationKey: json.explanationKey,
              explanation: normalized,
              doubts: doubtsList,
              cached: true,
              savedAt: json.savedAt || ''
            };
            applySaved(payload);
            saveLocalTeacherEntry({
              questionId,
              questionText,
              lang,
              explanationKey: json.explanationKey,
              explanation: normalized,
              doubts: doubtsList,
              savedAt: json.savedAt || ''
            });
          });
      })
      .catch(() => {
        // Silent probe only
      });

    return () => {
      cancelled = true;
    };
  }, [questionId, questionText, lang]);

  const fetchExplanation = async (targetLang = lang, forceRefresh = false) => {
    const cacheKey = `${questionId}|${targetLang}`;
    setExpanded(true);

    if (!forceRefresh && explainMemoryCache.has(cacheKey)) {
      setEntry(explainMemoryCache.get(cacheKey));
      setSavedExists(true);
      setError('');
      return;
    }

    if (!forceRefresh) {
      const localRow = await getLocalTeacherEntry(questionId, questionText, targetLang);
      if (localRow?.explanation) {
        const payload = {
          explanationKey: localRow.explanationKey || '',
          explanation: normalizeExplanationData(localRow.explanation),
          doubts: Array.isArray(localRow.doubts) ? localRow.doubts : [],
          cached: true,
          savedAt: localRow.savedAt || ''
        };
        explainMemoryCache.set(cacheKey, payload);
        setEntry(payload);
        setSavedExists(true);
        setError('');
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${getExplainApiBase()}/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          question: questionText,
          options,
          correctKey,
          shortExplanation,
          unitTitle,
          topicTitle,
          subtopic: q?.subtopic || '',
          chapter: q?.chapter || '',
          bookPart: q?.bookPart || q?.sourceLabel || '',
          language: targetLang,
          forceRefresh
        })
      });
      const contentType = String(res.headers.get('content-type') || '');
      const json = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
      if (!res.ok) {
        if (res.status === 404 || !contentType.includes('application/json')) {
          throw new Error(
            'Teacher API endpoint was not found on this deployment. Redeploy with the latest code and verify GEMINI_API_KEY is set in Vercel Environment Variables.'
          );
        }
        throw new Error(json?.error || `Explanation request failed (${res.status})`);
      }
      if (!json?.explanation) {
        throw new Error('Server returned an empty teacher explanation.');
      }
      const normalized = normalizeExplanationData(json.explanation);
      const existingDoubts =
        Array.isArray(json.doubts) && json.doubts.length > 0
          ? json.doubts
          : Array.isArray(entry?.doubts) && forceRefresh
          ? entry.doubts
          : [];
      const payload = {
        explanationKey: json.explanationKey || '',
        explanation: normalized,
        doubts: existingDoubts,
        cached: Boolean(json.cached),
        savedAt: json.savedAt || new Date().toISOString()
      };
      explainMemoryCache.set(cacheKey, payload);
      setEntry(payload);
      setSavedExists(true);
      await saveLocalTeacherEntry({
        questionId,
        questionText,
        lang: targetLang,
        explanationKey: payload.explanationKey,
        explanation: normalized,
        doubts: existingDoubts,
        savedAt: payload.savedAt
      });
    } catch (err) {
      const msg = String(err?.message || 'Unknown error');
      const url = `${getExplainApiBase()}/explain`;
      if (/failed to fetch|networkerror/i.test(msg)) {
        let detail = `Could not reach ${url} (${msg}).`;
        try {
          const probe = await fetch(`${getExplainApiBase()}/explain/status`, { cache: 'no-store' });
          const ct = String(probe.headers.get('content-type') || '');
          if (probe.ok && ct.includes('application/json')) {
            const st = await probe.json().catch(() => ({}));
            detail = st.available
              ? `The Teacher API server is online, but ${url} was interrupted or timed out (${msg}). Please tap Retry.`
              : `The Teacher API responded, but GEMINI_API_KEY is not configured in Vercel Environment Variables (or redeploy needed after adding it).`;
          } else {
            detail = `The Teacher API returned HTTP ${probe.status} (non-JSON). Push/redeploy the latest code with the /api/explain folder to Vercel.`;
          }
        } catch {
          detail = `Could not reach ${url} (${msg}). Check internet/ad-blocker and ensure the latest code (including the /api folder) is pushed to GitHub and redeployed on Vercel.`;
        }
        setError(detail);
      } else {
        setError(msg || 'Could not load teacher explanation.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAskDoubt = async (presetText = null) => {
    const text = String(presetText ?? doubtInput).trim();
    if (!text) return;
    if (!entry?.explanation) {
      setDoubtError('Generate the Teacher Explanation first, then ask follow-up doubts.');
      return;
    }
    setAskingDoubt(true);
    setDoubtError('');
    try {
      const res = await fetch(`${getExplainApiBase()}/explain/doubt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          explanationKey: entry.explanationKey || '',
          questionId,
          question: questionText,
          options,
          correctKey,
          language: lang,
          doubt: text,
          previousOriginReason: entry.explanation?.originReason || '',
          previousFormula: entry.explanation?.relatedFormula || '',
          priorDoubts: Array.isArray(entry.doubts) ? entry.doubts.slice(-6) : []
        })
      });
      const contentType = String(res.headers.get('content-type') || '');
      const json = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
      if (!res.ok) {
        throw new Error(json?.error || `Could not answer doubt (${res.status})`);
      }
      const nextDoubts = Array.isArray(json.doubts)
        ? json.doubts
        : [...(entry.doubts || []), json.doubt].filter(Boolean);
      const updated = {
        ...entry,
        explanationKey: json.explanationKey || entry.explanationKey || '',
        doubts: nextDoubts
      };
      explainMemoryCache.set(`${questionId}|${lang}`, updated);
      setEntry(updated);
      setDoubtInput('');
      await saveLocalTeacherEntry({
        questionId,
        questionText,
        lang,
        explanationKey: updated.explanationKey,
        explanation: updated.explanation,
        doubts: nextDoubts,
        savedAt: updated.savedAt || new Date().toISOString()
      });
    } catch (err) {
      const msg = String(err?.message || 'Unknown error');
      if (/failed to fetch|networkerror/i.test(msg)) {
        setDoubtError(`Could not reach ${getExplainApiBase()}/explain/doubt (${msg}). Check your connection or Vercel deployment.`);
      } else {
        setDoubtError(msg || 'Failed to answer your doubt.');
      }
    } finally {
      setAskingDoubt(false);
    }
  };

  const data = entry?.explanation || null;
  const doubts = entry?.doubts || [];
  const ctaLabel = savedExists
    ? 'Open Saved Teacher Explanation'
    : meta?.isDerivation || meta?.isShortExp
    ? 'Teacher Explanation (Origin + Table + Diagram)'
    : 'Teacher Explanation';

  if (!questionText) return null;

  return (
    <div className="yct-teacher-wrap tchr-root">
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

        <div className="tchr-bar-actions">
          {savedExists && (
            <span className="tchr-saved-badge" title="Saved in local SQLite database — loads instantly">
              <Database size={12} /> Saved in Local DB{doubts.length ? ` · ${doubts.length} Doubt${doubts.length > 1 ? 's' : ''}` : ''}
            </span>
          )}

          {!data || !expanded ? (
            <button
              type="button"
              className="yct-teacher-btn tchr-open-btn"
              disabled={loading}
              onClick={() => fetchExplanation(lang, false)}
            >
              {loading ? <Loader2 size={14} className="yct-spin" /> : <GraduationCap size={15} />}
              {loading ? 'Generating Origin Explanation…' : ctaLabel}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="yct-teacher-refresh"
                disabled={loading}
                onClick={() => fetchExplanation(lang, true)}
                title="Regenerate a fresh explanation and update local SQLite"
              >
                {loading ? <Loader2 size={13} className="yct-spin" /> : <RefreshCw size={13} />}
                Refresh
              </button>
              <button
                type="button"
                className="yct-teacher-refresh"
                onClick={() => setExpanded(false)}
              >
                Hide
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="yct-teacher-error" role="alert">
          <AlertCircle size={15} />
          <span>{error}</span>
          <button type="button" onClick={() => fetchExplanation(lang, false)}>Retry</button>
        </div>
      )}

      {expanded && data && (
        <div className="tchr-card">
          <div className="tchr-card-head">
            <div className="tchr-card-title">
              <GraduationCap size={18} />
              <div>
                <strong>AI Teacher Deep Explanation</strong>
                <span>
                  {lang === 'ta-en' ? 'Tamil + English' : 'English'} · Origin-First Breakdown · Table · Diagram
                </span>
              </div>
            </div>
            <span className={`tchr-source-pill ${entry?.cached ? 'is-db' : 'is-new'}`}>
              <Database size={12} />
              {entry?.cached ? 'Loaded from Local SQL' : 'Saved to Local SQL'}
            </span>
          </div>

          {/* 1. ORIGIN — WHY THIS ANSWER CAME */}
          {data.originReason && (
            <div className="tchr-block is-origin">
              <div className="tchr-section-label is-indigo">
                <Compass size={14} />
                <span>Origin — Why This Answer Came</span>
              </div>
              <p>{data.originReason}</p>
            </div>
          )}

          {/* 2. Intuition Hook */}
          {data.hook && (
            <div className="tchr-block is-hook">
              <div className="tchr-section-label is-amber">
                <Lightbulb size={14} />
                <span>Real-World Intuition</span>
              </div>
              <p>{data.hook}</p>
            </div>
          )}

          {/* 3. Concept Bridge */}
          {data.conceptBridge && (
            <div className="tchr-block is-bridge">
              <div className="tchr-section-label is-blue">
                <Sparkles size={14} />
                <span>Connect the Dots</span>
              </div>
              <p>{data.conceptBridge}</p>
            </div>
          )}

          {/* 4. Governing Formula Highlight Box */}
          {data.relatedFormula && (
            <div className="tchr-formula-box">
              <span className="tchr-formula-label">Core Governing Formula / Rule</span>
              <code>{data.relatedFormula}</code>
            </div>
          )}

          {/* 5. Colorful Visual Diagram (Pure React SVG) */}
          <TeacherDiagram diagram={data.diagram} />

          {/* 6. Colorful Structured Summary / Comparison / Truth Table */}
          <TeacherTable table={data.summaryTable} />

          {/* 7. Detailed Numbered Step-by-Step Cards with Result Highlights */}
          {data.stepByStep?.length > 0 && (
            <div className="tchr-steps-wrap">
              <div className="tchr-section-label is-blue">
                <GraduationCap size={14} />
                <span>
                  {meta?.isMultiStatement
                    ? 'Statement-by-Statement Verification'
                    : meta?.isMatch
                    ? 'List-I ⇄ List-II Matching & Reason'
                    : meta?.isAssertion
                    ? 'Assertion & Reason Verification'
                    : 'Detailed Step-by-Step Derivation'}
                </span>
              </div>
              <div className="tchr-steps-list">
                {data.stepByStep.map((step, idx) => (
                  <div key={idx} className="tchr-step-item">
                    <span className="tchr-step-num">{idx + 1}</span>
                    <div className="tchr-step-body">
                      <div className="tchr-step-head">
                        {step.title && <strong>{step.title}</strong>}
                        {step.highlight && <span className="tchr-step-hl">{step.highlight}</span>}
                      </div>
                      <p>{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. Key Highlight Chips */}
          {data.highlights?.length > 0 && (
            <div className="tchr-highlights-wrap">
              <div className="tchr-section-label is-teal">
                <Zap size={13} />
                <span>Key Highlights to Remember</span>
              </div>
              <div className="tchr-highlights-grid">
                {data.highlights.map((hl, idx) => (
                  <div key={idx} className="tchr-hl-chip">
                    <span className="tchr-hl-dot" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. Why Wrong Options Are Traps */}
          {data.whyOthersWrong?.length > 0 && (
            <div className="tchr-block is-traps">
              <div className="tchr-section-label is-rose">
                <XCircle size={14} />
                <span>Why Other Options Are Wrong (Exam Traps)</span>
              </div>
              <div className="tchr-traps-list">
                {data.whyOthersWrong.map((w, idx) => (
                  <div key={idx} className="tchr-trap-row">
                    {w.option && <span className="tchr-trap-opt">{w.option}</span>}
                    <span>{w.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. 10-Second Exam Shortcut */}
          {data.examShortcut && (
            <div className="tchr-block is-shortcut">
              <div className="tchr-section-label is-emerald">
                <Zap size={14} />
                <span>10-Second AE Exam Shortcut</span>
              </div>
              <p>{data.examShortcut}</p>
            </div>
          )}

          {/* 11. Interactive Follow-Up Extra Doubt Q&A (Saved in Local SQLite!) */}
          <div className="tchr-doubts-panel">
            <div className="tchr-doubts-head">
              <MessageSquarePlus size={15} />
              <strong>Still Have an Extra Doubt? Ask Teacher</strong>
              <span className="tchr-doubts-sub">Every new doubt &amp; answer is saved in Local SQLite</span>
            </div>

            {doubts.length > 0 && (
              <div className="tchr-doubt-thread">
                {doubts.map((item, i) => (
                  <div key={item.id || i} className="tchr-doubt-item">
                    <div className="tchr-doubt-q">
                      <HelpCircle size={14} />
                      <span>{item.doubt}</span>
                    </div>
                    <div className="tchr-doubt-a">
                      {item.answer?.directAnswer && (
                        <p className="tchr-doubt-direct">{item.answer.directAnswer}</p>
                      )}
                      {item.answer?.originExplanation && (
                        <div className="tchr-doubt-origin">
                          <strong>Why (Origin):</strong> {item.answer.originExplanation}
                        </div>
                      )}
                      {item.answer?.formulaOrRule && (
                        <div className="tchr-formula-box is-mini">
                          <code>{item.answer.formulaOrRule}</code>
                        </div>
                      )}
                      {item.answer?.keyPoints?.length > 0 && (
                        <ul className="tchr-doubt-points">
                          {item.answer.keyPoints.map((kp, kIdx) => (
                            <li key={kIdx}>{kp}</li>
                          ))}
                        </ul>
                      )}
                      <TeacherTable table={item.answer?.miniTable} compact />
                      {item.answer?.takeaway && (
                        <div className="tchr-doubt-takeaway">
                          <Zap size={12} /> <span>{item.answer.takeaway}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="tchr-doubt-chips">
              {DOUBT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="tchr-doubt-chip"
                  disabled={askingDoubt}
                  onClick={() => handleAskDoubt(chip)}
                >
                  + {chip}
                </button>
              ))}
            </div>

            <form
              className="tchr-doubt-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleAskDoubt();
              }}
            >
              <input
                type="text"
                className="tchr-doubt-input"
                value={doubtInput}
                onChange={(e) => setDoubtInput(e.target.value)}
                placeholder="Type your extra doubt (e.g., 'Why did we divide by √3 here?')…"
                disabled={askingDoubt}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm tchr-doubt-send"
                disabled={askingDoubt || !doubtInput.trim()}
              >
                {askingDoubt ? <Loader2 size={14} className="yct-spin" /> : <Send size={14} />}
                {askingDoubt ? 'Thinking…' : 'Ask'}
              </button>
            </form>

            {doubtError && (
              <div className="yct-teacher-error" role="alert">
                <AlertCircle size={14} />
                <span>{doubtError}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
